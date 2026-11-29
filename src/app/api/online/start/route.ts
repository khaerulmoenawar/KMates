import { NextResponse } from "next/server";
import { getCatalogGame } from "@/games/catalog";
import { getGameEngine } from "@/games/engines";
import {
  createInitialMatchSeries,
  normalizeRoomSettings,
  prepareNextSeriesRound,
} from "@/lib/session/match-settings";
import {
  createSupabaseAdminClient,
  getVerifiedRequestUser,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";
import type { MatchSeriesState, Player, RoomSettings } from "@/types/game";

interface StartGameBody {
  roomCode: string;
  gameId?: string;
  continueSeries?: boolean;
}

export async function POST(request: Request) {
  try {
    if (!isServerSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Supabase server configuration missing." },
        { status: 503 }
      );
    }

    const user = await getVerifiedRequestUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized session." }, { status: 401 });
    }

    const body = (await request.json()) as StartGameBody;
    const code = (body.roomCode ?? "").trim().toUpperCase();
    const admin = createSupabaseAdminClient();

    const { data: room, error: roomErr } = await admin
      .from("rooms")
      .select("*")
      .eq("code", code)
      .single();

    if (roomErr || !room) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }

    if (room.host_user_id !== user.id) {
      return NextResponse.json(
        { error: "Only the room host can start the game." },
        { status: 403 }
      );
    }

    const targetGameId = body.gameId || room.active_game_id;
    const catalogGame = getCatalogGame(targetGameId);
    const engine = getGameEngine(targetGameId);

    if (!catalogGame || !engine) {
      return NextResponse.json(
        { error: "Selected game is not yet playable." },
        { status: 400 }
      );
    }

    const { data: dbPlayers, error: playersErr } = await admin
      .from("players")
      .select("*")
      .eq("room_id", room.id)
      .order("seat_order", { ascending: true });

    if (playersErr || !dbPlayers) {
      return NextResponse.json({ error: "Could not load players." }, { status: 500 });
    }

    const players: Player[] = dbPlayers.map((p) => ({
      id: p.id,
      userId: p.user_id,
      nickname: p.nickname,
      avatar: p.avatar,
      color: p.color,
      isHost: p.is_host,
      isBot: p.is_bot,
      isConnected: p.is_connected,
      score: p.score,
      seatOrder: p.seat_order,
    }));

    if (players.length < catalogGame.minPlayers) {
      return NextResponse.json(
        {
          error: `${catalogGame.name} needs at least ${catalogGame.minPlayers} players (currently ${players.length}).`,
        },
        { status: 400 }
      );
    }

    const settings = normalizeRoomSettings(
      room.settings as Partial<RoomSettings> | null,
      catalogGame
    );

    const { data: existingPub } = await admin
      .from("public_game_state")
      .select("version, state")
      .eq("room_id", room.id)
      .maybeSingle();

    const prevSeries = (existingPub?.state as Record<string, unknown> | undefined)
      ?.__series as MatchSeriesState | undefined;

    const matchSeries: MatchSeriesState =
      body.continueSeries && prevSeries
        ? prepareNextSeriesRound(prevSeries)
        : createInitialMatchSeries(players, settings, catalogGame);

    const bundle = engine.init({
      players,
      settings,
      mode: "online",
      now: Date.now(),
    });

    const nextVersion = (existingPub?.version ?? 0) + 1;

    await admin
      .from("rooms")
      .update({
        active_game_id: targetGameId,
        settings,
        status: "playing",
      })
      .eq("id", room.id);

    await admin.from("public_game_state").upsert({
      room_id: room.id,
      game_id: targetGameId,
      phase: bundle.phase,
      version: nextVersion,
      state: {
        ...bundle.publicState,
        __outcome: bundle.outcome ?? null,
        __series: matchSeries,
      },
    });

    await admin.from("private_player_states").delete().eq("room_id", room.id);

    const privateRows = players.map((player) => ({
      room_id: room.id,
      player_id: player.id,
      user_id: player.userId,
      game_id: targetGameId,
      version: nextVersion,
      secret_state: bundle.privateStates[player.id] ?? {},
    }));

    if (privateRows.length > 0) {
      const { error: privErr } = await admin
        .from("private_player_states")
        .insert(privateRows);
      if (privErr) {
        return NextResponse.json({ error: privErr.message }, { status: 500 });
      }
    }

    await admin.from("game_server_secrets").upsert({
      room_id: room.id,
      game_id: targetGameId,
      version: nextVersion,
      secrets: bundle.serverSecrets ?? {},
    });

    const callerPlayer = players.find((p) => p.userId === user.id);

    return NextResponse.json({
      version: nextVersion,
      phase: bundle.phase,
      publicState: bundle.publicState,
      myPrivateState: callerPlayer ? bundle.privateStates[callerPlayer.id] ?? {} : null,
      outcome: bundle.outcome ?? null,
      matchSeries,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to start game.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
