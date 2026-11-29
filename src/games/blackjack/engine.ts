import { shuffleArray } from "@/lib/engines/roles";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";

export type CardSuit = "S" | "H" | "D" | "C";
export type CardRank =
  | "A"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "10"
  | "J"
  | "Q"
  | "K";

export interface PlayingCard {
  rank: CardRank;
  suit: CardSuit;
}

export interface BlackjackPlayerSeat {
  playerId: string;
  bankroll: number;
  bet: number;
  betLocked: boolean;
  cards: PlayingCard[];
  total: number;
  isSoft: boolean;
  status: "betting" | "playing" | "stood" | "busted" | "blackjack";
  resultLabel: string | null;
  payoutDelta: number;
}

export interface BlackjackPublicState {
  handNumber: number;
  maxHands: number;
  playerOrder: string[];
  seats: Record<string, BlackjackPlayerSeat>;
  activeSeatIndex: number;
  /** While player turns run, ONLY dealer's face-up card is published here (hole card stays in serverSecrets!) */
  dealerVisibleCards: PlayingCard[];
  dealerHoleHidden: boolean;
  dealerTotal: number;
  notice: string;
  turnEndsAt: number | null;
}

export interface BlackjackServerSecrets {
  shoe: PlayingCard[];
  dealerCards: PlayingCard[];
}

type BlackjackBundle = EngineStateBundle<
  BlackjackPublicState,
  Record<string, never>,
  BlackjackServerSecrets
>;

const SUITS: CardSuit[] = ["S", "H", "D", "C"];
const RANKS: CardRank[] = [
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
];

function createShoe(deckCount = 4): PlayingCard[] {
  const cards: PlayingCard[] = [];
  for (let d = 0; d < deckCount; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push({ rank, suit });
      }
    }
  }
  return shuffleArray(cards);
}

