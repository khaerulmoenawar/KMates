import { rollDie } from "@/lib/engines/board";
import { shuffleArray } from "@/lib/engines/roles";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";

export interface LiarsDiceBid {
  playerId: string;
  quantity: number;
  /** Face 2..6 (1s are wild and count toward any bid face!) */
  face: number;
}

export interface LiarsDiceChallengeSummary {
  callerId: string;
  bidderId: string;
  bid: LiarsDiceBid;
  actualCount: number;
  loserId: string;
  headline: string;
}

export interface LiarsDicePublicState {
  round: number;
  turnOrder: string[];
  aliveIds: string[];
  diceCounts: Record<string, number>;
  totalDiceInPlay: number;
  currentTurnIndex: number;
  currentBid: LiarsDiceBid | null;
  /** Strictly null while bidding — only populated when LIAR is called! */
  revealedCups: Record<string, number[]> | null;
  challengeSummary: LiarsDiceChallengeSummary | null;
  lastEvent: string;
  turnEndsAt: number | null;
}

export interface LiarsDicePrivateState {
  myDice: number[];
}

export interface LiarsDiceServerSecrets {
  cups: Record<string, number[]>;
}

type LiarsDiceBundle = EngineStateBundle<
  LiarsDicePublicState,
  LiarsDicePrivateState,
  LiarsDiceServerSecrets
>;

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function rollCups(
  turnOrder: readonly string[],
  diceCounts: Record<string, number>
): Record<string, number[]> {
  const cups: Record<string, number[]> = {};
  for (const id of turnOrder) {
    const count = diceCounts[id] ?? 0;
    const dice: number[] = [];
    for (let i = 0; i < count; i++) {
      dice.push(rollDie(6));
    }
    dice.sort((a, b) => a - b);
    cups[id] = dice;
  }
  return cups;
}

function buildPrivateMap(
  turnOrder: readonly string[],
  cups: Record<string, number[]>
): Record<string, LiarsDicePrivateState> {
  const map: Record<string, LiarsDicePrivateState> = {};
  for (const id of turnOrder) {
    map[id] = { myDice: [...(cups[id] ?? [])] };
  }
  return map;
}

function nextAliveIndex(
  turnOrder: readonly string[],
  aliveIds: readonly string[],
  fromIdx: number
): number {
  for (let step = 1; step <= turnOrder.length; step++) {
    const idx = (fromIdx + step) % turnOrder.length;
    if (aliveIds.includes(turnOrder[idx])) return idx;
  }
  return fromIdx;
}

export function isValidHigherBid(
  prev: LiarsDiceBid | null,
  quantity: number,
  face: number,
  totalDice: number
): boolean {
  if (quantity < 1 || quantity > totalDice) return false;
  if (face < 2 || face > 6) return false;
  if (!prev) return true;
  if (quantity > prev.quantity) return true;
  if (quantity === prev.quantity && face > prev.face) return true;
  return false;
}

function countMatchingDice(cups: Record<string, number[]>, face: number): number {
  let count = 0;
  for (const dice of Object.values(cups)) {
    for (const d of dice) {
      if (d === face || d === 1) count += 1;
    }
  }
  return count;
}

function startRound(
  turnOrder: string[],
  diceCounts: Record<string, number>,
  round: number,
  startIdx: number,
  ctx: GameEngineContext
): LiarsDiceBundle {
  const aliveIds = turnOrder.filter((id) => (diceCounts[id] ?? 0) > 0);
  const totalDiceInPlay = aliveIds.reduce((sum, id) => sum + diceCounts[id], 0);
  const resolvedIdx = aliveIds.includes(turnOrder[startIdx % turnOrder.length])
    ? startIdx % turnOrder.length
    : turnOrder.indexOf(aliveIds[0]);

  const cups = rollCups(turnOrder, diceCounts);
  const starterName =
    ctx.players.find((p) => p.id === turnOrder[resolvedIdx])?.nickname ?? "Player 1";

  return {
    phase: "bidding",
    publicState: {
      round,
      turnOrder,
      aliveIds,
      diceCounts,
      totalDiceInPlay,
      currentTurnIndex: resolvedIdx,
      currentBid: null,
      revealedCups: null,
      challengeSummary: null,
      lastEvent: `Round ${round} — all cups shaken! ${starterName} opens the bidding (1s are wild!).`,
      turnEndsAt: computeDeadline(ctx),
    },
    privateStates: buildPrivateMap(turnOrder, cups),
    serverSecrets: { cups },
    outcome: null,
  };
}

