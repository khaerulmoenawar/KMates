"use server";

import { getCatalogGame } from "@/games/catalog";
import { PLAYER_AVATARS, PLAYER_COLORS } from "@/lib/constants";
import { getDefaultSettingsForGame } from "@/lib/session/match-settings";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  createSupabaseTokenClient,
  getVerifiedUserFromTokenOrCookies,
  isPublicSupabaseConfigured,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";
import { generateRoomCode } from "@/lib/utils";

export interface RoomActionResult {
  ok: boolean;
  code?: string;
  roomId?: string;
  playerId?: string;
  error?: string;
}

async function getRoomWriteClient(accessToken?: string | null) {
  if (isServerSupabaseConfigured()) {
    return createSupabaseAdminClient();
  }
  if (accessToken?.trim()) {
    return createSupabaseTokenClient(accessToken.trim());
  }
  return createSupabaseServerClient();
}

/**
 * Authoritative Server Action for creating an Online Room.
 * Strictly awaits the rooms INSERT, players INSERT, public_game_state UPSERT,
 * and confirms the inserted row is readable BEFORE returning the normalized 4-letter code.
 */
export async function createOnlineRoomAction(input: {
  nickname: string;
  avatar?: string;
  color?: string;
  activeGameId?: string;
  accessToken?: string;
}): Promise<RoomActionResult> {
  try {
    if (!isPublicSupabaseConfigured()) {
      return {
        ok: false,
        error:
          "Online multiplayer requires Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY).",
      };
    }

    const user = await getVerifiedUserFromTokenOrCookies(input.accessToken);
    if (!user) {
      return {
        ok: false,
        error:
          "Active session required to create a room. Please retry or sign in as a guest.",
      };
    }

    const db = await getRoomWriteClient(input.accessToken);

    // Prefer registered profile defaults if user omitted overrides
    const { data: profileRow } = await db
      .from("profiles")
      .select("display_name, avatar_id, accent_color")
      .eq("id", user.id)
      .maybeSingle();

    const nickname =
      input.nickname.trim().slice(0, 24) || profileRow?.display_name || "Host";
    const avatar = input.avatar || profileRow?.avatar_id || PLAYER_AVATARS[0].id;
    const color = input.color || profileRow?.accent_color || PLAYER_COLORS[0];
    const activeGameId = input.activeGameId || "mr-white";
    const initialSettings = getDefaultSettingsForGame(
      getCatalogGame(activeGameId),
      60
    );

    let roomRow: { id: string; code: string } | null = null;
    let lastInsertError: string | null = null;

    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate = generateRoomCode(4).trim().toUpperCase();
      const { data, error } = await db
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
        roomRow = {
          id: data.id,
          code: data.code.trim().toUpperCase(),
        };
        break;
      }

      lastInsertError = error?.message ?? "Failed to create room row.";
      // Only retry automatically on unique room-code collisions (23505)
      if (error?.code && error.code !== "23505") {
        break;
      }
    }

    if (!roomRow) {
      return {
        ok: false,
        error:
          lastInsertError ??
          "Could not persist new room in database. Verify supabase/schema.sql is applied.",
      };
    }

    // Strictly await and verify the host record in players
    const { data: hostPlayer, error: playerErr } = await db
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

    if (playerErr || !hostPlayer?.id) {
      // Clean up orphaned room row if host player insert failed
      await db.from("rooms").delete().eq("id", roomRow.id);
      return {
        ok: false,
        error:
          playerErr?.message ??
          "Room could not register host seat. Check Supabase RLS policies.",
      };
    }

    // Initialize lobby public_game_state row
    const { error: pubErr } = await db.from("public_game_state").insert({
      room_id: roomRow.id,
      game_id: activeGameId,
      phase: "lobby",
      version: 1,
      state: {},
    });

    if (pubErr) {
      await db.from("rooms").delete().eq("id", roomRow.id);
      return {
        ok: false,
        error: `Could not initialize room state: ${pubErr.message}`,
      };
    }

    // Confirm the inserted room is immediately queryable by normalized uppercase code
    const { data: verifiedRoom, error: verifyErr } = await db
      .from("rooms")
      .select("id, code")
      .eq("code", roomRow.code)
      .single();

    if (verifyErr || !verifiedRoom?.code) {
      return {
        ok: false,
        error:
          verifyErr?.message ??
          "Room was created but could not be verified. Check rooms SELECT RLS policy.",
      };
    }

    return {
      ok: true,
      roomId: verifiedRoom.id,
      code: verifiedRoom.code.trim().toUpperCase(),
      playerId: hostPlayer.id,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Unexpected room creation error.",
    };
  }
}

