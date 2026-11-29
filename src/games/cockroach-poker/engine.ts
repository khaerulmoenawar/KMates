import { shuffleArray } from "@/lib/engines/roles";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";

export type CritterType =
  | "beetle"
  | "spider"
  | "moth"
  | "scorpion"
  | "toad"
  | "bat";

export interface CritterMeta {
  id: CritterType;
  name: string;
  nameId: string;
  glyph: string;
  color: string;
}

export const CRITTERS: Record<CritterType, CritterMeta> = {
  beetle: { id: "beetle", name: "Beetle", nameId: "Kumbang", glyph: "beetle", color: "#38B27A" },
  spider: { id: "spider", name: "Spider", nameId: "Laba-laba", glyph: "spider", color: "#E05252" },
  moth: { id: "moth", name: "Moth", nameId: "Ngengat", glyph: "moth", color: "#4A90E2" },
  scorpion: { id: "scorpion", name: "Scorpion", nameId: "Kalajengking", glyph: "scorpion", color: "#F59E0B" },
  toad: { id: "toad", name: "Toad", nameId: "Katak", glyph: "toad", color: "#84C341" },
  bat: { id: "bat", name: "Bat", nameId: "Kelelawar", glyph: "bat", color: "#D96B90" },
};

export const CRITTER_LIST: CritterType[] = [
  "beetle",
  "spider",
  "moth",
  "scorpion",
  "toad",
  "bat",
];

export interface CockroachTransit {
  fromId: string;
  toId: string;
  claimedCritter: CritterType;
  seenByIds: string[];
  targetHasPeeked: boolean;
}

export interface CockroachPublicState {
  turnOrder: string[];
  activePlayerId: string;
  handCounts: Record<string, number>;
  /** Face-up penalty cards collected by each player (4 of same critter loses!) */
  penalties: Record<string, CritterType[]>;
  inTransit: CockroachTransit | null;
  lastEvent: string;
  turnEndsAt: number | null;
}

export interface CockroachPrivateState {
  hand: CritterType[];
  /** ONLY populated for the current inTransit recipient after they choose "Peek & Pass" */
  peekedTransitCritter: CritterType | null;
}

export interface CockroachServerSecrets {
  hands: Record<string, CritterType[]>;
  transitTrueCritter: CritterType | null;
}

type CockroachBundle = EngineStateBundle<
  CockroachPublicState,
  CockroachPrivateState,
  CockroachServerSecrets
>;

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function buildPrivateMap(
  turnOrder: readonly string[],
  hands: Record<string, CritterType[]>,
  inTransit: CockroachTransit | null,
  trueCritter: CritterType | null
): Record<string, CockroachPrivateState> {
  const map: Record<string, CockroachPrivateState> = {};
  for (const id of turnOrder) {
    const canSeeTransit = Boolean(
      inTransit && inTransit.toId === id && inTransit.targetHasPeeked
    );
    map[id] = {
      hand: [...(hands[id] ?? [])],
      peekedTransitCritter: canSeeTransit ? trueCritter : null,
    };
  }
  return map;
}

function hasFourOfSame(cards: readonly CritterType[]): CritterType | null {
  const counts: Record<string, number> = {};
  for (const c of cards) {
    counts[c] = (counts[c] ?? 0) + 1;
    if (counts[c] >= 4) return c;
  }
  return null;
}

function buildLossOutcome(
  publicState: CockroachPublicState,
  secrets: CockroachServerSecrets,
  loserId: string,
  reason: string,
  ctx: GameEngineContext
): CockroachBundle {
  const loserName =
    ctx.players.find((p) => p.id === loserId)?.nickname ?? "Player";
  const winnerIds = publicState.turnOrder.filter((id) => id !== loserId);
  const scoreDeltas: Record<string, number> = {};
  for (const id of winnerIds) scoreDeltas[id] = 2;

  const outcome: GameOutcome = {
    headline: `${loserName} Got Swarmed!`,
    subheadline: `${reason} Everyone else survives and takes the win!`,
    winnerIds,
    scoreDeltas,
    highlights: [
      { label: "Swarmed Player", value: loserName },
      { label: "Penalty Cards", value: String(publicState.penalties[loserId]?.length ?? 0) },
    ],
  };

  return {
    phase: "gameover",
    publicState: {
      ...publicState,
      inTransit: null,
      turnEndsAt: null,
    },
    privateStates: buildPrivateMap(publicState.turnOrder, secrets.hands, null, null),
    serverSecrets: { ...secrets, transitTrueCritter: null },
    outcome,
  };
}

