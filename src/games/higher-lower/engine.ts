import { shuffleArray } from "@/lib/engines/roles";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
  Player,
  WinConditionMode,
} from "@/types/game";
import {
  STAT_CATEGORIES,
  STAT_DECKS,
  STAT_ENTRIES,
  type StatCategoryId,
  type StatEntry,
} from "./stats-data";

export type HigherLowerChoice = "higher" | "lower";

export interface HLAnchorCard {
  token: string;
  category: StatCategoryId;
  nameEn: string;
  nameId: string;
  subEn: string;
  subId: string;
  value: number;
}

/** Notice: challenger intentionally omits `value` during `question` phase (anti-cheat!) */
export interface HLChallengerCard {
  token: string;
  category: StatCategoryId;
  nameEn: string;
  nameId: string;
  subEn: string;
  subId: string;
}

export interface HLRevealedSubmission {
  playerId: string;
  choice: HigherLowerChoice | null;
  isCorrect: boolean;
  pointsEarned: number;
  speedPts: number;
  streakPts: number;
  newStreak: number;
  responseMs: number | null;
  timedOut: boolean;
}

export interface HLRevealSummary {
  challengerValue: number;
  correctChoice: HigherLowerChoice;
  noteEn: string;
  noteId: string;
  fastestPlayerId: string | null;
  submissions: HLRevealedSubmission[];
}

export interface HLPublicState {
  round: number;
  maxRounds: number;
  targetScore: number;
  winCondition: WinConditionMode;
  step: "question" | "reveal";
  deckId: string;
  timerSeconds: number;
  roundKey: string;
  category: StatCategoryId;
  anchor: HLAnchorCard;
  challenger: HLChallengerCard;
  playerOrder: string[];
  scores: Record<string, number>;
  streaks: Record<string, number>;
  bestStreaks: Record<string, number>;
  correctCounts: Record<string, number>;
  totalResponseMs: Record<string, number>;
  submittedPlayerIds: string[];
  roundStartedAt: number;
  turnEndsAt: number | null;
  canConfigure: boolean;
  /** Strictly null while `step === "question"` */
  reveal: HLRevealSummary | null;
}

export interface HLPrivateState {
  roundKey: string;
  submitted: boolean;
  choice: HigherLowerChoice | null;
}

export interface HLServerSecrets {
  usedTokens: string[];
  challengerToken: string;
  challengerValue: number;
  correctChoice: HigherLowerChoice;
  submissions: Record<string, { choice: HigherLowerChoice; submittedAt: number }>;
  botSkills: Record<string, number>;
}

type HLBundle = EngineStateBundle<HLPublicState, HLPrivateState, HLServerSecrets>;

const ENTRY_BY_TOKEN = new Map<string, StatEntry>(
  STAT_ENTRIES.map((e) => [e.token, e])
);
const ALL_CATEGORIES = Object.keys(STAT_CATEGORIES) as StatCategoryId[];

function toAnchor(entry: StatEntry): HLAnchorCard {
  return {
    token: entry.token,
    category: entry.category,
    nameEn: entry.nameEn,
    nameId: entry.nameId,
    subEn: entry.subEn,
    subId: entry.subId,
    value: entry.value,
  };
}

function toChallenger(entry: StatEntry): HLChallengerCard {
  return {
    token: entry.token,
    category: entry.category,
    nameEn: entry.nameEn,
    nameId: entry.nameId,
    subEn: entry.subEn,
    subId: entry.subId,
  };
}

function resolveTimer(ctx: GameEngineContext): number {
  const s = ctx.settings.roundTimerSeconds;
  if (s === 0) return 0;
  if (s === 60) return 15;
  return Math.max(8, Math.min(120, s));
}

