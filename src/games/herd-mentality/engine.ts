import { shuffleArray } from "@/lib/engines/roles";
import { normalizeWord } from "@/lib/utils";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";
import { HERD_PROMPTS, type HerdPrompt } from "./prompts";

export interface HerdCluster {
  id: string;
  label: string;
  playerIds: string[];
  rawAnswers: string[];
}

export interface HerdPublicState {
  round: number;
  maxRounds: number;
  targetScore: number;
  playerOrder: string[];
  scores: Record<string, number>;
  pinkCowHolderId: string | null;
  prompt: HerdPrompt;
  /** Tracks ONLY who answered during 'answer' phase (never leaks answer text!) */
  submittedPlayerIds: string[];
  /** Populated ONLY during 'review_clusters' / 'round_result' */
  clusters: HerdCluster[];
  majorityClusterId: string | null;
  loneOutlierId: string | null;
  notice: string;
  turnEndsAt: number | null;
}

export interface HerdServerSecrets {
  deckIndices: number[];
  cursor: number;
  rawAnswers: Record<string, string>;
}

type HerdBundle = EngineStateBundle<
  HerdPublicState,
  Record<string, never>,
  HerdServerSecrets
>;

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function buildInitialClusters(
  rawAnswers: Record<string, string>,
  playerOrder: readonly string[]
): HerdCluster[] {
  const byKey = new Map<string, HerdCluster>();
  let idx = 0;

  for (const pid of playerOrder) {
    const raw = rawAnswers[pid]?.trim();
    if (!raw) continue;
    let key = normalizeWord(raw);
    if (key.length > 3 && key.endsWith("s")) key = key.slice(0, -1);
    if (!key) key = raw.toLowerCase();

    const existing = byKey.get(key);
    if (existing) {
      existing.playerIds.push(pid);
      existing.rawAnswers.push(raw);
    } else {
      byKey.set(key, {
        id: `cl_${idx++}`,
        label: raw,
        playerIds: [pid],
        rawAnswers: [raw],
      });
    }
  }

  return Array.from(byKey.values()).sort(
    (a, b) => b.playerIds.length - a.playerIds.length
  );
}

function evaluateClusters(clusters: HerdCluster[]): {
  majorityClusterId: string | null;
  loneOutlierId: string | null;
} {
  if (clusters.length === 0) {
    return { majorityClusterId: null, loneOutlierId: null };
  }
  const sorted = [...clusters].sort(
    (a, b) => b.playerIds.length - a.playerIds.length
  );
  const topSize = sorted[0].playerIds.length;
  const topClusters = sorted.filter((c) => c.playerIds.length === topSize);
  // Majority must be strictly largest AND at least 2 players matching
  const majorityClusterId =
    topSize >= 2 && topClusters.length === 1 ? topClusters[0].id : null;

  const soloClusters = sorted.filter((c) => c.playerIds.length === 1);
  // Pink Cow goes to a player ONLY if exactly ONE person gave a solo unique answer!
  const loneOutlierId =
    soloClusters.length === 1 ? soloClusters[0].playerIds[0] : null;

  return { majorityClusterId, loneOutlierId };
}

export const herdMentalityEngine: GameEngine<
  HerdPublicState,
  Record<string, never>,
  HerdServerSecrets
