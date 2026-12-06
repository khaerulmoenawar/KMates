import { shuffleArray } from "@/lib/engines/roles";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
  Player,
} from "@/types/game";
import { matchQuizTypedAnswer } from "./fuzzy";
import type {
  QuizAnswerMode,
  QuizEngineConfig,
  QuizItem,
  QuizLifelineCount,
  QuizPrivateState,
  QuizPublicOption,
  QuizPublicQuestion,
  QuizPublicState,
  QuizRevealedSubmission,
  QuizRevealSummary,
  QuizServerSecrets,
  QuizStoredSubmission,
} from "./types";

type QuizBundle = EngineStateBundle<QuizPublicState, QuizPrivateState, QuizServerSecrets>;

function filterItemsForDeck(items: readonly QuizItem[], deckId: string): QuizItem[] {
  if (!deckId || deckId === "all") return [...items];
  const matched = items.filter((item) => item.deckTags.includes(deckId));
  return matched.length >= 4 ? matched : [...items];
}

function resolveInitialTimer(ctx: GameEngineContext, defaultBlitz: number): number {
  const configured = ctx.settings.roundTimerSeconds;
  if (configured === 0) return 0;
  // Rooms default to 60s for slow board/social games; give quiz games a crisp 20s default
  // while honoring explicit host timer choices (15s, 30s, 90s, 120s).
  if (configured === 60) return defaultBlitz;
  return Math.max(8, Math.min(120, configured));
}

function emptyPrivateState(roundKey: string): QuizPrivateState {
  return {
    roundKey,
    submitted: false,
    selectedOptionId: null,
    typedText: null,
    hintTextEn: null,
    hintTextId: null,
    eliminatedOptionIds: [],
  };
}

function computeClosedTiles(
  answerMode: QuizAnswerMode,
  timerSeconds: number,
  roundStartedAt: number,
  now: number
): number {
  if (answerMode !== "tile_reveal") return 0;
  const elapsedMs = Math.max(0, now - roundStartedAt);
  const fullRevealMs =
    timerSeconds > 0 ? Math.max(4000, timerSeconds * 1000 * 0.72) : 12000;
  const intervalMs = fullRevealMs / 4;
  const opened = Math.min(4, Math.floor(elapsedMs / intervalMs));
  return Math.max(0, 4 - opened);
}

/**
 * Generates 4 smart multiple-choice options with opaque per-round IDs ("opt_0".."opt_3").
 * Prefers same-tag / same-region / same-league distractors first to make rounds genuinely exciting,
 * while strictly excluding near-identical visual pairs listed in `excludeTokens`.
 */