function pickPair(
  deckId: string,
  usedTokens: string[],
  carryoverAnchor?: StatEntry | null
): { anchor: StatEntry; challenger: StatEntry; nextUsed: string[] } {
  const used = new Set(usedTokens);

  // When playing a dedicated deck, smoothly carry the previous challenger to the left slot!
  if (carryoverAnchor && deckId !== "all" && carryoverAnchor.category === deckId) {
    let candidates = STAT_ENTRIES.filter(
      (e) =>
        e.category === carryoverAnchor.category &&
        e.token !== carryoverAnchor.token &&
        e.value !== carryoverAnchor.value &&
        !used.has(e.token)
    );
    if (candidates.length === 0) {
      used.clear();
      used.add(carryoverAnchor.token);
      candidates = STAT_ENTRIES.filter(
        (e) =>
          e.category === carryoverAnchor.category &&
          e.token !== carryoverAnchor.token &&
          e.value !== carryoverAnchor.value
      );
    }
    const challenger = shuffleArray(candidates)[0];
    used.add(challenger.token);
    return { anchor: carryoverAnchor, challenger, nextUsed: Array.from(used) };
  }

  const targetCat: StatCategoryId =
    deckId !== "all" && deckId in STAT_CATEGORIES
      ? (deckId as StatCategoryId)
      : shuffleArray(ALL_CATEGORIES)[0];

  let pool = STAT_ENTRIES.filter((e) => e.category === targetCat && !used.has(e.token));
  if (pool.length < 2) {
    // Recycle this category's tokens
    for (const e of STAT_ENTRIES) {
      if (e.category === targetCat) used.delete(e.token);
    }
    pool = STAT_ENTRIES.filter((e) => e.category === targetCat);
  }

  const shuffled = shuffleArray(pool);
  const anchor = shuffled[0];
  // Prefer an exciting close-ish pair 65% of the time so rounds feel tense!
  const rest = shuffled
    .slice(1)
    .filter((e) => e.value !== anchor.value);
  const sortedByCloseness = [...rest].sort(
    (a, b) => Math.abs(a.value - anchor.value) - Math.abs(b.value - anchor.value)
  );
  const pickPool =
    sortedByCloseness.length >= 3 && Math.random() < 0.65
      ? sortedByCloseness.slice(0, Math.min(5, sortedByCloseness.length))
      : rest;
  const challenger = pickPool[Math.floor(Math.random() * pickPool.length)] ?? rest[0];

  used.add(anchor.token);
  used.add(challenger.token);
  return { anchor, challenger, nextUsed: Array.from(used) };
}

function emptyPrivate(roundKey: string): HLPrivateState {
  return { roundKey, submitted: false, choice: null };
}

function resolveDeadline(timerSeconds: number, ctx: GameEngineContext): number | null {
  if (timerSeconds <= 0) return null;
  if (ctx.mode === "online") return ctx.now + timerSeconds * 1000;
  if (ctx.players.filter((p) => !p.isBot).length === 1) {
    return ctx.now + timerSeconds * 1000;
  }
  return null;
}

function buildFreshMatch(
  ctx: GameEngineContext,
  deckId: string,
  timerSeconds: number
): HLBundle {
  const playerOrder = ctx.players.map((p) => p.id);
  const winCondition = ctx.settings.winCondition;
  const maxRounds =
    winCondition === "fixed_rounds"
      ? Math.max(1, Math.min(20, ctx.settings.roundCount))
      : 20;
  const targetScore =
    winCondition === "target_score"
      ? Math.max(2, Math.min(50, ctx.settings.targetScore))
      : 999;

  const { anchor, challenger, nextUsed } = pickPair(deckId, []);
  const roundKey = `hl_r1_${anchor.token}_${challenger.token}_${Math.floor(Math.random() * 9999)}`;
  const correctChoice: HigherLowerChoice =
    challenger.value > anchor.value ? "higher" : "lower";

  const scores: Record<string, number> = {};
  const streaks: Record<string, number> = {};
  const bestStreaks: Record<string, number> = {};
  const correctCounts: Record<string, number> = {};
  const totalResponseMs: Record<string, number> = {};
  const privateStates: Record<string, HLPrivateState> = {};
  const botSkills: Record<string, number> = {};
  const tiers = [0.64, 0.72, 0.58, 0.76, 0.68];
  let bIdx = 0;

  for (const p of ctx.players) {
    scores[p.id] = 0;
    streaks[p.id] = 0;
    bestStreaks[p.id] = 0;
    correctCounts[p.id] = 0;
    totalResponseMs[p.id] = 0;
    privateStates[p.id] = emptyPrivate(roundKey);
    if (p.isBot) {
      botSkills[p.id] = tiers[bIdx % tiers.length];
      bIdx++;
    }
  }

  return {
    phase: "playing",
    publicState: {
      round: 1,
      maxRounds,
      targetScore,
      winCondition,
      step: "question",
      deckId,
      timerSeconds,
      roundKey,
      category: anchor.category,
      anchor: toAnchor(anchor),
      challenger: toChallenger(challenger),
      playerOrder,
      scores,
      streaks,
      bestStreaks,
      correctCounts,
      totalResponseMs,
      submittedPlayerIds: [],
      roundStartedAt: ctx.now,
      turnEndsAt: resolveDeadline(timerSeconds, ctx),
      canConfigure: true,
      reveal: null,
    },
    privateStates,
    serverSecrets: {
      usedTokens: nextUsed,
      challengerToken: challenger.token,
      challengerValue: challenger.value,
      correctChoice,
      submissions: {},
      botSkills,
    },
    outcome: null,
  };
}