> = {
  id: "herd-mentality",

  init(ctx) {
    const playerOrder = ctx.players.map((p) => p.id);
    const scores: Record<string, number> = {};
    for (const id of playerOrder) scores[id] = 0;
    const deckIndices = shuffleArray(HERD_PROMPTS.map((_, i) => i));
    const maxRounds =
      ctx.settings.winCondition === "fixed_rounds"
        ? Math.max(1, ctx.settings.roundCount)
        : 20;
    const targetScore =
      ctx.settings.winCondition === "target_score"
        ? Math.max(2, ctx.settings.targetScore)
        : 999;

    return {
      phase: "answer",
      publicState: {
        round: 1,
        maxRounds,
        targetScore,
        playerOrder,
        scores,
        pinkCowHolderId: null,
        prompt: HERD_PROMPTS[deckIndices[0]],
        submittedPlayerIds: [],
        clusters: [],
        majorityClusterId: null,
        loneOutlierId: null,
        notice: "Think like the crowd! Secretly type the most popular answer.",
        turnEndsAt: computeDeadline(ctx),
      },
      privateStates: {},
      serverSecrets: {
        deckIndices,
        cursor: 1,
        rawAnswers: {},
      },
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx): HerdBundle {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;

    switch (action.type) {
      case "SUBMIT_ANSWER": {
        if (phase !== "answer") return current;
        const submitterId =
          ctx.mode === "local" && typeof action.payload?.playerId === "string"
            ? action.payload.playerId
            : actorId;
        if (!publicState.playerOrder.includes(submitterId)) return current;

        const text =
          typeof action.payload?.answer === "string"
            ? action.payload.answer.trim().slice(0, 36)
            : "";
        if (!text) return current;

        const nextRaw = { ...serverSecrets.rawAnswers, [submitterId]: text };
        const submittedIds = Object.keys(nextRaw);

        if (submittedIds.length >= publicState.playerOrder.length) {
          const clusters = buildInitialClusters(nextRaw, publicState.playerOrder);
          const { majorityClusterId, loneOutlierId } = evaluateClusters(clusters);
          return {
            ...current,
            phase: "review_clusters",
            publicState: {
              ...publicState,
              submittedPlayerIds: submittedIds,
              clusters,
              majorityClusterId,
              loneOutlierId,
              notice:
                "All answers in! Tap two matching synonym cards to merge them, then lock points.",
              turnEndsAt: null,
            },
            serverSecrets: { ...serverSecrets, rawAnswers: nextRaw },
          };
        }

        return {
          ...current,
          publicState: {
            ...publicState,
            submittedPlayerIds: submittedIds,
          },
          serverSecrets: { ...serverSecrets, rawAnswers: nextRaw },
        };
      }

      case "MERGE_CLUSTERS": {
        if (phase !== "review_clusters") return current;
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (ctx.mode !== "local" && !isHost) return current;

        const idA = typeof action.payload?.idA === "string" ? action.payload.idA : "";
        const idB = typeof action.payload?.idB === "string" ? action.payload.idB : "";
        if (!idA || !idB || idA === idB) return current;

        const clA = publicState.clusters.find((c) => c.id === idA);
        const clB = publicState.clusters.find((c) => c.id === idB);
        if (!clA || !clB) return current;

        const merged: HerdCluster = {
          id: clA.id,
          label: `${clA.label} / ${clB.label}`,
          playerIds: [...clA.playerIds, ...clB.playerIds],
          rawAnswers: [...clA.rawAnswers, ...clB.rawAnswers],
        };

        const nextClusters = [
          merged,
          ...publicState.clusters.filter((c) => c.id !== idA && c.id !== idB),
        ].sort((a, b) => b.playerIds.length - a.playerIds.length);

        const { majorityClusterId, loneOutlierId } = evaluateClusters(nextClusters);
        return {
          ...current,
          publicState: {
            ...publicState,
            clusters: nextClusters,
            majorityClusterId,
            loneOutlierId,
          },
        };
      }

      case "LOCK_ROUND_SCORES": {
        if (phase !== "review_clusters") return current;
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (ctx.mode !== "local" && !isHost) return current;

        const { majorityClusterId, loneOutlierId } = evaluateClusters(
          publicState.clusters
        );
        const nextScores = { ...publicState.scores };
        const majCluster = publicState.clusters.find(
          (c) => c.id === majorityClusterId
        );
        if (majCluster) {
          for (const pid of majCluster.playerIds) {
            nextScores[pid] = (nextScores[pid] ?? 0) + 1;
          }
        }

        const nextPinkCow = loneOutlierId ?? publicState.pinkCowHolderId;

        // Check if any player WITHOUT the Pink Cow reached targetScore, OR reached maxRounds
        const eligibleWinners = publicState.playerOrder.filter(
          (id) => nextScores[id] >= publicState.targetScore && id !== nextPinkCow
        );
        const finishedAll = publicState.round >= publicState.maxRounds;

        if (eligibleWinners.length > 0 || finishedAll) {
          const nonCowPlayers = publicState.playerOrder.filter(
            (id) => id !== nextPinkCow
          );
          const pool = nonCowPlayers.length > 0 ? nonCowPlayers : publicState.playerOrder;
          const bestScore = Math.max(...pool.map((id) => nextScores[id] ?? 0));
          const winnerIds = pool.filter((id) => (nextScores[id] ?? 0) === bestScore);
          const winnerNames = winnerIds
            .map((id) => ctx.players.find((p) => p.id === id)?.nickname ?? "Player")
            .join(" & ");

          const scoreDeltas: Record<string, number> = {};
          for (const id of winnerIds) scoreDeltas[id] = 2;

          const cowHolderName = nextPinkCow
            ? ctx.players.find((p) => p.id === nextPinkCow)?.nickname ?? "None"
            : "None";

          const outcome: GameOutcome = {
            headline: `${winnerNames} Thought Like the Herd!`,
            subheadline: `Finished on top with ${bestScore} herd points (and avoided the Pink Cow!).`,
            winnerIds,
            scoreDeltas,
            highlights: [
              { label: "Top Herd Score", value: String(bestScore) },
              { label: "Pink Cow Holder", value: cowHolderName },
            ],
          };

          return {
            phase: "gameover",
            publicState: {
              ...publicState,
              scores: nextScores,
              pinkCowHolderId: nextPinkCow,
              turnEndsAt: null,
            },
            privateStates: {},
            serverSecrets,
            outcome,
          };
        }

        // Advance immediately to next prompt
        const nextCursor = serverSecrets.cursor % serverSecrets.deckIndices.length;
        const nextPrompt = HERD_PROMPTS[serverSecrets.deckIndices[nextCursor]];
        const majNotice = majCluster
          ? `Herd matched "${majCluster.label}" (+1 pt)!`
          : "Split herd — no majority points this round!";

        return {
          ...current,
          phase: "answer",
          publicState: {
            ...publicState,
            round: publicState.round + 1,
            scores: nextScores,
            pinkCowHolderId: nextPinkCow,
            prompt: nextPrompt,
            submittedPlayerIds: [],
            clusters: [],
            majorityClusterId: null,
            loneOutlierId: null,
            notice: majNotice,
            turnEndsAt: computeDeadline(ctx),
          },
          serverSecrets: {
            ...serverSecrets,
            cursor: nextCursor + 1,
            rawAnswers: {},
          },
        };
      }

      default:
        return current;
    }
  },
};