export const cockroachPokerEngine: GameEngine<
  CockroachPublicState,
  CockroachPrivateState,
  CockroachServerSecrets
> = {
  id: "cockroach-poker",

  init(ctx) {
    const turnOrder = shuffleArray(ctx.players.slice(0, 6).map((p) => p.id));
    // 48-card deck (8 of each of 6 critters)
    const deck: CritterType[] = [];
    for (const c of CRITTER_LIST) {
      for (let i = 0; i < 8; i++) deck.push(c);
    }
    const shuffled = shuffleArray(deck);

    const hands: Record<string, CritterType[]> = {};
    const handCounts: Record<string, number> = {};
    const penalties: Record<string, CritterType[]> = {};

    for (const id of turnOrder) {
      hands[id] = [];
      penalties[id] = [];
    }
    shuffled.forEach((card, idx) => {
      const pid = turnOrder[idx % turnOrder.length];
      hands[pid].push(card);
    });
    for (const id of turnOrder) {
      hands[id].sort();
      handCounts[id] = hands[id].length;
    }

    const starter = ctx.players.find((p) => p.id === turnOrder[0])?.nickname ?? "Player 1";

    return {
      phase: "choose_offer",
      publicState: {
        turnOrder,
        activePlayerId: turnOrder[0],
        handCounts,
        penalties,
        inTransit: null,
        lastEvent: `${starter} slides the first secret critter card!`,
        turnEndsAt: computeDeadline(ctx),
      },
      privateStates: buildPrivateMap(turnOrder, hands, null, null),
      serverSecrets: {
        hands,
        transitTrueCritter: null,
      },
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx) {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;
    const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;

    if (action.type === "OFFER_CARD" && phase === "choose_offer") {
      const senderId = publicState.activePlayerId;
      if (actorId !== senderId && ctx.mode !== "local" && !isHost) return current;

      const card = action.payload?.card as CritterType;
      const claim = action.payload?.claim as CritterType;
      const targetId =
        typeof action.payload?.targetId === "string" ? action.payload.targetId : "";

      if (
        !CRITTER_LIST.includes(card) ||
        !CRITTER_LIST.includes(claim) ||
        !publicState.turnOrder.includes(targetId) ||
        targetId === senderId
      ) {
        return current;
      }

      const senderHand = [...(serverSecrets.hands[senderId] ?? [])];
      const idx = senderHand.indexOf(card);
      if (idx === -1) return current;
      senderHand.splice(idx, 1);

      const nextHands = { ...serverSecrets.hands, [senderId]: senderHand };
      const nextCounts = { ...publicState.handCounts, [senderId]: senderHand.length };
      const transit: CockroachTransit = {
        fromId: senderId,
        toId: targetId,
        claimedCritter: claim,
        seenByIds: [senderId],
        targetHasPeeked: false,
      };

      const senderName =
        ctx.players.find((p) => p.id === senderId)?.nickname ?? "Sender";
      const targetName =
        ctx.players.find((p) => p.id === targetId)?.nickname ?? "Target";

      return {
        ...current,
        phase: "respond_offer",
        publicState: {
          ...publicState,
          activePlayerId: targetId,
          handCounts: nextCounts,
          inTransit: transit,
          lastEvent: `${senderName} slid a card to ${targetName} claiming: "${CRITTERS[claim].name}"!`,
          turnEndsAt: computeDeadline(ctx),
        },
        privateStates: buildPrivateMap(publicState.turnOrder, nextHands, transit, card),
        serverSecrets: {
          hands: nextHands,
          transitTrueCritter: card,
        },
      };
    }

    if (action.type === "CALL_VERDICT" && phase === "respond_offer" && publicState.inTransit) {
      const transit = publicState.inTransit;
      if (actorId !== transit.toId && ctx.mode !== "local" && !isHost) return current;
      if (transit.targetHasPeeked) return current; // Once peeked, must pass onward!

      const trueCritter = serverSecrets.transitTrueCritter;
      if (!trueCritter) return current;

      const believesTrue = Boolean(action.payload?.believesTrue);
      const claimWasTrue = trueCritter === transit.claimedCritter;
      const recipientRight = believesTrue === claimWasTrue;
      const takerId = recipientRight ? transit.fromId : transit.toId;

      const nextPenalties = {
        ...publicState.penalties,
        [takerId]: [...(publicState.penalties[takerId] ?? []), trueCritter],
      };

      const takerName = ctx.players.find((p) => p.id === takerId)?.nickname ?? "Player";
      const toName = ctx.players.find((p) => p.id === transit.toId)?.nickname ?? "Player";

      const event = `${toName} called ${believesTrue ? "TRUE" : "FALSE"} — it was a ${CRITTERS[trueCritter].name}! ${takerName} keeps the penalty card.`;

      const updatedPublic: CockroachPublicState = {
        ...publicState,
        activePlayerId: takerId,
        penalties: nextPenalties,
        inTransit: null,
        lastEvent: event,
        turnEndsAt: computeDeadline(ctx),
      };
      const updatedSecrets: CockroachServerSecrets = {
        ...serverSecrets,
        transitTrueCritter: null,
      };

      const fourKind = hasFourOfSame(nextPenalties[takerId]);
      if (fourKind) {
        return buildLossOutcome(
          updatedPublic,
          updatedSecrets,
          takerId,
          `Collected 4 ${CRITTERS[fourKind].name}s!`,
          ctx
        );
      }

      if ((serverSecrets.hands[takerId]?.length ?? 0) === 0) {
        return buildLossOutcome(
          updatedPublic,
          updatedSecrets,
          takerId,
          "Ran out of cards to send!",
          ctx
        );
      }

      return {
        ...current,
        phase: "choose_offer",
        publicState: updatedPublic,
        privateStates: buildPrivateMap(
          publicState.turnOrder,
          serverSecrets.hands,
          null,
          null
        ),
        serverSecrets: updatedSecrets,
      };
    }

    if (action.type === "PEEK_TRANSIT" && phase === "respond_offer" && publicState.inTransit) {
      const transit = publicState.inTransit;
      if (actorId !== transit.toId && ctx.mode !== "local" && !isHost) return current;
      const unvisited = publicState.turnOrder.filter(
        (id) => id !== transit.toId && !transit.seenByIds.includes(id)
      );
      if (unvisited.length === 0) return current;

      const nextTransit: CockroachTransit = {
        ...transit,
        targetHasPeeked: true,
      };
      return {
        ...current,
        publicState: {
          ...publicState,
          inTransit: nextTransit,
        },
        privateStates: buildPrivateMap(
          publicState.turnOrder,
          serverSecrets.hands,
          nextTransit,
          serverSecrets.transitTrueCritter
        ),
      };
    }

    if (action.type === "PASS_ONWARD" && phase === "respond_offer" && publicState.inTransit) {
      const transit = publicState.inTransit;
      if (actorId !== transit.toId && ctx.mode !== "local" && !isHost) return current;
      if (!transit.targetHasPeeked) return current;

      const nextTargetId =
        typeof action.payload?.targetId === "string" ? action.payload.targetId : "";
      const nextClaim = action.payload?.claim as CritterType;

      if (
        !CRITTER_LIST.includes(nextClaim) ||
        !publicState.turnOrder.includes(nextTargetId) ||
        nextTargetId === transit.toId ||
        transit.seenByIds.includes(nextTargetId)
      ) {
        return current;
      }

      const nextTransit: CockroachTransit = {
        fromId: transit.toId,
        toId: nextTargetId,
        claimedCritter: nextClaim,
        seenByIds: [...transit.seenByIds, transit.toId],
        targetHasPeeked: false,
      };

      const fromName =
        ctx.players.find((p) => p.id === transit.toId)?.nickname ?? "Player";
      const toName =
        ctx.players.find((p) => p.id === nextTargetId)?.nickname ?? "Player";

      return {
        ...current,
        publicState: {
          ...publicState,
          activePlayerId: nextTargetId,
          inTransit: nextTransit,
          lastEvent: `${fromName} peeked and passed the card to ${toName} claiming: "${CRITTERS[nextClaim].name}"!`,
          turnEndsAt: computeDeadline(ctx),
        },
        privateStates: buildPrivateMap(
          publicState.turnOrder,
          serverSecrets.hands,
          nextTransit,
          serverSecrets.transitTrueCritter
        ),
      };
    }

    return current;
  },
};