function buildQuestionAndAnswer(
  item: QuizItem,
  allItems: readonly QuizItem[],
  round: number,
  answerMode: QuizAnswerMode,
  deckId: string,
  config: QuizEngineConfig
): { question: QuizPublicQuestion; correctOptionId: string | null } {
  const roundKey = `${config.id}_r${round}_${item.token}_${Math.floor(Math.random() * 10000)}`;
  const deckPrompt = config.deckPromptOverride?.[deckId];
  const promptEn = item.promptEn ?? deckPrompt?.en ?? config.defaultPromptEn;
  const promptId = item.promptId ?? deckPrompt?.id ?? config.defaultPromptId;
  const tileRevealOrder = shuffleArray([0, 1, 2, 3]);

  if (answerMode === "type" && config.supportsTypeMode !== false) {
    return {
      question: {
        roundKey,
        token: item.token,
        difficulty: item.difficulty,
        promptEn,
        promptId,
        badgeEn: item.badgeEn ?? null,
        badgeId: item.badgeId ?? null,
        topicKey: item.topicKey ?? null,
        options: [],
        tileRevealOrder,
      },
      correctOptionId: null,
    };
  }

  if (item.customOptions && item.customOptions.length >= 2) {
    const shuffled = shuffleArray(item.customOptions.slice(0, 4));
    let correctOptionId: string | null = null;
    const options: QuizPublicOption[] = shuffled.map((opt, idx) => {
      const id = `opt_${idx}`;
      if (opt.isCorrect || opt.en.toLowerCase() === item.answerEn.toLowerCase()) {
        correctOptionId = id;
      }
      return { id, labelEn: opt.en, labelId: opt.id };
    });
    if (!correctOptionId && options.length > 0) {
      correctOptionId = options[0].id;
    }
    return {
      question: {
        roundKey,
        token: item.token,
        difficulty: item.difficulty,
        promptEn,
        promptId,
        badgeEn: item.badgeEn ?? null,
        badgeId: item.badgeId ?? null,
        topicKey: item.topicKey ?? null,
        options,
        tileRevealOrder,
      },
      correctOptionId,
    };
  }

  const excluded = new Set<string>([item.token, ...(item.excludeTokens ?? [])]);
  const usedLabels = new Set<string>([item.answerEn.toLowerCase()]);

  const eligible = allItems.filter(
    (other) =>
      !excluded.has(other.token) &&
      !(other.excludeTokens ?? []).includes(item.token) &&
      !usedLabels.has(other.answerEn.toLowerCase())
  );

  // Split distractors into close peers (shared non-generic tag) and general pool
  const sharedTagSet = new Set(
    item.deckTags.filter((t) => t !== "popular" && t !== "hard" && t !== "all")
  );
  const peers = shuffleArray(
    eligible.filter((other) => other.deckTags.some((t) => sharedTagSet.has(t)))
  );
  const others = shuffleArray(
    eligible.filter((other) => !other.deckTags.some((t) => sharedTagSet.has(t)))
  );

  const picked: QuizItem[] = [];
  // Prefer up to 2 close peers + 1 broader distractor (or 3 peers on hard rounds)
  const peerQuota = item.difficulty >= 2 ? 3 : 2;
  for (const cand of [...peers.slice(0, peerQuota), ...others, ...peers.slice(peerQuota)]) {
    if (picked.length >= 3) break;
    const key = cand.answerEn.toLowerCase();
    if (usedLabels.has(key)) continue;
    usedLabels.add(key);
    picked.push(cand);
  }

  const combined = shuffleArray([item, ...picked]);
  let correctOptionId: string | null = null;
  const options: QuizPublicOption[] = combined.map((entry, idx) => {
    const id = `opt_${idx}`;
    if (entry.token === item.token) {
      correctOptionId = id;
    }
    return {
      id,
      labelEn: entry.answerEn,
      labelId: entry.answerId,
    };
  });

  return {
    question: {
      roundKey,
      token: item.token,
      difficulty: item.difficulty,
      promptEn,
      promptId,
      badgeEn: item.badgeEn ?? null,
      badgeId: item.badgeId ?? null,
      topicKey: item.topicKey ?? null,
      options,
      tileRevealOrder,
    },
    correctOptionId,
  };
}

function pickBotSkills(players: readonly Player[]): Record<string, number> {
  const skills: Record<string, number> = {};
  const tiers = [0.62, 0.72, 0.78, 0.56, 0.82, 0.67];
  let idx = 0;
  for (const p of players) {
    if (p.isBot) {
      skills[p.id] = tiers[idx % tiers.length];
      idx++;
    }
  }
  return skills;
}

function buildLifelines(
  playerOrder: readonly string[],
  maxRounds: number,
  winCondition: string
): Record<string, QuizLifelineCount> {
  const count = winCondition === "target_score" || maxRounds >= 15 ? 3 : 2;
  const map: Record<string, QuizLifelineCount> = {};
  for (const pid of playerOrder) {
    map[pid] = { fifty: count, hint: count };
  }
  return map;
}

