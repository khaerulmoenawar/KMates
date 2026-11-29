import type {
  GameCatalogEntry,
  GameOutcome,
  MatchSeriesState,
  Player,
  RoomSettings,
} from "@/types/game";

export function getDefaultSettingsForGame(
  game: GameCatalogEntry | undefined,
  prevTimer = 60
): RoomSettings {
  const schema = game?.matchSettings;
  if (!schema || schema.kind === "best_of") {
    return {
      roundTimerSeconds: prevTimer,
      winCondition: "best_of",
      roundCount: 1,
      targetScore: 10,
      bestOf: schema?.defaultBestOf ?? 1,
    };
  }
  return {
    roundTimerSeconds: prevTimer,
    winCondition: schema.defaultWinCondition,
    roundCount: schema.defaultRounds ?? 5,
    targetScore: schema.defaultTargetScore ?? 10,
    bestOf: 1,
  };
}

export function normalizeRoomSettings(
  raw: Partial<RoomSettings> | null | undefined,
  game?: GameCatalogEntry
): RoomSettings {
  const defaults = getDefaultSettingsForGame(game, raw?.roundTimerSeconds ?? 60);
  const schema = game?.matchSettings;

  const roundTimerSeconds =
    typeof raw?.roundTimerSeconds === "number" && raw.roundTimerSeconds >= 0
      ? Math.min(300, Math.floor(raw.roundTimerSeconds))
      : defaults.roundTimerSeconds;

  const roundCount =
    typeof raw?.roundCount === "number" && raw.roundCount >= 1
      ? Math.min(20, Math.floor(raw.roundCount))
      : defaults.roundCount;

  const targetScore =
    typeof raw?.targetScore === "number" && raw.targetScore >= 2
      ? Math.min(50, Math.floor(raw.targetScore))
      : defaults.targetScore;

  const bestOf =
    typeof raw?.bestOf === "number" && raw.bestOf >= 1
      ? raw.bestOf >= 3
        ? 3
        : 1
      : defaults.bestOf;

  let winCondition = raw?.winCondition ?? defaults.winCondition;
  if (schema?.kind === "best_of") {
    winCondition = "best_of";
  } else if (schema?.kind === "rounds_or_score" && winCondition === "best_of") {
    winCondition = schema.defaultWinCondition;
  }

  return {
    roundTimerSeconds,
    winCondition,
    roundCount,
    targetScore,
    bestOf,
  };
}

export function createInitialMatchSeries(
  players: readonly Player[],
  settings: RoomSettings,
  game?: GameCatalogEntry
): MatchSeriesState {
  const seriesScores: Record<string, number> = {};
  for (const p of players) {
    seriesScores[p.id] = 0;
  }
  return {
    currentRound: 1,
    winCondition: settings.winCondition,
    roundCount: settings.roundCount,
    targetScore: settings.targetScore,
    bestOf: settings.bestOf,
    seriesScores,
    previousScores: { ...seriesScores },
    roundHistory: [],
    isSeriesComplete: false,
    managedInternally: Boolean(game?.internalMultiRound),
  };
}

/**
 * Updates MatchSeriesState when a game round ends (`phase === 'gameover'`)
 * and decides whether to show Between-Round Recap or the Final Match Podium.
 */
export function advanceSeriesOnRoundEnd(
  series: MatchSeriesState,
  outcome: GameOutcome
): MatchSeriesState {
  // Games like Wavelength, Herd Mentality, Just One, Blackjack manage all rounds internally
  if (series.managedInternally) {
    const nextScores = { ...series.seriesScores };
    for (const [pid, delta] of Object.entries(outcome.scoreDeltas)) {
      nextScores[pid] = (nextScores[pid] ?? 0) + delta;
    }
    return {
      ...series,
      previousScores: { ...series.seriesScores },
      seriesScores: nextScores,
      roundHistory: [
        ...series.roundHistory,
        {
          round: series.currentRound,
          headline: outcome.headline,
          winnerIds: outcome.winnerIds,
          scoreDeltas: outcome.scoreDeltas,
        },
      ],
      isSeriesComplete: true,
    };
  }

  const previousScores = { ...series.seriesScores };
  const nextScores = { ...series.seriesScores };

  if (series.winCondition === "best_of") {
    for (const winnerId of outcome.winnerIds) {
      nextScores[winnerId] = (nextScores[winnerId] ?? 0) + 1;
    }
  } else {
    for (const [pid, delta] of Object.entries(outcome.scoreDeltas)) {
      nextScores[pid] = (nextScores[pid] ?? 0) + delta;
    }
  }

  const maxScore = Math.max(0, ...Object.values(nextScores));
  let isSeriesComplete = false;

  if (series.winCondition === "best_of") {
    const winsNeeded = Math.ceil(series.bestOf / 2);
    isSeriesComplete = maxScore >= winsNeeded || series.currentRound >= series.bestOf;
  } else if (series.winCondition === "target_score") {
    isSeriesComplete = maxScore >= series.targetScore;
  } else {
    isSeriesComplete = series.currentRound >= series.roundCount;
  }

  return {
    ...series,
    previousScores,
    seriesScores: nextScores,
    roundHistory: [
      ...series.roundHistory,
      {
        round: series.currentRound,
        headline: outcome.headline,
        winnerIds: outcome.winnerIds,
        scoreDeltas: outcome.scoreDeltas,
      },
    ],
    isSeriesComplete,
  };
}