function resolveRound(current: HLBundle, ctx: GameEngineContext): HLBundle {
  const { publicState, privateStates, serverSecrets } = current;
  const entry = ENTRY_BY_TOKEN.get(serverSecrets.challengerToken);
  const isOnline = ctx.mode === "online";
  const windowMs =
    publicState.timerSeconds > 0 ? publicState.timerSeconds * 1000 : 15000;

  const nextScores = { ...publicState.scores };
  const nextStreaks = { ...publicState.streaks };
  const nextBestStreaks = { ...publicState.bestStreaks };
  const nextCorrect = { ...publicState.correctCounts };
  const nextTime = { ...publicState.totalResponseMs };

  let fastestPlayerId: string | null = null;
  let fastestMs = Number.POSITIVE_INFINITY;

  for (const pid of publicState.playerOrder) {
    const sub = serverSecrets.submissions[pid];
    if (sub && sub.choice === serverSecrets.correctChoice && isOnline) {
      const ms = Math.max(120, Math.round(sub.submittedAt - publicState.roundStartedAt));
      if (ms < fastestMs) {
        fastestMs = ms;
        fastestPlayerId = pid;
      }
    }
  }

  const submissions: HLRevealedSubmission[] = publicState.playerOrder.map((pid) => {
    const sub = serverSecrets.submissions[pid];
    if (!sub) {
      nextStreaks[pid] = 0;
      return {
        playerId: pid,
        choice: null,
        isCorrect: false,
        pointsEarned: 0,
        speedPts: 0,
        streakPts: 0,
        newStreak: 0,
        responseMs: null,
        timedOut: true,
      };
    }

    const ms = Math.max(120, Math.round(sub.submittedAt - publicState.roundStartedAt));
    const isCorrect = sub.choice === serverSecrets.correctChoice;

    if (!isCorrect) {
      nextStreaks[pid] = 0;
      return {
        playerId: pid,
        choice: sub.choice,
        isCorrect: false,
        pointsEarned: 0,
        speedPts: 0,
        streakPts: 0,
        newStreak: 0,
        responseMs: isOnline ? ms : null,
        timedOut: false,
      };
    }

    const newStreak = (nextStreaks[pid] ?? 0) + 1;
    nextStreaks[pid] = newStreak;
    nextBestStreaks[pid] = Math.max(nextBestStreaks[pid] ?? 0, newStreak);
    nextCorrect[pid] = (nextCorrect[pid] ?? 0) + 1;
    if (isOnline) nextTime[pid] = (nextTime[pid] ?? 0) + ms;

    const basePts = 2;
    const speedPts =
      isOnline && (pid === fastestPlayerId || ms <= windowMs * 0.4) ? 1 : 0;
    const streakPts = newStreak >= 3 ? 1 : 0;
    const pointsEarned = basePts + speedPts + streakPts;
    nextScores[pid] = (nextScores[pid] ?? 0) + pointsEarned;

    return {
      playerId: pid,
      choice: sub.choice,
      isCorrect: true,
      pointsEarned,
      speedPts,
      streakPts,
      newStreak,
      responseMs: isOnline ? ms : null,
      timedOut: false,
    };
  });

  submissions.sort((a, b) => {
    if (a.isCorrect !== b.isCorrect) return a.isCorrect ? -1 : 1;
    if (b.pointsEarned !== a.pointsEarned) return b.pointsEarned - a.pointsEarned;
    return (a.responseMs ?? 999999) - (b.responseMs ?? 999999);
  });

  return {
    phase: "playing",
    publicState: {
      ...publicState,
      step: "reveal",
      canConfigure: false,
      scores: nextScores,
      streaks: nextStreaks,
      bestStreaks: nextBestStreaks,
      correctCounts: nextCorrect,
      totalResponseMs: nextTime,
      turnEndsAt: null,
      reveal: {
        challengerValue: serverSecrets.challengerValue,
        correctChoice: serverSecrets.correctChoice,
        noteEn: entry?.noteEn ?? "",
        noteId: entry?.noteId ?? "",
        fastestPlayerId,
        submissions,
      },
    },
    privateStates,
    serverSecrets,
    outcome: null,
  };
}