export const liarsDiceEngine: GameEngine<
  LiarsDicePublicState,
  LiarsDicePrivateState,
  LiarsDiceServerSecrets
> = {
  id: "liars-dice",

  init(ctx) {
    const turnOrder = shuffleArray(ctx.players.slice(0, 8).map((p) => p.id));
    const diceCounts: Record<string, number> = {};
    for (const id of turnOrder) diceCounts[id] = 5;
    return startRound(turnOrder, diceCounts, 1, 0, ctx);
  },

  reduce(current, action: GameAction, actorId, ctx) {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;

    if (action.type === "NEXT_ROUND" && phase === "reveal") {
      const loserId = publicState.challengeSummary?.loserId;
      const startIdx =
        loserId && publicState.aliveIds.includes(loserId)
          ? publicState.turnOrder.indexOf(loserId)
          : nextAliveIndex(
              publicState.turnOrder,
              publicState.aliveIds,
              publicState.currentTurnIndex
            );
      return startRound(
        publicState.turnOrder,
        publicState.diceCounts,
        publicState.round + 1,
        Math.max(0, startIdx),
        ctx
      );
    }

    if (phase !== "bidding") return current;

    const activeId = publicState.turnOrder[publicState.currentTurnIndex];
    const activePlayer = ctx.players.find((p) => p.id === activeId);
    const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;

    if (
      actorId !== activeId &&
      ctx.mode !== "local" &&
      !(activePlayer?.isBot && isHost)
    ) {
      return current;
    }

    if (action.type === "PLACE_BID") {
      const quantity = Math.floor(Number(action.payload?.quantity ?? 0));
      const face = Math.floor(Number(action.payload?.face ?? 2));
      if (
        !isValidHigherBid(
          publicState.currentBid,
          quantity,
          face,
          publicState.totalDiceInPlay
        )
      ) {
        return current;
      }

      const nextTurnIndex = nextAliveIndex(
        publicState.turnOrder,
        publicState.aliveIds,
        publicState.currentTurnIndex
      );
      const actorName = activePlayer?.nickname ?? "Player";

      return {
        ...current,
        publicState: {
          ...publicState,
          currentBid: { playerId: activeId, quantity, face },
          currentTurnIndex: nextTurnIndex,
          lastEvent: `${actorName} bid ${quantity} × ${face}s!`,
          turnEndsAt: computeDeadline(ctx),
        },
      };
    }

    if (action.type === "CALL_LIAR" && publicState.currentBid) {
      const bid = publicState.currentBid;
      const actualCount = countMatchingDice(serverSecrets.cups, bid.face);
      const bidWasTruthful = actualCount >= bid.quantity;
      const loserId = bidWasTruthful ? activeId : bid.playerId;

      const callerName = activePlayer?.nickname ?? "Challenger";
      const bidderName =
        ctx.players.find((p) => p.id === bid.playerId)?.nickname ?? "Bidder";
      const loserName =
        ctx.players.find((p) => p.id === loserId)?.nickname ?? "Player";

      const nextDiceCounts = {
        ...publicState.diceCounts,
        [loserId]: Math.max(0, (publicState.diceCounts[loserId] ?? 1) - 1),
      };
      const nextAlive = publicState.turnOrder.filter(
        (id) => (nextDiceCounts[id] ?? 0) > 0
      );
      const nextTotal = nextAlive.reduce((acc, id) => acc + nextDiceCounts[id], 0);

      const headline = bidWasTruthful
        ? `${callerName} called LIAR — WRONG! There were ${actualCount} × ${bid.face}s (incl. wild 1s). ${loserName} loses a die!`
        : `${callerName} caught ${bidderName} BLUFFING! Only ${actualCount} × ${bid.face}s on the table. ${loserName} loses a die!`;

      const summary: LiarsDiceChallengeSummary = {
        callerId: activeId,
        bidderId: bid.playerId,
        bid,
        actualCount,
        loserId,
        headline,
      };

      if (nextAlive.length === 1) {
        const champId = nextAlive[0];
        const champName =
          ctx.players.find((p) => p.id === champId)?.nickname ?? "Champion";
        const outcome: GameOutcome = {
          headline: `${champName} Rules the Dice Table!`,
          subheadline: "Last pirate with dice left under their cup.",
          winnerIds: [champId],
          scoreDeltas: { [champId]: 3 },
          highlights: [
            { label: "Final Count", value: `${actualCount} × ${bid.face}s` },
            { label: "Rounds", value: String(publicState.round) },
          ],
        };

        return {
          phase: "gameover",
          publicState: {
            ...publicState,
            aliveIds: nextAlive,
            diceCounts: nextDiceCounts,
            totalDiceInPlay: nextTotal,
            revealedCups: { ...serverSecrets.cups },
            challengeSummary: summary,
            lastEvent: headline,
            turnEndsAt: null,
          },
          privateStates: current.privateStates,
          serverSecrets,
          outcome,
        };
      }

      return {
        ...current,
        phase: "reveal",
        publicState: {
          ...publicState,
          aliveIds: nextAlive,
          diceCounts: nextDiceCounts,
          totalDiceInPlay: nextTotal,
          revealedCups: { ...serverSecrets.cups },
          challengeSummary: summary,
          lastEvent: headline,
          turnEndsAt: null,
        },
      };
    }

    return current;
  },

  getBotAction(current, botId) {
    if (current.phase !== "bidding") return null;
    const { publicState, serverSecrets } = current;
    const activeId = publicState.turnOrder[publicState.currentTurnIndex];
    if (activeId !== botId) return null;

    const myDice = serverSecrets.cups[botId] ?? [];
    const otherDice = Math.max(0, publicState.totalDiceInPlay - myDice.length);

    // Helper: bot's own exact count for face (including wild 1s)
    const ownMatches = (face: number) =>
      myDice.filter((d) => d === face || d === 1).length;

    const currentBid = publicState.currentBid;
    if (currentBid) {
      // Expected matches across hidden opponent cups = otherDice * (2/6)
      const expectedTotal = ownMatches(currentBid.face) + otherDice / 3;
      if (
        currentBid.quantity > Math.ceil(expectedTotal + 0.65) ||
        currentBid.quantity >= publicState.totalDiceInPlay
      ) {
        return { type: "CALL_LIAR" };
      }
    }

    // Choose strongest face from bot's cup to raise conservatively
    let bestFace = 2;
    let bestOwn = -1;
    for (let f = 2; f <= 6; f++) {
      const m = ownMatches(f);
      if (m >= bestOwn) {
        bestOwn = m;
        bestFace = f;
      }
    }

    if (!currentBid) {
      const openingQty = Math.max(1, Math.min(publicState.totalDiceInPlay, bestOwn + Math.floor(otherDice / 5)));
      return { type: "PLACE_BID", payload: { quantity: openingQty, face: bestFace } };
    }

    // Try raising face at same quantity if bot has strong support
    for (let f = currentBid.face + 1; f <= 6; f++) {
      if (ownMatches(f) + otherDice / 3 >= currentBid.quantity - 0.3) {
        return { type: "PLACE_BID", payload: { quantity: currentBid.quantity, face: f } };
      }
    }

    // Otherwise bump quantity by 1 on best face if plausible, else call LIAR
    const nextQty = currentBid.quantity + 1;
    if (
      nextQty <= publicState.totalDiceInPlay &&
      bestOwn + otherDice / 3 >= nextQty - 0.85
    ) {
      return { type: "PLACE_BID", payload: { quantity: nextQty, face: bestFace } };
    }

    return { type: "CALL_LIAR" };
  },
};