function resolveRoundOutcome(
  current: QuizBundle,
  itemByToken: Map<string, QuizItem>,
  ctx: GameEngineContext
): QuizBundle {
  const { publicState, serverSecrets, privateStates } = current;
  const activeItem = itemByToken.get(serverSecrets.activeToken);
  if (!activeItem) return current;

  const acceptedAnswers = [
    activeItem.answerEn,
    activeItem.answerId,
    ...(activeItem.aliases ?? []),
  ];

  const isTypeMode = publicState.answerMode === "type";
  const isOnline = ctx.mode === "online";
  const roundWindowMs =
    publicState.timerSeconds > 0 ? publicState.timerSeconds * 1000 : 20000;

  const nextScores = { ...publicState.scores };
  const nextStreaks = { ...publicState.streaks };
  const nextBestStreaks = { ...publicState.bestStreaks };
  const nextCorrectCounts = { ...publicState.correctCounts };
  const nextTotalResponseMs = { ...publicState.totalResponseMs };

  let fastestPlayerId: string | null = null;
  let fastestMs = Number.POSITIVE_INFINITY;

  const evaluations = publicState.playerOrder.map((pid) => {
    const sub: QuizStoredSubmission | undefined = serverSecrets.submissions[pid];
    if (!sub) {
      return {
        pid,
        sub: null,
        isCorrect: false,
        isExact: false,
        responseMs: null as number | null,
      };
    }

    const responseMs = Math.max(150, Math.round(sub.submittedAt - publicState.roundStartedAt));
    let isCorrect = false;
    let isExact = true;

    if (isTypeMode) {
      const res = matchQuizTypedAnswer(sub.typedText ?? "", acceptedAnswers);
      isCorrect = res.matched;
      isExact = res.exact;
    } else {
      isCorrect =
        serverSecrets.correctOptionId !== null &&
        sub.optionId === serverSecrets.correctOptionId;
      isExact = isCorrect;
    }

    if (isCorrect && isOnline && responseMs < fastestMs) {
      fastestMs = responseMs;
      fastestPlayerId = pid;
    }

    return { pid, sub, isCorrect, isExact, responseMs };
  });

  const revealedSubmissions: QuizRevealedSubmission[] = evaluations.map(
    ({ pid, sub, isCorrect, isExact, responseMs }) => {
      if (!sub) {
        nextStreaks[pid] = 0;
        return {
          playerId: pid,
          optionId: null,
          typedText: null,
          isCorrect: false,
          isExactMatch: false,
          pointsEarned: 0,
          basePts: 0,
          speedPts: 0,
          streakPts: 0,
          eaglePts: 0,
          usedHint: false,
          usedFifty: false,
          responseMs: null,
          newStreak: 0,
          timedOut: true,
        };
      }

      if (!isCorrect) {
        nextStreaks[pid] = 0;
        return {
          playerId: pid,
          optionId: sub.optionId,
          typedText: sub.typedText,
          isCorrect: false,
          isExactMatch: false,
          pointsEarned: 0,
          basePts: 0,
          speedPts: 0,
          streakPts: 0,
          eaglePts: 0,
          usedHint: sub.usedHint,
          usedFifty: sub.usedFifty,
          responseMs: isOnline ? responseMs : null,
          newStreak: 0,
          timedOut: false,
        };
      }

      const newStreak = (nextStreaks[pid] ?? 0) + 1;
      nextStreaks[pid] = newStreak;
      nextBestStreaks[pid] = Math.max(nextBestStreaks[pid] ?? 0, newStreak);
      nextCorrectCounts[pid] = (nextCorrectCounts[pid] ?? 0) + 1;
      if (isOnline && responseMs !== null) {
        nextTotalResponseMs[pid] = (nextTotalResponseMs[pid] ?? 0) + responseMs;
      }

      const usedLifeline = sub.usedHint || sub.usedFifty;
      const basePts = isTypeMode ? 3 : 2;
      // Online simultaneous race rewards crisp fast lock-ins (unless a lifeline was used)
      const isQuick =
        isOnline &&
        !usedLifeline &&
        responseMs !== null &&
        (pid === fastestPlayerId || responseMs <= roundWindowMs * 0.42);
      const speedPts = isQuick ? 1 : 0;
      const streakPts = newStreak >= 3 ? 1 : 0;
      const eaglePts =
        publicState.answerMode === "tile_reveal" && !usedLifeline && sub.closedTiles >= 2
          ? 1
          : 0;

      const pointsEarned = basePts + speedPts + streakPts + eaglePts;
      nextScores[pid] = (nextScores[pid] ?? 0) + pointsEarned;

      return {
        playerId: pid,
        optionId: sub.optionId,
        typedText: sub.typedText,
        isCorrect: true,
        isExactMatch: isExact,
        pointsEarned,
        basePts,
        speedPts,
        streakPts,
        eaglePts,
        usedHint: sub.usedHint,
        usedFifty: sub.usedFifty,
        responseMs: isOnline ? responseMs : null,
        newStreak,
        timedOut: false,
      };
    }
  );

  // Sort revealed submissions: correct first, highest points, fastest time
  revealedSubmissions.sort((a, b) => {
    if (a.isCorrect !== b.isCorrect) return a.isCorrect ? -1 : 1;
    if (b.pointsEarned !== a.pointsEarned) return b.pointsEarned - a.pointsEarned;
    return (a.responseMs ?? 999999) - (b.responseMs ?? 999999);
  });

  const reveal: QuizRevealSummary = {
    correctOptionId: serverSecrets.correctOptionId,
    answerEn: activeItem.answerEn,
    answerId: activeItem.answerId,
    subtitleEn: activeItem.subtitleEn,
    subtitleId: activeItem.subtitleId,
    factEn: activeItem.factEn,
    factId: activeItem.factId,
    fastestPlayerId,
    submissions: revealedSubmissions,
  };

  return {
    phase: "playing",
    publicState: {
      ...publicState,
      step: "reveal",
      canConfigure: false,
      scores: nextScores,
      streaks: nextStreaks,
      bestStreaks: nextBestStreaks,
      correctCounts: nextCorrectCounts,
      totalResponseMs: nextTotalResponseMs,
      turnEndsAt: null,
      reveal,
    },
    privateStates,
    serverSecrets,
    outcome: null,
  };
}