function buildOutcome(pub: HLPublicState, players: readonly Player[]): GameOutcome {
  const map = new Map(players.map((p) => [p.id, p]));
  const sorted = [...pub.playerOrder].sort((a, b) => {
    const sd = (pub.scores[b] ?? 0) - (pub.scores[a] ?? 0);
    if (sd !== 0) return sd;
    const cd = (pub.correctCounts[b] ?? 0) - (pub.correctCounts[a] ?? 0);
    if (cd !== 0) return cd;
    return (pub.bestStreaks[b] ?? 0) - (pub.bestStreaks[a] ?? 0);
  });

  const topId = sorted[0];
  const topScore = pub.scores[topId] ?? 0;
  const winnerIds = sorted.filter(
    (pid) =>
      (pub.scores[pid] ?? 0) === topScore &&
      (pub.correctCounts[pid] ?? 0) === (pub.correctCounts[topId] ?? 0)
  );
  const names = winnerIds.map((id) => map.get(id)?.nickname ?? "Player").join(" & ");

  const streakLeader = [...pub.playerOrder].sort(
    (a, b) => (pub.bestStreaks[b] ?? 0) - (pub.bestStreaks[a] ?? 0)
  )[0];

  const scoreDeltas: Record<string, number> = {};
  for (const pid of pub.playerOrder) scoreDeltas[pid] = pub.scores[pid] ?? 0;

  return {
    headline: winnerIds.length > 1 ? `Tie Victory: ${names}!` : `${names} Wins!`,
    subheadline: `Finished with ${topScore} pts (${pub.correctCounts[topId] ?? 0}/${pub.round} right).`,
    winnerIds,
    scoreDeltas,
    highlights: [
      { label: "Duels Played", value: `${pub.round}` },
      {
        label: "Best Streak",
        value: `${map.get(streakLeader)?.nickname ?? "—"} (${pub.bestStreaks[streakLeader] ?? 0}×)`,
      },
    ],
  };
}

export const higherLowerEngine: GameEngine<
  HLPublicState,
  HLPrivateState,
  HLServerSecrets
