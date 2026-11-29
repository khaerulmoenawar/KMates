import { computeOnlineMatchRankings } from "@/lib/leaderboard/scoring";
import {
  createSupabaseAdminClient,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";
import type { GameOutcome, MatchSeriesState, Player } from "@/types/game";

/**
 * Trusted server-only match payout helper (NOT a client-callable Server Action).
 * Called exclusively by authoritative online match route handlers once a room
 * transitions to `status = 'finished'` with at least 2 human players.
 */
export async function recordOnlineMatchResultsServer(input: {
  roomId: string;
  matchVersion: number;
  gameId: string;
  players: Player[];
  outcome: GameOutcome;
  series: MatchSeriesState | null;
}): Promise<Record<string, number>> {
  if (!isServerSupabaseConfigured()) {
    return {};
  }

  const rankings = computeOnlineMatchRankings(
    input.players,
    input.outcome,
    input.series
  );

  // Strict Online-Only check: require at least 2 non-bot human players
  if (rankings.humanCount < 2) {
    return {};
  }

  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.rpc("record_online_match_results", {
      p_room_id: input.roomId,
      p_match_version: input.matchVersion,
      p_game_id: input.gameId,
      p_winner_user_ids: rankings.winnerUserIds,
      p_ranked_user_ids: rankings.rankedUserIds,
    });

    if (error || !data || typeof data !== "object") {
      return {};
    }

    const deltas: Record<string, number> = {};
    for (const [uid, val] of Object.entries(data as Record<string, unknown>)) {
      if (typeof val === "number") {
        deltas[uid] = val;
      }
    }
    return deltas;
  } catch {
    return {};
  }
}