export function evaluateBlackjackHand(cards: readonly PlayingCard[]): {
  total: number;
  isSoft: boolean;
  isBlackjack: boolean;
} {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    if (card.rank === "A") {
      total += 11;
      aces += 1;
    } else if (card.rank === "K" || card.rank === "Q" || card.rank === "J") {
      total += 10;
    } else {
      total += Number(card.rank);
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return {
    total,
    isSoft: aces > 0 && total <= 21,
    isBlackjack: cards.length === 2 && total === 21,
  };
}

function drawFromShoe(shoe: PlayingCard[]): { card: PlayingCard; shoe: PlayingCard[] } {
  const nextShoe = shoe.length > 12 ? [...shoe] : createShoe(4);
  const card = nextShoe.pop()!;
  return { card, shoe: nextShoe };
}

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function settleDealerAndFinishHand(
  publicState: BlackjackPublicState,
  secrets: BlackjackServerSecrets,
  ctx: GameEngineContext
): BlackjackBundle {
  let shoe = [...secrets.shoe];
  const dealerCards = [...secrets.dealerCards];

  const anyLivePlayer = publicState.playerOrder.some((id) => {
    const st = publicState.seats[id].status;
    return st === "stood" || st === "blackjack";
  });

  if (anyLivePlayer) {
    while (evaluateBlackjackHand(dealerCards).total < 17) {
      const drawn = drawFromShoe(shoe);
      shoe = drawn.shoe;
      dealerCards.push(drawn.card);
    }
  }

  const dealerEval = evaluateBlackjackHand(dealerCards);
  const nextSeats: Record<string, BlackjackPlayerSeat> = {};

  for (const id of publicState.playerOrder) {
    const seat = { ...publicState.seats[id] };
    const evalHand = evaluateBlackjackHand(seat.cards);
    let payoutDelta = 0;
    let resultLabel = "Push";

    if (seat.status === "busted") {
      payoutDelta = -seat.bet;
      resultLabel = "Bust";
    } else if (evalHand.isBlackjack && !dealerEval.isBlackjack) {
      payoutDelta = Math.round(seat.bet * 1.5);
      resultLabel = "Blackjack! (3:2)";
    } else if (dealerEval.isBlackjack && !evalHand.isBlackjack) {
      payoutDelta = -seat.bet;
      resultLabel = "Dealer Blackjack";
    } else if (dealerEval.total > 21) {
      payoutDelta = seat.bet;
      resultLabel = "Dealer Busts — Win!";
    } else if (evalHand.total > dealerEval.total) {
      payoutDelta = seat.bet;
      resultLabel = "Win!";
    } else if (evalHand.total < dealerEval.total) {
      payoutDelta = -seat.bet;
      resultLabel = "Dealer Wins";
    } else {
      payoutDelta = 0;
      resultLabel = "Push (Tie)";
    }

    seat.bankroll = Math.max(0, seat.bankroll + payoutDelta);
    seat.payoutDelta = payoutDelta;
    seat.resultLabel = resultLabel;
    nextSeats[id] = seat;
  }

  const dealerSummary =
    dealerEval.total > 21
      ? `Dealer busted at ${dealerEval.total}!`
      : `Dealer finished at ${dealerEval.total}.`;

  if (publicState.handNumber >= publicState.maxHands) {
    const sorted = [...publicState.playerOrder].sort(
      (a, b) => nextSeats[b].bankroll - nextSeats[a].bankroll
    );
    const topBankroll = nextSeats[sorted[0]].bankroll;
    const winnerIds = sorted.filter((id) => nextSeats[id].bankroll === topBankroll);
    const champNames = winnerIds
      .map((id) => ctx.players.find((p) => p.id === id)?.nickname ?? "Player")
      .join(" & ");

    const scoreDeltas: Record<string, number> = {};
    for (const id of winnerIds) scoreDeltas[id] = 2;

    const outcome: GameOutcome = {
      headline: `${champNames} Leads the Table!`,
      subheadline: `Finished all ${publicState.maxHands} hands with $${topBankroll} in chips.`,
      winnerIds,
      scoreDeltas,
      highlights: [
        { label: "Top Bankroll", value: `$${topBankroll}` },
        { label: "Dealer Final", value: String(dealerEval.total) },
      ],
    };

    return {
      phase: "gameover",
      publicState: {
        ...publicState,
        seats: nextSeats,
        dealerVisibleCards: dealerCards,
        dealerHoleHidden: false,
        dealerTotal: dealerEval.total,
        notice: dealerSummary,
        turnEndsAt: null,
      },
      privateStates: {},
      serverSecrets: { shoe, dealerCards },
      outcome,
    };
  }

  return {
    phase: "hand_result",
    publicState: {
      ...publicState,
      seats: nextSeats,
      dealerVisibleCards: dealerCards,
      dealerHoleHidden: false,
      dealerTotal: dealerEval.total,
      notice: `${dealerSummary} Ready for Hand ${publicState.handNumber + 1} of ${publicState.maxHands}.`,
      turnEndsAt: null,
    },
    privateStates: {},
    serverSecrets: { shoe, dealerCards },
    outcome: null,
  };
}

function advanceSeatOrDealer(
  publicState: BlackjackPublicState,
  secrets: BlackjackServerSecrets,
  ctx: GameEngineContext
): BlackjackBundle {
  for (let idx = publicState.activeSeatIndex; idx < publicState.playerOrder.length; idx++) {
    const id = publicState.playerOrder[idx];
    if (publicState.seats[id].status === "playing") {
      const name = ctx.players.find((p) => p.id === id)?.nickname ?? "Player";
      return {
        phase: "player_turns",
        publicState: {
          ...publicState,
          activeSeatIndex: idx,
          notice: `${name}'s turn — Hit, Stand, or Double Down!`,
          turnEndsAt: computeDeadline(ctx),
        },
        privateStates: {},
        serverSecrets: secrets,
        outcome: null,
      };
    }
  }
  return settleDealerAndFinishHand(publicState, secrets, ctx);
}

function dealHandCards(
  publicState: BlackjackPublicState,
  secrets: BlackjackServerSecrets,
  ctx: GameEngineContext
): BlackjackBundle {
  let shoe = [...secrets.shoe];
  const nextSeats: Record<string, BlackjackPlayerSeat> = {};

  for (const id of publicState.playerOrder) {
    const seat = { ...publicState.seats[id] };
    const d1 = drawFromShoe(shoe);
    shoe = d1.shoe;
    const d2 = drawFromShoe(shoe);
    shoe = d2.shoe;
    const cards = [d1.card, d2.card];
    const evalH = evaluateBlackjackHand(cards);

    seat.cards = cards;
    seat.total = evalH.total;
    seat.isSoft = evalH.isSoft;
    seat.status = evalH.isBlackjack ? "blackjack" : "playing";
    seat.resultLabel = evalH.isBlackjack ? "Natural 21!" : null;
    seat.payoutDelta = 0;
    nextSeats[id] = seat;
  }

  const dc1 = drawFromShoe(shoe);
  shoe = dc1.shoe;
  const dc2 = drawFromShoe(shoe);
  shoe = dc2.shoe;
  const dealerCards = [dc1.card, dc2.card];
  const dealerUpEval = evaluateBlackjackHand([dealerCards[0]]);

  return advanceSeatOrDealer(
    {
      ...publicState,
      seats: nextSeats,
      activeSeatIndex: 0,
      dealerVisibleCards: [dealerCards[0]],
      dealerHoleHidden: true,
      dealerTotal: dealerUpEval.total,
    },
    { shoe, dealerCards },
    ctx
  );
}

function setupBettingPhase(
  playerOrder: string[],
  bankrolls: Record<string, number>,
  handNumber: number,
  shoe: PlayingCard[],
  ctx: GameEngineContext
): BlackjackBundle {
  const seats: Record<string, BlackjackPlayerSeat> = {};
  for (const id of playerOrder) {
    const bankroll = Math.max(50, bankrolls[id] ?? 500);
    const defaultBet = Math.min(50, bankroll);
    const player = ctx.players.find((p) => p.id === id);
    seats[id] = {
      playerId: id,
      bankroll,
      bet: defaultBet,
      betLocked: Boolean(player?.isBot),
      cards: [],
      total: 0,
      isSoft: false,
      status: "betting",
      resultLabel: null,
      payoutDelta: 0,
    };
  }

  const maxHands = Math.max(1, Math.min(20, ctx.settings.roundCount || 5));

  return {
    phase: "betting",
    publicState: {
      handNumber,
      maxHands,
      playerOrder,
      seats,
      activeSeatIndex: 0,
      dealerVisibleCards: [],
      dealerHoleHidden: true,
      dealerTotal: 0,
      notice: `Hand ${handNumber} of ${maxHands} — place your chip bets and tap Deal!`,
      turnEndsAt: null,
    },
    privateStates: {},
    serverSecrets: { shoe, dealerCards: [] },
    outcome: null,
  };
}

export const blackjackEngine: GameEngine<
  BlackjackPublicState,
  Record<string, never>,
  BlackjackServerSecrets
> = {
  id: "blackjack",

  init(ctx) {
    const playerOrder = ctx.players.slice(0, 7).map((p) => p.id);
    const bankrolls: Record<string, number> = {};
    for (const id of playerOrder) bankrolls[id] = 500;
    return setupBettingPhase(playerOrder, bankrolls, 1, createShoe(4), ctx);
  },

  reduce(current, action: GameAction, actorId, ctx) {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;

    if (action.type === "NEXT_HAND" && phase === "hand_result") {
      const bankrolls: Record<string, number> = {};
      for (const id of publicState.playerOrder) {
        bankrolls[id] = publicState.seats[id].bankroll;
      }
      return setupBettingPhase(
        publicState.playerOrder,
        bankrolls,
        publicState.handNumber + 1,
        serverSecrets.shoe,
        ctx
      );
    }

    if (phase === "betting") {
      if (action.type === "SET_BET") {
        const targetId =
          ctx.mode === "local" && typeof action.payload?.playerId === "string"
            ? action.payload.playerId
            : actorId;
        const seat = publicState.seats[targetId];
        if (!seat) return current;
        const rawBet = Math.floor(Number(action.payload?.bet ?? 50));
        const clampedBet = Math.max(10, Math.min(seat.bankroll, rawBet));
        return {
          ...current,
          publicState: {
            ...publicState,
            seats: {
              ...publicState.seats,
              [targetId]: { ...seat, bet: clampedBet },
            },
          },
        };
      }

      if (action.type === "LOCK_BET") {
        const targetId =
          ctx.mode === "local" && typeof action.payload?.playerId === "string"
            ? action.payload.playerId
            : actorId;
        const seat = publicState.seats[targetId];
        if (!seat) return current;

        const nextSeats = {
          ...publicState.seats,
          [targetId]: { ...seat, betLocked: true },
        };
        const updated = { ...publicState, seats: nextSeats };
        const allLocked = publicState.playerOrder.every(
          (id) => nextSeats[id].betLocked
        );
        if (allLocked) {
          return dealHandCards(updated, serverSecrets, ctx);
        }
        return { ...current, publicState: updated };
      }

      if (action.type === "DEAL_ALL") {
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (ctx.mode !== "local" && !isHost) return current;
        const nextSeats: Record<string, BlackjackPlayerSeat> = {};
        for (const id of publicState.playerOrder) {
          nextSeats[id] = { ...publicState.seats[id], betLocked: true };
        }
        return dealHandCards({ ...publicState, seats: nextSeats }, serverSecrets, ctx);
      }

      return current;
    }

    if (phase !== "player_turns") return current;

    const activeId = publicState.playerOrder[publicState.activeSeatIndex];
    const activePlayer = ctx.players.find((p) => p.id === activeId);
    const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;

    if (
      actorId !== activeId &&
      ctx.mode !== "local" &&
      !(activePlayer?.isBot && isHost)
    ) {
      return current;
    }

    const seat = { ...publicState.seats[activeId] };
    if (seat.status !== "playing") return current;

    if (action.type === "HIT" || action.type === "DOUBLE") {
      if (action.type === "DOUBLE") {
        if (seat.cards.length !== 2 || seat.bet * 2 > seat.bankroll) {
          return current;
        }
        seat.bet = seat.bet * 2;
      }

      const drawn = drawFromShoe(serverSecrets.shoe);
      const nextCards = [...seat.cards, drawn.card];
      const evalH = evaluateBlackjackHand(nextCards);
      seat.cards = nextCards;
      seat.total = evalH.total;
      seat.isSoft = evalH.isSoft;

      if (evalH.total > 21) {
        seat.status = "busted";
      } else if (evalH.total === 21 || action.type === "DOUBLE") {
        seat.status = "stood";
      }

      const nextSeats = { ...publicState.seats, [activeId]: seat };
      const nextSecrets = { ...serverSecrets, shoe: drawn.shoe };

      if (seat.status !== "playing") {
        return advanceSeatOrDealer(
          { ...publicState, seats: nextSeats, activeSeatIndex: publicState.activeSeatIndex + 1 },
          nextSecrets,
          ctx
        );
      }

      return {
        ...current,
        publicState: {
          ...publicState,
          seats: nextSeats,
        },
        serverSecrets: nextSecrets,
      };
    }

    if (action.type === "STAND") {
      seat.status = "stood";
      return advanceSeatOrDealer(
        {
          ...publicState,
          seats: { ...publicState.seats, [activeId]: seat },
          activeSeatIndex: publicState.activeSeatIndex + 1,
        },
        serverSecrets,
        ctx
      );
    }

    return current;
  },

  getBotAction(current, botId) {
    if (current.phase !== "player_turns") return null;
    const { publicState } = current;
    const activeId = publicState.playerOrder[publicState.activeSeatIndex];
    if (activeId !== botId) return null;

    const seat = publicState.seats[botId];
    if (!seat || seat.status !== "playing") return null;

    // Basic Blackjack strategy: double on 10/11 when affordable, hit <= 16 or soft 17, stand >= 17
    if (
      seat.cards.length === 2 &&
      (seat.total === 10 || seat.total === 11) &&
      seat.bet * 2 <= seat.bankroll
    ) {
      return { type: "DOUBLE" };
    }
    if (seat.total < 17 || (seat.isSoft && seat.total === 17)) {
      return { type: "HIT" };
    }
    return { type: "STAND" };
  },
};