function buildFinalOutcome(
  publicState: QuizPublicState,
  players: readonly Player[]
): GameOutcome {
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const sorted = [...publicState.playerOrder].sort((a, b) => {
    const scoreDiff = (publicState.scores[b] ?? 0) - (publicState.scores[a] ?? 0);
    if (scoreDiff !== 0) return scoreDiff;
    const correctDiff =
      (publicState.correctCounts[b] ?? 0) - (publicState.correctCounts[a] ?? 0);
    if (correctDiff !== 0) return correctDiff;
    const streakDiff =
      (publicState.bestStreaks[b] ?? 0) - (publicState.bestStreaks[a] ?? 0);
    if (streakDiff !== 0) return streakDiff;
    const timeA = publicState.totalResponseMs[a] || Number.POSITIVE_INFINITY;
    const timeB = publicState.totalResponseMs[b] || Number.POSITIVE_INFINITY;
    return timeA - timeB;
  });

  const topId = sorted[0];
  const topScore = publicState.scores[topId] ?? 0;
  const winnerIds = sorted.filter(
    (pid) =>
      (publicState.scores[pid] ?? 0) === topScore &&
      (publicState.correctCounts[pid] ?? 0) === (publicState.correctCounts[topId] ?? 0)
  );

  const winnerNames = winnerIds
    .map((id) => playerMap.get(id)?.nickname ?? "Player")
    .join(" & ");

  const bestStreakEntry = [...publicState.playerOrder].sort(
    (a, b) => (publicState.bestStreaks[b] ?? 0) - (publicState.bestStreaks[a] ?? 0)
  )[0];
  const bestStreakVal = bestStreakEntry ? publicState.bestStreaks[bestStreakEntry] ?? 0 : 0;

  const sharpestEntry = [...publicState.playerOrder].sort(
    (a, b) => (publicState.correctCounts[b] ?? 0) - (publicState.correctCounts[a] ?? 0)
  )[0];
  const sharpestVal = sharpestEntry ? publicState.correctCounts[sharpestEntry] ?? 0 : 0;

  const highlights: Array<{ label: string; value: string }> = [
    {
      label: "Rounds Played",
      value: `${publicState.round}`,
    },
    {
      label: "Most Correct",
      value: `${playerMap.get(sharpestEntry)?.nickname ?? "—"} (${sharpestVal}/${publicState.round})`,
    },
  ];

  if (bestStreakVal >= 2 && bestStreakEntry) {
    highlights.push({
      label: "Hottest Streak",
      value: `${playerMap.get(bestStreakEntry)?.nickname ?? "—"} (${bestStreakVal}×)`,
    });
  }

  const scoreDeltas: Record<string, number> = {};
  for (const pid of publicState.playerOrder) {
    scoreDeltas[pid] = publicState.scores[pid] ?? 0;
  }

  return {
    headline:
      winnerIds.length > 1
        ? `Tie Victory: ${winnerNames}!`
        : `${winnerNames} Wins!`,
    subheadline: `Finished with ${topScore} pts (${publicState.correctCounts[topId] ?? 0}/${publicState.round} correct).`,
    winnerIds,
    scoreDeltas,
    highlights,
  };
}