/**
 * Authoritative Server Action for joining an existing Online Room via 4-letter code.
 */
export async function joinOnlineRoomAction(input: {
  code: string;
  nickname: string;
  avatar?: string;
  color?: string;
  accessToken?: string;
}): Promise<RoomActionResult> {
  try {
    if (!isPublicSupabaseConfigured()) {
      return {
        ok: false,
        error: "Online multiplayer requires Supabase environment variables.",
      };
    }

    const normalizedCode = (input.code ?? "").trim().toUpperCase();
    if (normalizedCode.length !== 4) {
      return { ok: false, error: "Enter a valid 4-letter room code." };
    }

    const user = await getVerifiedUserFromTokenOrCookies(input.accessToken);
    if (!user) {
      return { ok: false, error: "Active session required to join a room." };
    }

    const db = await getRoomWriteClient(input.accessToken);

    const { data: room, error: roomErr } = await db
      .from("rooms")
      .select("id, code")
      .eq("code", normalizedCode)
      .single();

    if (roomErr || !room) {
      return {
        ok: false,
        error: `Room "${normalizedCode}" could not be found. Check the 4-letter code.`,
      };
    }

    const { data: profileRow } = await db
      .from("profiles")
      .select("display_name, avatar_id, accent_color")
      .eq("id", user.id)
      .maybeSingle();

    const nickname =
      input.nickname.trim().slice(0, 24) || profileRow?.display_name || "Player";

    const { data: existingPlayers } = await db
      .from("players")
      .select("id, user_id, avatar, color, seat_order")
      .eq("room_id", room.id)
      .order("seat_order", { ascending: true });

    const roster = existingPlayers ?? [];
    const existingSelf = roster.find((p) => p.user_id === user.id);

    if (existingSelf) {
      const { error: updateErr } = await db
        .from("players")
        .update({
          nickname,
          avatar: input.avatar || profileRow?.avatar_id || existingSelf.avatar,
          color: input.color || profileRow?.accent_color || existingSelf.color,
          is_connected: true,
          last_seen_at: new Date().toISOString(),
        })
        .eq("id", existingSelf.id);

      if (updateErr) {
        return { ok: false, error: updateErr.message };
      }

      return {
        ok: true,
        roomId: room.id,
        code: room.code.trim().toUpperCase(),
        playerId: existingSelf.id,
      };
    }

    if (roster.length >= 16) {
      return { ok: false, error: "This room is full (max 16 players)." };
    }

    const usedColors = new Set(roster.map((p) => p.color));
    const fallbackColor =
      PLAYER_COLORS.find((c) => !usedColors.has(c)) ??
      PLAYER_COLORS[roster.length % PLAYER_COLORS.length];
    const fallbackAvatar =
      PLAYER_AVATARS[roster.length % (PLAYER_AVATARS.length - 1)].id;

    const { data: inserted, error: insertErr } = await db
      .from("players")
      .insert({
        room_id: room.id,
        user_id: user.id,
        nickname,
        avatar: input.avatar || profileRow?.avatar_id || fallbackAvatar,
        color: input.color || profileRow?.accent_color || fallbackColor,
        is_host: false,
        is_bot: false,
        is_connected: true,
        score: 0,
        seat_order: roster.length,
      })
      .select("id")
      .single();

    if (insertErr || !inserted?.id) {
      return {
        ok: false,
        error: insertErr?.message ?? "Failed to join room.",
      };
    }

    return {
      ok: true,
      roomId: room.id,
      code: room.code.trim().toUpperCase(),
      playerId: inserted.id,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to join online room.",
    };
  }
}