export function prepareNextSeriesRound(series: MatchSeriesState): MatchSeriesState {
  return {
    ...series,
    currentRound: series.currentRound + 1,
    previousScores: { ...series.seriesScores },
    isSeriesComplete: false,
  };
}

/**
 * Formats a compact HUD progress label (e.g., "Round 2 / 5", "Target: 10 Pts", "Best of 3 • Game 2").
 */
export function formatSeriesHudLabel(
  series: MatchSeriesState | null,
  publicState: Record<string, unknown> | null,
  locale: "en" | "id"
): string | null {
  if (!series) return null;
  const isId = locale === "id";

  // Check if an internal multi-round game exposes `round`/`handNumber` directly
  if (series.managedInternally && publicState) {
    const round =
      typeof publicState.round === "number"
        ? publicState.round
        : typeof publicState.handNumber === "number"
          ? publicState.handNumber
          : null;
    const maxRounds =
      typeof publicState.maxRounds === "number"
        ? publicState.maxRounds
        : typeof publicState.maxHands === "number"
          ? publicState.maxHands
          : typeof publicState.totalRounds === "number"
            ? publicState.totalRounds
            : null;
    if (series.winCondition === "target_score") {
      return isId
        ? `Target: ${series.targetScore} Poin`
        : `Target: ${series.targetScore} Pts`;
    }
    if (round !== null && maxRounds !== null) {
      return isId ? `Ronde ${round} / ${maxRounds}` : `Round ${round} / ${maxRounds}`;
    }
    if (round !== null) {
      return isId ? `Ronde ${round}` : `Round ${round}`;
    }
    return null;
  }

  if (series.winCondition === "best_of") {
    if (series.bestOf <= 1) {
      return isId ? "Best of 1" : "Best of 1";
    }
    return isId
      ? `Best of ${series.bestOf} • Gim ${series.currentRound}`
      : `Best of ${series.bestOf} • Game ${series.currentRound}`;
  }

  if (series.winCondition === "target_score") {
    return isId
      ? `Ronde ${series.currentRound} • Target ${series.targetScore} Poin`
      : `Round ${series.currentRound} • Target ${series.targetScore} Pts`;
  }

  return isId
    ? `Ronde ${series.currentRound} / ${series.roundCount}`
    : `Round ${series.currentRound} / ${series.roundCount}`;
}

/**
 * Ultra-compact round badge for narrow mobile HUDs (360px+), e.g. `R1/5`,
 * `Bo3 G2`, `R2 50pt`, or `T50pt`. Language-neutral so it never wraps.
 */
export function formatSeriesHudCompactLabel(
  series: MatchSeriesState | null,
  publicState: Record<string, unknown> | null
): string | null {
  if (!series) return null;

  if (series.managedInternally && publicState) {
    const round =
      typeof publicState.round === "number"
        ? publicState.round
        : typeof publicState.handNumber === "number"
          ? publicState.handNumber
          : null;
    const maxRounds =
      typeof publicState.maxRounds === "number"
        ? publicState.maxRounds
        : typeof publicState.maxHands === "number"
          ? publicState.maxHands
          : typeof publicState.totalRounds === "number"
            ? publicState.totalRounds
            : null;
    if (series.winCondition === "target_score") {
      return `T${series.targetScore}pt`;
    }
    if (round !== null && maxRounds !== null) return `R${round}/${maxRounds}`;
    if (round !== null) return `R${round}`;
    return null;
  }

  if (series.winCondition === "best_of") {
    return series.bestOf <= 1 ? "Bo1" : `Bo${series.bestOf} G${series.currentRound}`;
  }

  if (series.winCondition === "target_score") {
    return `R${series.currentRound} ${series.targetScore}pt`;
  }

  return `R${series.currentRound}/${series.roundCount}`;
}
