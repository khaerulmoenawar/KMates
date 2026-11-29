import { shuffleArray } from "@/lib/engines/roles";
import { randomInt } from "@/lib/utils";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";

export type SkullDisc = "flower" | "skull";

export interface SkullPublicState {
  round: number;
  pointsToWin: number;
  turnOrder: string[];
  aliveIds: string[];
  points: Record<string, number>;
  /** Total discs each player still owns (starts at 4, loses 1 on hitting a skull) */
  ownedCounts: Record<string, number>;
  /** Number of face-down coasters currently stacked on each player's mat */
  matCounts: Record<string, number>;
  /** Coasters flipped face-up during the flipping phase */
  revealedDiscs: Record<string, SkullDisc[]>;
  totalOnTable: number;
  currentTurnIndex: number;
  highestBid: number;
  highestBidderId: string | null;
  passedBidderIds: string[];
  flipsCompleted: number;
  lastEvent: string;
  roundOutcomeText: string | null;
  turnEndsAt: number | null;
}

export interface SkullPrivateState {
  /** Remaining unplaced discs in this player's private hand */
  hand: SkullDisc[];
  /** Exact bottom-to-top order of coasters this player placed on their own mat */
  myMatStack: SkullDisc[];
}

export interface SkullServerSecrets {
  /** Permanent owned pool per player (shrinks when losing a disc) */
  ownedPools: Record<string, SkullDisc[]>;
  hands: Record<string, SkullDisc[]>;
  mats: Record<string, SkullDisc[]>;
}

type SkullBundle = EngineStateBundle<
  SkullPublicState,
  SkullPrivateState,
  SkullServerSecrets
>;

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function buildPrivateMap(
  playerIds: readonly string[],
  hands: Record<string, SkullDisc[]>,
  mats: Record<string, SkullDisc[]>
): Record<string, SkullPrivateState> {
  const map: Record<string, SkullPrivateState> = {};
  for (const id of playerIds) {
    map[id] = {
      hand: [...(hands[id] ?? [])],
      myMatStack: [...(mats[id] ?? [])],
    };
  }
  return map;
}

function nextAliveIndex(
  turnOrder: readonly string[],
  aliveIds: readonly string[],
  fromIdx: number,
  skipSet?: Set<string>
): number {
  for (let step = 1; step <= turnOrder.length; step++) {
    const idx = (fromIdx + step) % turnOrder.length;
    const id = turnOrder[idx];
    if (aliveIds.includes(id) && (!skipSet || !skipSet.has(id))) {
      return idx;
    }
  }
  return fromIdx;
}

function startFreshRound(
  turnOrder: string[],
  aliveIds: string[],
  points: Record<string, number>,
  ownedPools: Record<string, SkullDisc[]>,
  round: number,
  startIdx: number,
  ctx: GameEngineContext
): SkullBundle {
  const hands: Record<string, SkullDisc[]> = {};
  const mats: Record<string, SkullDisc[]> = {};
  const matCounts: Record<string, number> = {};
  const ownedCounts: Record<string, number> = {};
  const revealedDiscs: Record<string, SkullDisc[]> = {};

  for (const id of turnOrder) {
    const pool = [...(ownedPools[id] ?? [])];
    hands[id] = pool;
    mats[id] = [];
    matCounts[id] = 0;
    ownedCounts[id] = pool.length;
    revealedDiscs[id] = [];
  }

  const starterId = turnOrder[startIdx % turnOrder.length];
  const starterName =
    ctx.players.find((p) => p.id === starterId)?.nickname ?? "Player 1";

  const pointsToWin =
    ctx.settings.winCondition === "target_score"
      ? Math.max(2, Math.min(5, ctx.settings.targetScore || 2))
      : 2;

  return {
    phase: "place_initial",
    publicState: {
      round,
      pointsToWin,
      turnOrder,
      aliveIds,
      points,
      ownedCounts,
      matCounts,
      revealedDiscs,
      totalOnTable: 0,
      currentTurnIndex: startIdx % turnOrder.length,
      highestBid: 0,
      highestBidderId: null,
      passedBidderIds: [],
      flipsCompleted: 0,
      lastEvent: `Round ${round}: everyone places 1 secret coaster face-down. ${starterName} goes first.`,
      roundOutcomeText: null,
      turnEndsAt: computeDeadline(ctx),
    },
    privateStates: buildPrivateMap(turnOrder, hands, mats),
    serverSecrets: {
      ownedPools,
      hands,
      mats,
    },
    outcome: null,
  };
}

