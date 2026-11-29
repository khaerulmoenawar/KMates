import { NextResponse } from "next/server";
import { getCatalogGame } from "@/games/catalog";
import { getGameEngine } from "@/games/engines";
import { recordOnlineMatchResultsServer } from "@/lib/leaderboard/server-payout";
import {
  advanceSeriesOnRoundEnd,
  createInitialMatchSeries,
  normalizeRoomSettings,
} from "@/lib/session/match-settings";
import {
  createSupabaseAdminClient,
  getVerifiedRequestUser,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";
import type {
  EngineStateBundle,
  GameAction,
  GameOutcome,
  MatchSeriesState,
  Player,
  RoomSettings,
} from "@/types/game";

interface ActionRequestBody {
  roomCode: string;
  action: GameAction;
  actorIdOverride?: string;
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

    const body = (await request.json()) as ActionRequestBody;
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

    const { data: dbPlayers } = await admin
      .from("players")
      .select("*")
      .eq("room_id", room.id)
      .order("seat_order", { ascending: true });

    const players: Player[] = (dbPlayers ?? []).map((p) => ({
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

    const callerPlayer = players.find((p) => p.userId === user.id);
    if (!callerPlayer) {
      return NextResponse.json(
        { error: "You are not a member of this room." },
        { status: 403 }
      );
    }

    let resolvedActorId = callerPlayer.id;
    if (body.actorIdOverride && body.actorIdOverride !== callerPlayer.id) {
      const targetBot = players.find((p) => p.id === body.actorIdOverride);
      if (callerPlayer.isHost && targetBot?.isBot) {
        resolvedActorId = targetBot.id;
      }
    }

    const catalogGame = getCatalogGame(room.active_game_id);
    const engine = getGameEngine(room.active_game_id);
    if (!engine) {
      return NextResponse.json({ error: "Active game engine unavailable." }, { status: 400 });
    }

    const [{ data: pubRow }, { data: privRows }, { data: secretRow }] = await Promise.all([
      admin.from("public_game_state").select("*").eq("room_id", room.id).single(),
      admin.from("private_player_states").select("*").eq("room_id", room.id),
      admin.from("game_server_secrets").select("*").eq("room_id", room.id).maybeSingle(),
    ]);

    if (!pubRow) {
      return NextResponse.json({ error: "No active game state found." }, { status: 404 });
    }

    const rawPublic = { ...(pubRow.state as Record<string, unknown>) };
    const prevOutcome = (rawPublic.__outcome as GameOutcome | null | undefined) ?? null;
    let matchSeries =
      (rawPublic.__series as MatchSeriesState | null | undefined) ?? null;
    delete rawPublic.__outcome;
    delete rawPublic.__series;

    const privateStatesMap: Record<string, Record<string, unknown>> = {};
    for (const row of privRows ?? []) {
      privateStatesMap[row.player_id] = (row.secret_state as Record<string, unknown>) ?? {};
    }

    const currentBundle: EngineStateBundle = {
      phase: pubRow.phase,
      publicState: rawPublic,
      privateStates: privateStatesMap,
      serverSecrets: (secretRow?.secrets as Record<string, unknown>) ?? {},
      outcome: prevOutcome,
    };

    const settings = normalizeRoomSettings(
      room.settings as Partial<RoomSettings> | null,
      catalogGame
    );

    const nextBundle = engine.reduce(currentBundle, body.action, resolvedActorId, {
      players,
      settings,
      mode: "online",
      now: Date.now(),
    });

    if (
      pubRow.phase !== "gameover" &&
      nextBundle.phase === "gameover" &&
      nextBundle.outcome
    ) {
      const baseSeries =
        matchSeries ?? createInitialMatchSeries(players, settings, catalogGame);
      matchSeries = advanceSeriesOnRoundEnd(baseSeries, nextBundle.outcome);
    }

    const nextVersion = (pubRow.version ?? 1) + 1;
    let finalOutcome = nextBundle.outcome ?? null;

    const justFinishedRound =
      pubRow.phase !== "gameover" &&
      nextBundle.phase === "gameover" &&
      Boolean(finalOutcome);

    if (justFinishedRound && finalOutcome) {
      await admin.from("rooms").update({ status: "finished" }).eq("id", room.id);

      for (const [playerId, delta] of Object.entries(finalOutcome.scoreDeltas)) {
        const existing = players.find((p) => p.id === playerId);
        if (existing && delta !== 0) {
          await admin
            .from("players")
            .update({ score: existing.score + delta })
            .eq("id", playerId);
        }
      }

      // Only pay out ranked online trophies when the full series/match completes!
      const isFinalMatchComplete = !matchSeries || matchSeries.isSeriesComplete;
      if (isFinalMatchComplete) {
        const trophyDeltas = await recordOnlineMatchResultsServer({
          roomId: room.id,
          matchVersion: nextVersion,
          gameId: room.active_game_id,
          players,
          outcome: finalOutcome,
          series: matchSeries,
        });
        if (Object.keys(trophyDeltas).length > 0) {
          finalOutcome = { ...finalOutcome, trophyDeltas };
        }
      }
    }

    await admin.from("public_game_state").upsert({
      room_id: room.id,
      game_id: room.active_game_id,
      phase: nextBundle.phase,
      version: nextVersion,
      state: {
        ...nextBundle.publicState,
        __outcome: finalOutcome,
        __series: matchSeries,
      },
    });

    if (Object.keys(nextBundle.privateStates).length > 0) {
      const upserts = players.map((p) => ({
        room_id: room.id,
        player_id: p.id,
        user_id: p.userId,
        game_id: room.active_game_id,
        version: nextVersion,
        secret_state: nextBundle.privateStates[p.id] ?? {},
      }));
      await admin
        .from("private_player_states")
        .upsert(upserts, { onConflict: "room_id,player_id" });
    }

    await admin.from("game_server_secrets").upsert({
      room_id: room.id,
      game_id: room.active_game_id,
      version: nextVersion,
      secrets: nextBundle.serverSecrets ?? {},
    });

    return NextResponse.json({
      version: nextVersion,
      phase: nextBundle.phase,
      publicState: nextBundle.publicState,
      myPrivateState:
        nextBundle.privateStates[callerPlayer.id] ??
        privateStatesMap[callerPlayer.id] ??
        null,
      outcome: finalOutcome,
      matchSeries,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Action execution failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