> = {
  id: "higher-lower",

  init(ctx) {
    return buildFreshMatch(ctx, "all", resolveTimer(ctx));
  },

  reduce(current, action: GameAction, actorId, ctx): HLBundle {
    if (current.phase === "gameover") return current;
    const { publicState, privateStates, serverSecrets } = current;
    const actor = ctx.players.find((p) => p.id === actorId);

    switch (action.type) {
      case "CONFIGURE_QUIZ": {
        if (!publicState.canConfigure || publicState.step !== "question") return current;
        if (ctx.mode === "online" && !actor?.isHost) return current;

        const deckId =
          typeof action.payload?.deckId === "string" &&
          STAT_DECKS.some((d) => d.id === action.payload?.deckId)
            ? action.payload.deckId
            : publicState.deckId;
        const tRaw = action.payload?.timerSeconds;
        const timerSeconds =
          typeof tRaw === "number" && Number.isFinite(tRaw) && tRaw >= 0 && tRaw <= 120
            ? Math.floor(tRaw)
            : publicState.timerSeconds;

        return buildFreshMatch(ctx, deckId, timerSeconds);
      }

      case "SUBMIT_GUESS": {
        if (publicState.step !== "question") return current;
        const submitterId =
          ctx.mode === "local" && typeof action.payload?.playerId === "string"
            ? action.payload.playerId
            : actorId;
        if (!publicState.playerOrder.includes(submitterId)) return current;
        if (serverSecrets.submissions[submitterId]) return current;

        const submitter = ctx.players.find((p) => p.id === submitterId);
        let choice: HigherLowerChoice;

        if (submitter?.isBot && action.payload?.autoBot === true) {
          const skill = serverSecrets.botSkills[submitterId] ?? 0.65;
          const correct = Math.random() < skill;
          choice = correct
            ? serverSecrets.correctChoice
            : serverSecrets.correctChoice === "higher"
              ? "lower"
              : "higher";
        } else if (
          action.payload?.choice === "higher" ||
          action.payload?.choice === "lower"
        ) {
          choice = action.payload.choice;
        } else {
          return current;
        }

        const nextSubs = {
          ...serverSecrets.submissions,
          [submitterId]: { choice, submittedAt: ctx.now },
        };
        const submittedIds = publicState.playerOrder.filter((pid) =>
          Boolean(nextSubs[pid])
        );
        const anyHuman = submittedIds.some((pid) => {
          const pl = ctx.players.find((p) => p.id === pid);
          return Boolean(pl && !pl.isBot);
        });

        const nextBundle: HLBundle = {
          ...current,
          publicState: {
            ...publicState,
            submittedPlayerIds: submittedIds,
            canConfigure: publicState.round === 1 && !anyHuman,
          },
          privateStates: {
            ...privateStates,
            [submitterId]: {
              roundKey: publicState.roundKey,
              submitted: true,
              choice,
            },
          },
          serverSecrets: {
            ...serverSecrets,
            submissions: nextSubs,
          },
        };

        if (submittedIds.length >= publicState.playerOrder.length) {
          return resolveRound(nextBundle, ctx);
        }
        return nextBundle;
      }

      case "TIMER_EXPIRED": {
        if (publicState.step !== "question" || !publicState.turnEndsAt) return current;
        if (ctx.now < publicState.turnEndsAt - 600) return current;
        return resolveRound(current, ctx);
      }

      case "FORCE_REVEAL": {
        if (publicState.step !== "question") return current;
        if (ctx.mode === "online" && !actor?.isHost) return current;
        return resolveRound(current, ctx);
      }

      case "NEXT_ROUND": {
        if (publicState.step !== "reveal") return current;
        if (ctx.mode === "online" && !actor?.isHost) return current;

        const topScore = Math.max(0, ...Object.values(publicState.scores));
        if (
          publicState.round >= publicState.maxRounds ||
          (publicState.winCondition === "target_score" &&
            topScore >= publicState.targetScore)
        ) {
          return {
            ...current,
            phase: "gameover",
            publicState: { ...publicState, turnEndsAt: null },
            outcome: buildOutcome(publicState, ctx.players),
          };
        }

        const prevChallenger = ENTRY_BY_TOKEN.get(serverSecrets.challengerToken) ?? null;
        const { anchor, challenger, nextUsed } = pickPair(
          publicState.deckId,
          serverSecrets.usedTokens,
          prevChallenger
        );
        const nextRound = publicState.round + 1;
        const roundKey = `hl_r${nextRound}_${anchor.token}_${challenger.token}_${Math.floor(Math.random() * 9999)}`;
        const correctChoice: HigherLowerChoice =
          challenger.value > anchor.value ? "higher" : "lower";

        const freshPrivate: Record<string, HLPrivateState> = {};
        for (const pid of publicState.playerOrder) {
          freshPrivate[pid] = emptyPrivate(roundKey);
        }

        return {
          phase: "playing",
          publicState: {
            ...publicState,
            round: nextRound,
            step: "question",
            roundKey,
            category: anchor.category,
            anchor: toAnchor(anchor),
            challenger: toChallenger(challenger),
            submittedPlayerIds: [],
            roundStartedAt: ctx.now,
            turnEndsAt: resolveDeadline(publicState.timerSeconds, ctx),
            canConfigure: false,
            reveal: null,
          },
          privateStates: freshPrivate,
          serverSecrets: {
            ...serverSecrets,
            usedTokens: nextUsed,
            challengerToken: challenger.token,
            challengerValue: challenger.value,
            correctChoice,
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
    if (current.publicState.step !== "question") return null;
    if (current.publicState.submittedPlayerIds.includes(botId)) return null;
    return {
      type: "SUBMIT_GUESS",
      payload: { autoBot: true, playerId: botId },
    };
  },
};