function finishMatch(
  publicState: SkullPublicState,
  secrets: SkullServerSecrets,
  winnerId: string,
  headline: string,
  subheadline: string
): SkullBundle {
  const outcome: GameOutcome = {
    headline,
    subheadline,
    winnerIds: [winnerId],
    scoreDeltas: { [winnerId]: 3 },
    highlights: [
      { label: "Rounds", value: String(publicState.round) },
      { label: "Points", value: `${publicState.points[winnerId] ?? 0} / ${publicState.pointsToWin}` },
    ],
  };

  return {
    phase: "gameover",
    publicState: {
      ...publicState,
      turnEndsAt: null,
    },
    privateStates: buildPrivateMap(publicState.turnOrder, secrets.hands, secrets.mats),
    serverSecrets: secrets,
    outcome,
  };
}

export const skullEngine: GameEngine<
  SkullPublicState,
  SkullPrivateState,
  SkullServerSecrets
> = {
  id: "skull",

  init(ctx) {
    const turnOrder = shuffleArray(ctx.players.slice(0, 6).map((p) => p.id));
    const points: Record<string, number> = {};
    const ownedPools: Record<string, SkullDisc[]> = {};
    for (const id of turnOrder) {
      points[id] = 0;
      ownedPools[id] = ["flower", "flower", "flower", "skull"];
    }
    return startFreshRound(turnOrder, [...turnOrder], points, ownedPools, 1, 0, ctx);
  },

  reduce(current, action: GameAction, actorId, ctx) {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;

    if (action.type === "NEXT_ROUND" && phase === "round_result") {
      const nextStart = nextAliveIndex(
        publicState.turnOrder,
        publicState.aliveIds,
        publicState.currentTurnIndex
      );
      return startFreshRound(
        publicState.turnOrder,
        publicState.aliveIds,
        publicState.points,
        serverSecrets.ownedPools,
        publicState.round + 1,
        nextStart,
        ctx
      );
    }

    const activeId = publicState.turnOrder[publicState.currentTurnIndex];
    const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;

    switch (action.type) {
      case "PLACE_DISC": {
        if (phase !== "place_initial" && phase !== "place_or_bid") return current;
        if (actorId !== activeId && ctx.mode !== "local" && !isHost) return current;

        const disc: SkullDisc = action.payload?.disc === "skull" ? "skull" : "flower";
        const myHand = [...(serverSecrets.hands[activeId] ?? [])];
        const discIdx = myHand.indexOf(disc);
        if (discIdx === -1) return current;

        myHand.splice(discIdx, 1);
        const nextHands = { ...serverSecrets.hands, [activeId]: myHand };
        const nextMat = [...(serverSecrets.mats[activeId] ?? []), disc];
        const nextMats = { ...serverSecrets.mats, [activeId]: nextMat };
        const nextMatCounts = { ...publicState.matCounts, [activeId]: nextMat.length };
        const nextTotal = publicState.totalOnTable + 1;

        const allPlacedInitial = publicState.aliveIds.every(
          (id) => (nextMatCounts[id] ?? 0) >= 1
        );
        const nextTurnIdx = nextAliveIndex(
          publicState.turnOrder,
          publicState.aliveIds,
          publicState.currentTurnIndex
        );
        const actorName =
          ctx.players.find((p) => p.id === activeId)?.nickname ?? "Player";

        return {
          ...current,
          phase: allPlacedInitial ? "place_or_bid" : "place_initial",
          publicState: {
            ...publicState,
            matCounts: nextMatCounts,
            totalOnTable: nextTotal,
            currentTurnIndex: nextTurnIdx,
            lastEvent: `${actorName} stacked a face-down coaster (${nextTotal} on table).`,
            turnEndsAt: computeDeadline(ctx),
          },
          privateStates: buildPrivateMap(publicState.turnOrder, nextHands, nextMats),
          serverSecrets: {
            ...serverSecrets,
            hands: nextHands,
            mats: nextMats,
          },
        };
      }

      case "PLACE_BID": {
        if (phase !== "place_or_bid" && phase !== "bidding") return current;
        if (actorId !== activeId && ctx.mode !== "local" && !isHost) return current;

        const bid = Math.floor(Number(action.payload?.bid ?? 0));
        if (bid <= publicState.highestBid || bid > publicState.totalOnTable) {
          return current;
        }

        const actorName =
          ctx.players.find((p) => p.id === activeId)?.nickname ?? "Player";

        // If bid hits the max coasters on the table, jump straight to flipping!
        if (bid >= publicState.totalOnTable) {
          return {
            ...current,
            phase: "flipping",
            publicState: {
              ...publicState,
              highestBid: bid,
              highestBidderId: activeId,
              flipsCompleted: 0,
              lastEvent: `${actorName} bid ALL ${bid} coasters! Time to flip!`,
              turnEndsAt: computeDeadline(ctx),
            },
          };
        }

        const passedSet = new Set(publicState.passedBidderIds);
        const nextIdx = nextAliveIndex(
          publicState.turnOrder,
          publicState.aliveIds,
          publicState.currentTurnIndex,
          passedSet
        );

        return {
          ...current,
          phase: "bidding",
          publicState: {
            ...publicState,
            highestBid: bid,
            highestBidderId: activeId,
            currentTurnIndex: nextIdx,
            lastEvent: `${actorName} challenged to flip ${bid} flower${bid === 1 ? "" : "s"}!`,
            turnEndsAt: computeDeadline(ctx),
          },
        };
      }

      case "PASS_BID": {
        if (phase !== "bidding") return current;
        if (actorId !== activeId && ctx.mode !== "local" && !isHost) return current;

        const nextPassed = Array.from(new Set([...publicState.passedBidderIds, activeId]));
        const remainingBidders = publicState.aliveIds.filter(
          (id) => !nextPassed.includes(id)
        );
        const actorName =
          ctx.players.find((p) => p.id === activeId)?.nickname ?? "Player";

        if (remainingBidders.length <= 1 && publicState.highestBidderId) {
          const challengerIdx = publicState.turnOrder.indexOf(
            publicState.highestBidderId
          );
          const challengerName =
            ctx.players.find((p) => p.id === publicState.highestBidderId)?.nickname ??
            "Challenger";
          return {
            ...current,
            phase: "flipping",
            publicState: {
              ...publicState,
              passedBidderIds: nextPassed,
              currentTurnIndex: Math.max(0, challengerIdx),
              flipsCompleted: 0,
              lastEvent: `Everyone else passed! ${challengerName} must now flip ${publicState.highestBid} flowers (own mat first).`,
              turnEndsAt: computeDeadline(ctx),
            },
          };
        }

        const nextIdx = nextAliveIndex(
          publicState.turnOrder,
          publicState.aliveIds,
          publicState.currentTurnIndex,
          new Set(nextPassed)
        );

        return {
          ...current,
          publicState: {
            ...publicState,
            passedBidderIds: nextPassed,
            currentTurnIndex: nextIdx,
            lastEvent: `${actorName} passed on bidding.`,
            turnEndsAt: computeDeadline(ctx),
          },
        };
      }

      case "FLIP_MAT": {
        if (phase !== "flipping" || !publicState.highestBidderId) return current;
        const challengerId = publicState.highestBidderId;
        if (actorId !== challengerId && ctx.mode !== "local" && !isHost) return current;

        const targetId =
          typeof action.payload?.targetId === "string" ? action.payload.targetId : "";
        const challengerStack = serverSecrets.mats[challengerId] ?? [];

        // Official Skull rule: Challenger MUST flip all of their own coasters first!
        if (challengerStack.length > 0 && targetId !== challengerId) {
          return current;
        }

        const targetStack = [...(serverSecrets.mats[targetId] ?? [])];
        if (targetStack.length === 0) return current;

        const flipped = targetStack.pop()!;
        const nextMats = { ...serverSecrets.mats, [targetId]: targetStack };
        const nextMatCounts = { ...publicState.matCounts, [targetId]: targetStack.length };
        const nextRevealed = {
          ...publicState.revealedDiscs,
          [targetId]: [...(publicState.revealedDiscs[targetId] ?? []), flipped],
        };

        const challengerName =
          ctx.players.find((p) => p.id === challengerId)?.nickname ?? "Challenger";
        const targetName =
          ctx.players.find((p) => p.id === targetId)?.nickname ?? "Player";

        // HIT A SKULL -> Challenger loses 1 permanent disc!
        if (flipped === "skull") {
          const nextOwnedPools = { ...serverSecrets.ownedPools };
          const pool = [...(nextOwnedPools[challengerId] ?? [])];
          if (pool.length > 0) {
            pool.splice(randomInt(0, pool.length - 1), 1);
          }
          nextOwnedPools[challengerId] = pool;

          const nextAlive =
            pool.length > 0
              ? publicState.aliveIds
              : publicState.aliveIds.filter((id) => id !== challengerId);

          const nextOwnedCounts = {
            ...publicState.ownedCounts,
            [challengerId]: pool.length,
          };

          const summary =
            pool.length === 0
              ? `${challengerName} flipped ${targetName}'s SKULL and lost their final disc — eliminated!`
              : `${challengerName} flipped ${targetName}'s SKULL and permanently lost 1 disc (${pool.length} left).`;

          const updatedPublic: SkullPublicState = {
            ...publicState,
            aliveIds: nextAlive,
            ownedCounts: nextOwnedCounts,
            matCounts: nextMatCounts,
            revealedDiscs: nextRevealed,
            lastEvent: summary,
            roundOutcomeText: summary,
            turnEndsAt: null,
          };
          const updatedSecrets: SkullServerSecrets = {
            ...serverSecrets,
            ownedPools: nextOwnedPools,
            mats: nextMats,
          };

          if (nextAlive.length === 1) {
            const survivorId = nextAlive[0];
            const survivorName =
              ctx.players.find((p) => p.id === survivorId)?.nickname ?? "Winner";
            return finishMatch(
              updatedPublic,
              updatedSecrets,
              survivorId,
              `${survivorName} Outbluffed the Table!`,
              "Last player standing with discs remaining."
            );
          }

          return {
            ...current,
            phase: "round_result",
            publicState: updatedPublic,
            privateStates: buildPrivateMap(
              publicState.turnOrder,
              serverSecrets.hands,
              nextMats
            ),
            serverSecrets: updatedSecrets,
          };
        }

        // FLIPPED A FLOWER!
        const nextCompleted = publicState.flipsCompleted + 1;
        if (nextCompleted >= publicState.highestBid) {
          const nextPoints = {
            ...publicState.points,
            [challengerId]: (publicState.points[challengerId] ?? 0) + 1,
          };
          const summary = `${challengerName} flipped all ${publicState.highestBid} flowers safely (+1 point)!`;
          const updatedPublic: SkullPublicState = {
            ...publicState,
            points: nextPoints,
            matCounts: nextMatCounts,
            revealedDiscs: nextRevealed,
            flipsCompleted: nextCompleted,
            lastEvent: summary,
            roundOutcomeText: summary,
            turnEndsAt: null,
          };
          const updatedSecrets: SkullServerSecrets = {
            ...serverSecrets,
            mats: nextMats,
          };

          if (nextPoints[challengerId] >= publicState.pointsToWin) {
            return finishMatch(
              updatedPublic,
              updatedSecrets,
              challengerId,
              `${challengerName} Wins Skull!`,
              `Completed ${nextPoints[challengerId]} fearless challenges without hitting a skull.`
            );
          }

          return {
            ...current,
            phase: "round_result",
            publicState: updatedPublic,
            privateStates: buildPrivateMap(
              publicState.turnOrder,
              serverSecrets.hands,
              nextMats
            ),
            serverSecrets: updatedSecrets,
          };
        }

        return {
          ...current,
          publicState: {
            ...publicState,
            matCounts: nextMatCounts,
            revealedDiscs: nextRevealed,
            flipsCompleted: nextCompleted,
            lastEvent: `Flower revealed on ${targetName}'s mat! (${nextCompleted}/${publicState.highestBid})`,
          },
          privateStates: buildPrivateMap(
            publicState.turnOrder,
            serverSecrets.hands,
            nextMats
          ),
          serverSecrets: {
            ...serverSecrets,
            mats: nextMats,
          },
        };
      }

      default:
        return current;
    }
  },
};
