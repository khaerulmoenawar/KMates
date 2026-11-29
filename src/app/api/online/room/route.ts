import { NextResponse } from "next/server";
import { getCatalogGame } from "@/games/catalog";
import { BOT_NAMES, PLAYER_AVATARS, PLAYER_COLORS } from "@/lib/constants";
import { getDefaultSettingsForGame, normalizeRoomSettings } from "@/lib/session/match-settings";
import {
  createSupabaseAdminClient,
  getVerifiedRequestUser,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";
import { generateRoomCode } from "@/lib/utils";
import type { RoomSettings } from "@/types/game";

interface RoomRequestBody {
  intent: "create" | "join" | "add-bot" | "remove-player" | "update-room" | "return-lobby";
  code?: string;
  nickname?: string;
  avatar?: string;
  color?: string;
  activeGameId?: string;
  playerId?: string;
  settings?: Partial<RoomSettings>;
}

export async function POST(request: Request) {
  try {
    if (!isServerSupabaseConfigured()) {
      return NextResponse.json(
        {
          error:
            "Online multiplayer requires Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY).",
        },
        { status: 503 }
      );
    }

    const user = await getVerifiedRequestUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized anonymous session." }, { status: 401 });
    }

    const body = (await request.json()) as RoomRequestBody;
    const admin = createSupabaseAdminClient();

    if (body.intent === "create") {
      const nickname = (body.nickname ?? "").trim().slice(0, 24) || "Host";
      const avatar = body.avatar || PLAYER_AVATARS[0].id;
      const color = body.color || PLAYER_COLORS[0];
      const activeGameId = body.activeGameId || "mr-white";
      const initialSettings = getDefaultSettingsForGame(getCatalogGame(activeGameId), 60);

      let roomRow: { id: string; code: string } | null = null;
      let lastError: string | null = null;

      for (let attempt = 0; attempt < 8; attempt++) {
        const candidate = generateRoomCode(4).trim().toUpperCase();
        const { data, error } = await admin
          .from("rooms")
          .insert({
            code: candidate,
            host_user_id: user.id,
            active_game_id: activeGameId,
            status: "lobby",
            settings: initialSettings,
          })
          .select("id, code")
          .single();

        if (!error && data?.id && data?.code) {
          roomRow = { id: data.id, code: data.code.trim().toUpperCase() };
          break;
        }
        lastError = error?.message ?? "Failed to create room.";
        if (error?.code && error.code !== "23505") break;
      }

      if (!roomRow) {
        return NextResponse.json(
          { error: lastError ?? "Could not allocate a unique 4-letter room code. Please retry." },
          { status: 500 }
        );
      }

      const { data: hostRow, error: playerErr } = await admin
        .from("players")
        .insert({
          room_id: roomRow.id,
          user_id: user.id,
          nickname,
          avatar,
          color,
          is_host: true,
          is_bot: false,
          is_connected: true,
          score: 0,
          seat_order: 0,
        })
        .select("id")
        .single();

      if (playerErr || !hostRow?.id) {
        await admin.from("rooms").delete().eq("id", roomRow.id);
        return NextResponse.json(
          { error: playerErr?.message ?? "Could not create host seat." },
          { status: 500 }
        );
      }

      const { error: pubErr } = await admin.from("public_game_state").upsert({
        room_id: roomRow.id,
        game_id: activeGameId,
        phase: "lobby",
        version: 1,
        state: {},
      });

      if (pubErr) {
        await admin.from("rooms").delete().eq("id", roomRow.id);
        return NextResponse.json({ error: pubErr.message }, { status: 500 });
      }

      return NextResponse.json({ roomId: roomRow.id, code: roomRow.code });
    }

    const code = (body.code ?? "").trim().toUpperCase();
    if (code.length !== 4) {
      return NextResponse.json({ error: "Enter a valid 4-letter room code." }, { status: 400 });
    }

    const { data: room, error: roomErr } = await admin
      .from("rooms")
      .select("*")
      .eq("code", code)
      .single();

    if (roomErr || !room) {
      return NextResponse.json({ error: `Room "${code}" not found.` }, { status: 404 });
    }

    if (body.intent === "join") {
      const nickname = (body.nickname ?? "").trim().slice(0, 24) || "Player";
      const { data: existingPlayers } = await admin
        .from("players")
        .select("*")
        .eq("room_id", room.id)
        .order("seat_order", { ascending: true });

      const roster = existingPlayers ?? [];
      const existingSelf = roster.find((p) => p.user_id === user.id);

      if (existingSelf) {
        await admin
          .from("players")
          .update({
            nickname,
            avatar: body.avatar || existingSelf.avatar,
            color: body.color || existingSelf.color,
            is_connected: true,
            last_seen_at: new Date().toISOString(),
          })
          .eq("id", existingSelf.id);

        return NextResponse.json({ roomId: room.id, code: room.code, playerId: existingSelf.id });
      }

      if (roster.length >= 16) {
        return NextResponse.json({ error: "This room is full (max 16 players)." }, { status: 409 });
      }

      const usedColors = new Set(roster.map((p) => p.color));
      const fallbackColor =
        PLAYER_COLORS.find((c) => !usedColors.has(c)) ??
        PLAYER_COLORS[roster.length % PLAYER_COLORS.length];
      const fallbackAvatar = PLAYER_AVATARS[roster.length % PLAYER_AVATARS.length].id;

      const { data: inserted, error: insertErr } = await admin
        .from("players")
        .insert({
          room_id: room.id,
          user_id: user.id,
          nickname,
          avatar: body.avatar || fallbackAvatar,
          color: body.color || fallbackColor,
          is_host: false,
          is_bot: false,
          is_connected: true,
          score: 0,
          seat_order: roster.length,
        })
        .select("id")
        .single();

      if (insertErr || !inserted) {
        return NextResponse.json(
          { error: insertErr?.message ?? "Failed to join room." },
          { status: 500 }
        );
      }

      return NextResponse.json({ roomId: room.id, code: room.code, playerId: inserted.id });
    }

    // Host-only lobby management actions
    if (room.host_user_id !== user.id) {
      return NextResponse.json({ error: "Only the room host can perform this action." }, { status: 403 });
    }

    if (body.intent === "add-bot") {
      const { data: roster } = await admin
        .from("players")
        .select("id, color, seat_order, is_bot")
        .eq("room_id", room.id);

      const list = roster ?? [];
      if (list.length >= 16) {
        return NextResponse.json({ error: "Room is already at max capacity." }, { status: 409 });
      }

      const botCount = list.filter((p) => p.is_bot).length;
      const usedColors = new Set(list.map((p) => p.color));
      const botColor =
        PLAYER_COLORS.find((c) => !usedColors.has(c)) ??
        PLAYER_COLORS[list.length % PLAYER_COLORS.length];

      const { error: botErr } = await admin.from("players").insert({
        room_id: room.id,
        user_id: crypto.randomUUID(),
        nickname: BOT_NAMES[botCount % BOT_NAMES.length],
        avatar: "bot",
        color: botColor,
        is_host: false,
        is_bot: true,
        is_connected: true,
        score: 0,
        seat_order: list.length,
      });

      if (botErr) {
        return NextResponse.json({ error: botErr.message }, { status: 500 });
      }
      return NextResponse.json({ ok: true });
    }

    if (body.intent === "remove-player" && body.playerId) {
      const { data: target } = await admin
        .from("players")
        .select("id, is_host")
        .eq("id", body.playerId)
        .eq("room_id", room.id)
        .single();

      if (!target || target.is_host) {
        return NextResponse.json({ error: "Cannot remove host player." }, { status: 400 });
      }

      await admin.from("players").delete().eq("id", target.id);
      return NextResponse.json({ ok: true });
    }

    if (body.intent === "update-room") {
      const nextGameId = body.activeGameId || room.active_game_id;
      const switchingGame = nextGameId !== room.active_game_id;
      const catalog = getCatalogGame(nextGameId);
      const prevSettings = (room.settings as Partial<RoomSettings> | null) ?? {};
      const baseSettings = switchingGame
        ? getDefaultSettingsForGame(catalog, prevSettings.roundTimerSeconds ?? 60)
        : prevSettings;
      const nextSettings = normalizeRoomSettings(
        {
          ...baseSettings,
          ...body.settings,
        },
        catalog
      );

      await admin
        .from("rooms")
        .update({
          active_game_id: nextGameId,
          settings: nextSettings,
        })
        .eq("id", room.id);

      return NextResponse.json({ ok: true });
    }

    if (body.intent === "return-lobby") {
      await admin.from("rooms").update({ status: "lobby" }).eq("id", room.id);
      await admin
        .from("public_game_state")
        .upsert({
          room_id: room.id,
          game_id: room.active_game_id,
          phase: "lobby",
          version: Date.now() % 1000000,
          state: {},
        });
      await admin.from("private_player_states").delete().eq("room_id", room.id);
      await admin.from("game_server_secrets").delete().eq("room_id", room.id);

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unsupported room intent." }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
