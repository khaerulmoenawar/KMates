import type { GameOutcome, MatchSeriesState, Player } from "@/types/game";

export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;
export const INTERNAL_AUTH_DOMAIN = "kmates.local";

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateUsername(raw: string): { valid: boolean; error?: string } {
  const trimmed = raw.trim();
  if (trimmed.length < 3 || trimmed.length > 20) {
    return { valid: false, error: "Username must be 3 to 20 characters." };
  }
  if (!USERNAME_REGEX.test(trimmed)) {
    return {
      valid: false,
      error: "Username can only contain letters, numbers, and underscores.",
    };
  }
  return { valid: true };
}

export function usernameToInternalEmail(username: string): string {
  return `${normalizeUsername(username)}@${INTERNAL_AUTH_DOMAIN}`;
}

export function computeWinRate(wins: number, matchesPlayed: number): number {
  if (matchesPlayed <= 0) return 0;
  return Math.round((wins / matchesPlayed) * 100);
}

/**
 * Placement-weighted online trophy calculation matching the Postgres
 * `record_online_match_results` RPC formula.
 * - Requires at least 2 non-bot human players.
 * - Scaled by lobby size (1.0x at 2p up to 2.0x at 12p).
 * - +25 (scaled) for winners, +10 (scaled) for 2nd (in 3+ lobbies),
 *   +4 (scaled) for 3rd (in 5+ lobbies), -10 for last place.
 */
export function computeOnlineMatchRankings(
  players: Player[],
  outcome: GameOutcome,
  series: MatchSeriesState | null
): {
  humanCount: number;
  winnerUserIds: string[];
  rankedUserIds: string[];
  previewDeltasByUserId: Record<string, number>;
} {
  const humanPlayers = players.filter((p) => !p.isBot);
  const humanCount = humanPlayers.length;

  if (humanCount < 2) {
    return {
      humanCount,
      winnerUserIds: [],
      rankedUserIds: [],
      previewDeltasByUserId: {},
    };
  }

  const useSeriesStandings = Boolean(
    series && !series.managedInternally && series.roundHistory.length > 1
  );

  const scoreFor = (p: Player): number => {
    if (useSeriesStandings && series) {
      return series.seriesScores[p.id] ?? 0;
    }
    return outcome.scoreDeltas[p.id] ?? 0;
  };

  let winnerIds = new Set(outcome.winnerIds);
  if (useSeriesStandings && series) {
    const topSeries = Math.max(0, ...humanPlayers.map((p) => series.seriesScores[p.id] ?? 0));
    winnerIds = new Set(
      humanPlayers
        .filter((p) => (series.seriesScores[p.id] ?? 0) === topSeries && topSeries > 0)
        .map((p) => p.id)
    );
    if (winnerIds.size === 0) {
      winnerIds = new Set(outcome.winnerIds);
    }
  }

  const sortedHumans = [...humanPlayers].sort((a, b) => {
    const aWin = winnerIds.has(a.id) ? 1 : 0;
    const bWin = winnerIds.has(b.id) ? 1 : 0;
    if (aWin !== bWin) return bWin - aWin;
    const diff = scoreFor(b) - scoreFor(a);
    if (diff !== 0) return diff;
    return b.score - a.score;
  });

  const winnerUserIds = sortedHumans
    .filter((p) => winnerIds.has(p.id))
    .map((p) => p.userId);
  const rankedUserIds = sortedHumans.map((p) => p.userId);

  const lobbyScale = 1 + Math.min(Math.max(humanCount - 2, 0), 10) * 0.1;
  const previewDeltasByUserId: Record<string, number> = {};

  sortedHumans.forEach((player, idx) => {
    const placement = idx + 1;
    const isWinner = winnerIds.has(player.id);
    let delta = 0;

    if (isWinner) {
      delta = Math.round(25 * lobbyScale);
    } else if (placement === sortedHumans.length) {
      delta = -10;
    } else if (placement === 2 && humanCount >= 3) {
      delta = Math.round(10 * lobbyScale);
    } else if (placement === 3 && humanCount >= 5) {
      delta = Math.round(4 * lobbyScale);
    }

    previewDeltasByUserId[player.userId] = delta;
  });

  return {
    humanCount,
    winnerUserIds,
    rankedUserIds,
    previewDeltasByUserId,
  };
}