/**
 * Factory creating an authoritative, dual-mode, anti-cheat multiplayer visual/trivia quiz engine.
 * Works identically in LocalDeviceAdapter (offline Pass & Play + bots) and OnlineSupabaseAdapter
 * (server-verified Next.js API routes with strict RLS privateStates + serverSecrets).
 */
export function createVisualQuizEngine(
  config: QuizEngineConfig
): GameEngine<QuizPublicState, QuizPrivateState, QuizServerSecrets> {
  const itemByToken = new Map<string, QuizItem>(
    config.items.map((item) => [item.token, item])
  );
  const supportsTileReveal = config.supportsTileReveal ?? true;
  const supportsTypeMode = config.supportsTypeMode ?? true;
  const defaultBlitzSeconds = config.defaultBlitzSeconds ?? 20;
  const defaultDeckId = config.defaultDeckId ?? "all";
  const defaultAnswerMode: QuizAnswerMode = config.defaultAnswerMode ?? "choice";

  function buildFreshMatch(
    ctx: GameEngineContext,
    deckId: string,
    answerMode: QuizAnswerMode,
    timerSeconds: number
  ): QuizBundle {
    const playerOrder = ctx.players.map((p) => p.id);
    const pool = filterItemsForDeck(config.items, deckId);
    const deckTokens = shuffleArray(pool.map((i) => i.token));
    const firstItem = itemByToken.get(deckTokens[0]) ?? config.items[0];

    const winCondition = ctx.settings.winCondition;
    const maxRounds =
      winCondition === "fixed_rounds"
        ? Math.max(1, Math.min(20, ctx.settings.roundCount))
        : 20;
    const targetScore =
      winCondition === "target_score"
        ? Math.max(2, Math.min(50, ctx.settings.targetScore))
        : 999;

    const safeMode: QuizAnswerMode =
      answerMode === "tile_reveal" && !supportsTileReveal
        ? "choice"
        : answerMode === "type" && !supportsTypeMode
          ? "choice"
          : answerMode;

    const { question, correctOptionId } = buildQuestionAndAnswer(
      firstItem,
      config.items,
      1,
      safeMode,
      deckId,
      config
    );

    const scores: Record<string, number> = {};
    const streaks: Record<string, number> = {};
    const bestStreaks: Record<string, number> = {};
    const correctCounts: Record<string, number> = {};
    const totalResponseMs: Record<string, number> = {};
    const privateStates: Record<string, QuizPrivateState> = {};

    for (const pid of playerOrder) {
      scores[pid] = 0;
      streaks[pid] = 0;
      bestStreaks[pid] = 0;
      correctCounts[pid] = 0;
      totalResponseMs[pid] = 0;
      privateStates[pid] = emptyPrivateState(question.roundKey);
    }

    const turnEndsAt =
      timerSeconds > 0 && ctx.mode === "online"
        ? ctx.now + timerSeconds * 1000
        : timerSeconds > 0 &&
            ctx.mode === "local" &&
            ctx.players.filter((p) => !p.isBot).length === 1
          ? ctx.now + timerSeconds * 1000
          : null;

    return {
      phase: "playing",
      publicState: {
        gameId: config.id,
        round: 1,
        maxRounds,
        targetScore,
        winCondition,
        step: "question",
        deckId,
        answerMode: safeMode,
        timerSeconds,
        supportsTileReveal,
        supportsTypeMode,
        playerOrder,
        scores,
        streaks,
        bestStreaks,
        correctCounts,
        totalResponseMs,
        submittedPlayerIds: [],
        lifelinesLeft: buildLifelines(playerOrder, maxRounds, winCondition),
        question,
        roundStartedAt: ctx.now,
        turnEndsAt,
        canConfigure: true,
        reveal: null,
      },
      privateStates,
      serverSecrets: {
        deckTokens,
        cursor: 1,
        activeToken: firstItem.token,
        correctOptionId,
        submissions: {},
        botSkills: pickBotSkills(ctx.players),
      },
      outcome: null,
    };
  }

  return {
    id: config.id,

    init(ctx) {
      const timerSeconds = resolveInitialTimer(ctx, defaultBlitzSeconds);
      return buildFreshMatch(ctx, defaultDeckId, defaultAnswerMode, timerSeconds);
    },

    reduce(current, action: GameAction, actorId, ctx): QuizBundle {
      if (current.phase === "gameover") return current;
      const { publicState, privateStates, serverSecrets } = current;
      const actor = ctx.players.find((p) => p.id === actorId);

      switch (action.type) {
        case "CONFIGURE_QUIZ": {
          if (!publicState.canConfigure || publicState.step !== "question") return current;
          if (ctx.mode === "online" && !actor?.isHost) return current;

          const reqDeck =
            typeof action.payload?.deckId === "string" &&
            config.decks.some((d) => d.id === action.payload?.deckId)
              ? action.payload.deckId
              : publicState.deckId;

          const reqModeRaw = action.payload?.answerMode;
          const reqMode: QuizAnswerMode =
            reqModeRaw === "choice" ||
            reqModeRaw === "tile_reveal" ||
            reqModeRaw === "type"
              ? reqModeRaw
              : publicState.answerMode;

          const reqTimerRaw = action.payload?.timerSeconds;
          const reqTimer =
            typeof reqTimerRaw === "number" &&
            Number.isFinite(reqTimerRaw) &&
            reqTimerRaw >= 0 &&
            reqTimerRaw <= 120
              ? Math.floor(reqTimerRaw)
              : publicState.timerSeconds;

          return buildFreshMatch(ctx, reqDeck, reqMode, reqTimer);
        }

        case "USE_HINT": {
          if (publicState.step !== "question") return current;
          const targetId =
            ctx.mode === "local" && typeof action.payload?.playerId === "string"
              ? action.payload.playerId
              : actorId;
          if (!publicState.playerOrder.includes(targetId)) return current;
          if (serverSecrets.submissions[targetId]) return current;

          const prevPriv =
            privateStates[targetId] ?? emptyPrivateState(publicState.question.roundKey);
          if (prevPriv.hintTextEn !== null) return current;

          const life = publicState.lifelinesLeft[targetId];
          if (!life || life.hint <= 0) return current;

          const item = itemByToken.get(serverSecrets.activeToken);
          if (!item) return current;

          return {
            ...current,
            publicState: {
              ...publicState,
              lifelinesLeft: {
                ...publicState.lifelinesLeft,
                [targetId]: { ...life, hint: life.hint - 1 },
              },
            },
            privateStates: {
              ...privateStates,
              [targetId]: {
                ...prevPriv,
                roundKey: publicState.question.roundKey,
                hintTextEn: item.hintEn,
                hintTextId: item.hintId,
              },
            },
          };
        }

        case "USE_FIFTY_FIFTY": {
          if (publicState.step !== "question" || publicState.answerMode === "type") {
            return current;
          }
          const targetId =
            ctx.mode === "local" && typeof action.payload?.playerId === "string"
              ? action.payload.playerId
              : actorId;
          if (!publicState.playerOrder.includes(targetId)) return current;
          if (serverSecrets.submissions[targetId]) return current;

          const prevPriv =
            privateStates[targetId] ?? emptyPrivateState(publicState.question.roundKey);
          if (prevPriv.eliminatedOptionIds.length > 0) return current;

          const life = publicState.lifelinesLeft[targetId];
          if (!life || life.fifty <= 0) return current;

          const wrongIds = shuffleArray(
            publicState.question.options
              .map((o) => o.id)
              .filter((id) => id !== serverSecrets.correctOptionId)
          ).slice(0, 2);

          if (wrongIds.length === 0) return current;

          return {
            ...current,
            publicState: {
              ...publicState,
              lifelinesLeft: {
                ...publicState.lifelinesLeft,
                [targetId]: { ...life, fifty: life.fifty - 1 },
              },
            },
            privateStates: {
              ...privateStates,
              [targetId]: {
                ...prevPriv,
                roundKey: publicState.question.roundKey,
                eliminatedOptionIds: wrongIds,
              },
            },
          };
        }

        case "SUBMIT_ANSWER": {
          if (publicState.step !== "question") return current;
          const submitterId =
            ctx.mode === "local" && typeof action.payload?.playerId === "string"
              ? action.payload.playerId
              : actorId;
          if (!publicState.playerOrder.includes(submitterId)) return current;
          if (serverSecrets.submissions[submitterId]) return current;

          const submitter = ctx.players.find((p) => p.id === submitterId);
          const prevPriv =
            privateStates[submitterId] ?? emptyPrivateState(publicState.question.roundKey);
          const usedHint = prevPriv.hintTextEn !== null;
          const usedFifty = prevPriv.eliminatedOptionIds.length > 0;

          let optionId: string | null = null;
          let typedText: string | null = null;

          // Authoritative server-side bot choice (never leaks correctOptionId to client!)
          if (submitter?.isBot && action.payload?.autoBot === true) {
            const item = itemByToken.get(serverSecrets.activeToken);
            const baseSkill = serverSecrets.botSkills[submitterId] ?? 0.68;
            const diffPenalty = item ? (item.difficulty - 1) * 0.1 : 0;
            const accuracy = Math.max(0.28, Math.min(0.88, baseSkill - diffPenalty));
            const getsRight = Math.random() < accuracy;

            if (publicState.answerMode === "type") {
              if (getsRight && item) {
                typedText = item.answerEn;
              } else {
                const wrongPool = config.items.filter(
                  (i) => i.token !== serverSecrets.activeToken
                );
                const pick = wrongPool[Math.floor(Math.random() * wrongPool.length)];
                typedText = pick?.answerEn ?? "Pass";
              }
            } else {
              const allOptIds = publicState.question.options.map((o) => o.id);
              const wrongIds = allOptIds.filter(
                (id) => id !== serverSecrets.correctOptionId
              );
              if (getsRight && serverSecrets.correctOptionId) {
                optionId = serverSecrets.correctOptionId;
              } else if (wrongIds.length > 0) {
                optionId = wrongIds[Math.floor(Math.random() * wrongIds.length)];
              } else {
                optionId = allOptIds[0] ?? null;
              }
            }
          } else if (publicState.answerMode === "type") {
            const raw =
              typeof action.payload?.typedText === "string"
                ? action.payload.typedText.trim().slice(0, 64)
                : "";
            if (!raw) return current;
            typedText = raw;
          } else {
            const rawOpt =
              typeof action.payload?.optionId === "string"
                ? action.payload.optionId
                : "";
            const isValid = publicState.question.options.some((o) => o.id === rawOpt);
            if (!isValid) return current;
            if (prevPriv.eliminatedOptionIds.includes(rawOpt)) return current;
            optionId = rawOpt;
          }

          const closedTiles = computeClosedTiles(
            publicState.answerMode,
            publicState.timerSeconds,
            publicState.roundStartedAt,
            ctx.now
          );

          const nextSubmissions: Record<string, QuizStoredSubmission> = {
            ...serverSecrets.submissions,
            [submitterId]: {
              optionId,
              typedText,
              submittedAt: ctx.now,
              usedHint,
              usedFifty,
              closedTiles,
            },
          };

          const submittedPlayerIds = publicState.playerOrder.filter((pid) =>
            Boolean(nextSubmissions[pid])
          );

          const anyHumanSubmitted = submittedPlayerIds.some((pid) => {
            const p = ctx.players.find((pl) => pl.id === pid);
            return Boolean(p && !p.isBot);
          });

          const updatedBundle: QuizBundle = {
            ...current,
            publicState: {
              ...publicState,
              submittedPlayerIds,
              canConfigure: publicState.round === 1 && !anyHumanSubmitted,
            },
            privateStates: {
              ...privateStates,
              [submitterId]: {
                ...prevPriv,
                roundKey: publicState.question.roundKey,
                submitted: true,
                selectedOptionId: optionId,
                typedText,
              },
            },
            serverSecrets: {
              ...serverSecrets,
              submissions: nextSubmissions,
            },
          };

          if (submittedPlayerIds.length >= publicState.playerOrder.length) {
            return resolveRoundOutcome(updatedBundle, itemByToken, ctx);
          }

          return updatedBundle;
        }

        case "TIMER_EXPIRED": {
          if (publicState.step !== "question") return current;
          if (!publicState.turnEndsAt) return current;
          // 600ms grace for minor client/server clock drift
          if (ctx.now < publicState.turnEndsAt - 600) return current;
          return resolveRoundOutcome(current, itemByToken, ctx);
        }

        case "FORCE_REVEAL": {
          if (publicState.step !== "question") return current;
          if (ctx.mode === "online" && !actor?.isHost) return current;
          return resolveRoundOutcome(current, itemByToken, ctx);
        }

        case "NEXT_ROUND": {
          if (publicState.step !== "reveal") return current;
          if (ctx.mode === "online" && !actor?.isHost) return current;

          const maxScore = Math.max(0, ...Object.values(publicState.scores));
          const reachedTarget =
            publicState.winCondition === "target_score" &&
            maxScore >= publicState.targetScore;
          const reachedEnd = publicState.round >= publicState.maxRounds;

          if (reachedTarget || reachedEnd) {
            const outcome = buildFinalOutcome(publicState, ctx.players);
            return {
              ...current,
              phase: "gameover",
              publicState: {
                ...publicState,
                turnEndsAt: null,
              },
              outcome,
            };
          }

          let deckTokens = serverSecrets.deckTokens;
          let cursor = serverSecrets.cursor;
          if (cursor >= deckTokens.length) {
            const pool = filterItemsForDeck(config.items, publicState.deckId);
            deckTokens = shuffleArray(pool.map((i) => i.token));
            if (deckTokens.length > 1 && deckTokens[0] === serverSecrets.activeToken) {
              const first = deckTokens.shift()!;
              deckTokens.push(first);
            }
            cursor = 0;
          }

          const nextToken = deckTokens[cursor];
          const nextItem = itemByToken.get(nextToken) ?? config.items[0];
          const nextRound = publicState.round + 1;

          const { question, correctOptionId } = buildQuestionAndAnswer(
            nextItem,
            config.items,
            nextRound,
            publicState.answerMode,
            publicState.deckId,
            config
          );

          const freshPrivate: Record<string, QuizPrivateState> = {};
          for (const pid of publicState.playerOrder) {
            freshPrivate[pid] = emptyPrivateState(question.roundKey);
          }

          const turnEndsAt =
            publicState.timerSeconds > 0 && ctx.mode === "online"
              ? ctx.now + publicState.timerSeconds * 1000
              : publicState.timerSeconds > 0 &&
                  ctx.mode === "local" &&
                  ctx.players.filter((p) => !p.isBot).length === 1
                ? ctx.now + publicState.timerSeconds * 1000
                : null;

          return {
            phase: "playing",
            publicState: {
              ...publicState,
              round: nextRound,
              step: "question",
              submittedPlayerIds: [],
              question,
              roundStartedAt: ctx.now,
              turnEndsAt,
              canConfigure: false,
              reveal: null,
            },
            privateStates: freshPrivate,
            serverSecrets: {
              ...serverSecrets,
              deckTokens,
              cursor: cursor + 1,
              activeToken: nextItem.token,
              correctOptionId,
              submissions: {},
            },
            outcome: null,
          };
        }

        default:
          return current;
      }
    },

    getBotAction(current, botId) {
      if (current.phase !== "playing") return null;
      const pub = current.publicState;
      if (pub.step !== "question") return null;
      if (pub.submittedPlayerIds.includes(botId)) return null;
      return {
        type: "SUBMIT_ANSWER",
        payload: { autoBot: true, playerId: botId },
      };
    },
  };
}
