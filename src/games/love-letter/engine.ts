import { shuffleArray } from "@/lib/engines/roles";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";

export type LoveLetterCardId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface LoveLetterCardMeta {
  id: LoveLetterCardId;
  name: string;
  nameId: string;
  copies: number;
  summary: string;
  summaryId: string;
  needsTarget: boolean;
  canTargetSelf: boolean;
  needsGuessRank: boolean;
}

export const LOVE_LETTER_CARDS: Record<LoveLetterCardId, LoveLetterCardMeta> = {
  1: {
    id: 1,
    name: "Guard",
    nameId: "Penjaga",
    copies: 5,
    summary: "Pick a player & guess a non-Guard card (2–8) to knock them out.",
    summaryId: "Pilih lawan & tebak kartu (2–8) untuk langsung mengeliminasinya.",
    needsTarget: true,
    canTargetSelf: false,
    needsGuessRank: true,
  },
  2: {
    id: 2,
    name: "Priest",
    nameId: "Pendeta",
    copies: 2,
    summary: "Privately peek at another player's secret card.",
    summaryId: "Intip kartu rahasia milik satu lawan secara pribadi.",
    needsTarget: true,
    canTargetSelf: false,
    needsGuessRank: false,
  },
  3: {
    id: 3,
    name: "Baron",
    nameId: "Baron",
    copies: 2,
    summary: "Compare hands privately with a rival; the lower rank is eliminated!",
    summaryId: "Bandingkan kartu secara rahasia; peringkat lebih rendah tersingkir!",
    needsTarget: true,
    canTargetSelf: false,
    needsGuessRank: false,
  },
  4: {
    id: 4,
    name: "Handmaid",
    nameId: "Dayang",
    copies: 2,
    summary: "Immune to all enemy card effects until your next turn.",
    summaryId: "Kebal dari semua efek kartu lawan hingga giliranmu berikutnya.",
    needsTarget: false,
    canTargetSelf: false,
    needsGuessRank: false,
  },
  5: {
    id: 5,
    name: "Prince",
    nameId: "Pangeran",
    copies: 2,
    summary: "Force any player (even yourself) to discard their card and draw fresh.",
    summaryId: "Paksa siapa saja (termasuk dirimu) membuang kartunya dan ambil baru.",
    needsTarget: true,
    canTargetSelf: true,
    needsGuessRank: false,
  },
  6: {
    id: 6,
    name: "King",
    nameId: "Raja",
    copies: 1,
    summary: "Trade your remaining secret card with another player.",
    summaryId: "Tukar kartu rahasiamu dengan satu pemain lain.",
    needsTarget: true,
    canTargetSelf: false,
    needsGuessRank: false,
  },
  7: {
    id: 7,
    name: "Countess",
    nameId: "Countess",
    copies: 1,
    summary: "Must be played immediately if paired with King (6) or Prince (5).",
    summaryId: "Wajib dimainkan jika sedang memegang Raja (6) atau Pangeran (5).",
    needsTarget: false,
    canTargetSelf: false,
    needsGuessRank: false,
  },
  8: {
    id: 8,
    name: "Princess",
    nameId: "Putri",
    copies: 1,
    summary: "Highest card (8). If you ever discard her, you are eliminated!",
    summaryId: "Kartu tertinggi (8). Jika sampai dibuang, kamu langsung gugur!",
    needsTarget: false,
    canTargetSelf: false,
    needsGuessRank: false,
  },
};

export interface LoveLetterPublicState {
  round: number;
  tokensToWin: number;
  tokens: Record<string, number>;
  turnOrder: string[];
  aliveIds: string[];
  protectedIds: string[];
  currentTurnIndex: number;
  deckCount: number;
  discardsByPlayer: Record<string, LoveLetterCardId[]>;
  lastActionText: string;
  actionLog: string[];
  roundWinnerId: string | null;
  roundRevealHands: Record<string, LoveLetterCardId> | null;
  turnEndsAt: number | null;
}

export interface LoveLetterPrivateState {
  hand: LoveLetterCardId[];
  /** Only populated for the player who played Priest (2) or Baron (3) */
  peekedNote: string | null;
}

export interface LoveLetterServerSecrets {
  deck: LoveLetterCardId[];
  burnCard: LoveLetterCardId;
  hands: Record<string, LoveLetterCardId[]>;
  peekNotes: Record<string, string | null>;
}

type LoveLetterBundle = EngineStateBundle<
  LoveLetterPublicState,
  LoveLetterPrivateState,
  LoveLetterServerSecrets
>;

function buildCourtDeck(): LoveLetterCardId[] {
  const deck: LoveLetterCardId[] = [];
  for (const meta of Object.values(LOVE_LETTER_CARDS)) {
    for (let i = 0; i < meta.copies; i++) {
      deck.push(meta.id);
    }
  }
  return shuffleArray(deck);
}

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function buildPrivateMap(
  playerIds: readonly string[],
  hands: Record<string, LoveLetterCardId[]>,
  peekNotes: Record<string, string | null>
): Record<string, LoveLetterPrivateState> {
  const map: Record<string, LoveLetterPrivateState> = {};
  for (const id of playerIds) {
    map[id] = {
      hand: [...(hands[id] ?? [])],
      peekedNote: peekNotes[id] ?? null,
    };
  }
  return map;
}

function dealNewRound(
  turnOrder: string[],
  tokens: Record<string, number>,
  tokensToWin: number,
  round: number,
  startingIndex: number,
  ctx: GameEngineContext
): LoveLetterBundle {
  const deck = buildCourtDeck();
  const burnCard = deck.pop()!;
  const hands: Record<string, LoveLetterCardId[]> = {};
  const discardsByPlayer: Record<string, LoveLetterCardId[]> = {};
  const peekNotes: Record<string, string | null> = {};

  for (const id of turnOrder) {
    hands[id] = [deck.pop()!];
    discardsByPlayer[id] = [];
    peekNotes[id] = null;
  }

  // Active starter immediately draws their 2nd card to begin their turn!
  const starterId = turnOrder[startingIndex % turnOrder.length];
  if (deck.length > 0) {
    hands[starterId].push(deck.pop()!);
  }

  const starterName =
    ctx.players.find((p) => p.id === starterId)?.nickname ?? "Player 1";

  return {
    phase: "playing",
    publicState: {
      round,
      tokensToWin,
      tokens,
      turnOrder,
      aliveIds: [...turnOrder],
      protectedIds: [],
      currentTurnIndex: startingIndex % turnOrder.length,
      deckCount: deck.length,
      discardsByPlayer,
      lastActionText: `Round ${round} dealt! ${starterName} drew a card and plays first.`,
      actionLog: [`Round ${round} begins — ${starterName}'s turn.`],
      roundWinnerId: null,
      roundRevealHands: null,
      turnEndsAt: computeDeadline(ctx),
    },
    privateStates: buildPrivateMap(turnOrder, hands, peekNotes),
    serverSecrets: {
      deck,
      burnCard,
      hands,
      peekNotes,
    },
    outcome: null,
  };
}

function concludeRound(
  publicState: LoveLetterPublicState,
  secrets: LoveLetterServerSecrets,
  ctx: GameEngineContext,
  summaryText: string
): LoveLetterBundle {
  const revealHands: Record<string, LoveLetterCardId> = {};
  let bestId = publicState.aliveIds[0] ?? publicState.turnOrder[0];
  let bestRank = -1;
  let bestDiscardSum = -1;

  for (const id of publicState.aliveIds) {
    const card = secrets.hands[id]?.[0] ?? 1;
    revealHands[id] = card;
    const discardSum = (publicState.discardsByPlayer[id] ?? []).reduce(
      (acc, c) => acc + c,
      0
    );
    if (card > bestRank || (card === bestRank && discardSum > bestDiscardSum)) {
      bestRank = card;
      bestDiscardSum = discardSum;
      bestId = id;
    }
  }

  const winnerName = ctx.players.find((p) => p.id === bestId)?.nickname ?? "Player";
  const nextTokens = {
    ...publicState.tokens,
    [bestId]: (publicState.tokens[bestId] ?? 0) + 1,
  };

  const reachedTarget =
    ctx.settings.winCondition !== "fixed_rounds" &&
    nextTokens[bestId] >= publicState.tokensToWin;
  const reachedMaxRounds =
    ctx.settings.winCondition === "fixed_rounds" &&
    publicState.round >= Math.max(1, ctx.settings.roundCount || 5);

  if (reachedTarget || reachedMaxRounds) {
    const topScore = Math.max(...Object.values(nextTokens));
    const matchWinners = publicState.turnOrder.filter(
      (id) => (nextTokens[id] ?? 0) === topScore
    );
    const championNames = matchWinners
      .map((id) => ctx.players.find((p) => p.id === id)?.nickname ?? "Player")
      .join(" & ");
    const scoreDeltas: Record<string, number> = {};
    for (const id of matchWinners) scoreDeltas[id] = 3;

    const outcome: GameOutcome = {
      headline: `${championNames} Wins the Royal Court!`,
      subheadline: `Finished with ${topScore} Favor Tokens across ${publicState.round} rounds.`,
      winnerIds: matchWinners,
      scoreDeltas,
      highlights: [
        { label: "Final Winning Card", value: `${LOVE_LETTER_CARDS[bestRank as LoveLetterCardId]?.name ?? bestRank} (${bestRank})` },
        { label: "Rounds Played", value: String(publicState.round) },
      ],
    };

    return {
      phase: "gameover",
      publicState: {
        ...publicState,
        tokens: nextTokens,
        lastActionText: `${summaryText} ${championNames} claims the Royal Court!`,
        roundWinnerId: bestId,
        roundRevealHands: revealHands,
        turnEndsAt: null,
      },
      privateStates: buildPrivateMap(publicState.turnOrder, secrets.hands, secrets.peekNotes),
      serverSecrets: secrets,
      outcome,
    };
  }

  return {
    phase: "round_result",
    publicState: {
      ...publicState,
      tokens: nextTokens,
      lastActionText: `${summaryText} ${winnerName} wins Round ${publicState.round} (+1 Token)!`,
      actionLog: [
        `${winnerName} won Round ${publicState.round} with ${LOVE_LETTER_CARDS[bestRank as LoveLetterCardId]?.name ?? bestRank} (${bestRank})!`,
        ...publicState.actionLog,
      ].slice(0, 10),
      roundWinnerId: bestId,
      roundRevealHands: revealHands,
      turnEndsAt: null,
    },
    privateStates: buildPrivateMap(publicState.turnOrder, secrets.hands, secrets.peekNotes),
    serverSecrets: secrets,
    outcome: null,
  };
}

export function mustPlayCountess(hand: readonly LoveLetterCardId[]): boolean {
  return hand.includes(7) && (hand.includes(6) || hand.includes(5));
}

export const loveLetterEngine: GameEngine<
  LoveLetterPublicState,
  LoveLetterPrivateState,
  LoveLetterServerSecrets
> = {
  id: "love-letter",

  init(ctx) {
    const turnOrder = shuffleArray(ctx.players.slice(0, 6).map((p) => p.id));
    const tokens: Record<string, number> = {};
    for (const id of turnOrder) tokens[id] = 0;
    const defaultTokens = turnOrder.length <= 2 ? 3 : 2;
    const tokensToWin =
      ctx.settings.winCondition === "target_score"
        ? Math.max(2, Math.min(7, ctx.settings.targetScore || defaultTokens))
        : Math.max(1, ctx.settings.roundCount || 5);
    return dealNewRound(turnOrder, tokens, tokensToWin, 1, 0, ctx);
  },

  reduce(current, action: GameAction, actorId, ctx) {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;

    if (action.type === "NEXT_ROUND" && phase === "round_result") {
      const winnerIdx = publicState.roundWinnerId
        ? Math.max(0, publicState.turnOrder.indexOf(publicState.roundWinnerId))
        : 0;
      return dealNewRound(
        publicState.turnOrder,
        publicState.tokens,
        publicState.tokensToWin,
        publicState.round + 1,
        winnerIdx,
        ctx
      );
    }

    if (phase !== "playing" || action.type !== "PLAY_CARD") {
      return current;
    }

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

    const activeHand = [...(serverSecrets.hands[activeId] ?? [])];
    const cardId = Number(action.payload?.cardId) as LoveLetterCardId;
    const cardIdx = activeHand.indexOf(cardId);
    if (cardIdx === -1) return current;

    // Enforce authentic Countess rule: if holding Countess + (King or Prince), must play Countess
    if (mustPlayCountess(activeHand) && cardId !== 7) {
      return current;
    }

    const nextDeck = [...serverSecrets.deck];
    const nextHands: Record<string, LoveLetterCardId[]> = {};
    for (const [k, v] of Object.entries(serverSecrets.hands)) {
      nextHands[k] = [...v];
    }
    const nextPeekNotes: Record<string, string | null> = { ...serverSecrets.peekNotes };
    nextPeekNotes[activeId] = null;

    // Remove played card from active player's hand & record discard
    activeHand.splice(cardIdx, 1);
    nextHands[activeId] = activeHand;

    const nextDiscards: Record<string, LoveLetterCardId[]> = {};
    for (const [k, v] of Object.entries(publicState.discardsByPlayer)) {
      nextDiscards[k] = [...v];
    }
    nextDiscards[activeId] = [...(nextDiscards[activeId] ?? []), cardId];

    let nextAlive = [...publicState.aliveIds];
    let nextProtected = publicState.protectedIds.filter((id) => id !== activeId);

    const actorName = activePlayer?.nickname ?? "Player";
    const meta = LOVE_LETTER_CARDS[cardId];
    let eventText = `${actorName} played ${meta.name} (${cardId}).`;

    const rawTargetId =
      typeof action.payload?.targetId === "string" ? action.payload.targetId : "";
    const validEnemyTargets = nextAlive.filter(
      (id) => id !== activeId && !nextProtected.includes(id)
    );
    const targetPlayer = ctx.players.find((p) => p.id === rawTargetId);
    const targetName = targetPlayer?.nickname ?? "Opponent";

    const eliminate = (victimId: string) => {
      nextAlive = nextAlive.filter((id) => id !== victimId);
      const dropped = nextHands[victimId]?.pop();
      if (dropped) {
        nextDiscards[victimId] = [...(nextDiscards[victimId] ?? []), dropped];
      }
    };

    switch (cardId) {
      case 8: {
        // Discarding Princess immediately eliminates you
        eliminate(activeId);
        eventText = `${actorName} discarded Princess (8) and was eliminated!`;
        break;
      }
      case 7: {
        eventText = `${actorName} played Countess (7).`;
        break;
      }
      case 4: {
        nextProtected = [...nextProtected, activeId];
        eventText = `${actorName} played Handmaid (4) — immune until next turn!`;
        break;
      }
      case 1: {
        // Guard: guess rank 2..8
        const guessRank = Number(action.payload?.guessRank) as LoveLetterCardId;
        if (
          validEnemyTargets.includes(rawTargetId) &&
          guessRank >= 2 &&
          guessRank <= 8
        ) {
          const targetCard = nextHands[rawTargetId]?.[0];
          const guessName = LOVE_LETTER_CARDS[guessRank]?.name ?? String(guessRank);
          if (targetCard === guessRank) {
            eliminate(rawTargetId);
            eventText = `${actorName} played Guard on ${targetName} guessing ${guessName} (${guessRank}) — DIRECT HIT! ${targetName} is out!`;
          } else {
            eventText = `${actorName} played Guard on ${targetName} guessing ${guessName} (${guessRank}) — missed.`;
          }
        } else {
          eventText = `${actorName} played Guard (1) — no unprotected target.`;
        }
        break;
      }
      case 2: {
        // Priest: private peek
        if (validEnemyTargets.includes(rawTargetId)) {
          const targetCard = nextHands[rawTargetId]?.[0];
          const cardLabel = targetCard
            ? `${LOVE_LETTER_CARDS[targetCard].name} (${targetCard})`
            : "Unknown";
          nextPeekNotes[activeId] = `${targetName} holds ${cardLabel}`;
          eventText = `${actorName} played Priest (2) and privately peeked at ${targetName}'s card.`;
        } else {
          eventText = `${actorName} played Priest (2) — all rivals protected.`;
        }
        break;
      }
      case 3: {
        // Baron: secret hand compare
        if (validEnemyTargets.includes(rawTargetId)) {
          const myCard = nextHands[activeId]?.[0] ?? 1;
          const oppCard = nextHands[rawTargetId]?.[0] ?? 1;
          if (myCard > oppCard) {
            eliminate(rawTargetId);
            eventText = `${actorName} challenged ${targetName} with Baron (3) — ${targetName} held a lower card and is out!`;
          } else if (oppCard > myCard) {
            eliminate(activeId);
            eventText = `${actorName} challenged ${targetName} with Baron (3) — ${actorName} held a lower card and is out!`;
          } else {
            eventText = `${actorName} challenged ${targetName} with Baron (3) — equal ranks, tie!`;
          }
        } else {
          eventText = `${actorName} played Baron (3) — no unprotected rival.`;
        }
        break;
      }
      case 5: {
        // Prince: target any unprotected alive player (or self)
        const targetValid =
          rawTargetId === activeId || validEnemyTargets.includes(rawTargetId);
        const chosenId = targetValid ? rawTargetId : activeId;
        const chosenName =
          ctx.players.find((p) => p.id === chosenId)?.nickname ?? "Player";
        const discarded = nextHands[chosenId]?.pop();
        if (discarded) {
          nextDiscards[chosenId] = [...(nextDiscards[chosenId] ?? []), discarded];
        }
        if (discarded === 8) {
          eliminate(chosenId);
          eventText = `${actorName} forced ${chosenName} to discard Princess (8) — ${chosenName} is eliminated!`;
        } else {
          const replacement = nextDeck.length > 0 ? nextDeck.pop()! : serverSecrets.burnCard;
          nextHands[chosenId] = [replacement];
          eventText = `${actorName} played Prince (5) on ${chosenName} (discarded ${discarded ? LOVE_LETTER_CARDS[discarded].name : "card"} & drew new).`;
        }
        break;
      }
      case 6: {
        // King: swap hands
        if (validEnemyTargets.includes(rawTargetId)) {
          const myRemaining = nextHands[activeId]?.[0];
          const oppRemaining = nextHands[rawTargetId]?.[0];
          if (myRemaining && oppRemaining) {
            nextHands[activeId] = [oppRemaining];
            nextHands[rawTargetId] = [myRemaining];
            eventText = `${actorName} played King (6) and swapped hands with ${targetName}!`;
          }
        } else {
          eventText = `${actorName} played King (6) — no unprotected rival to swap with.`;
        }
        break;
      }
    }

    const updatedPublic: LoveLetterPublicState = {
      ...publicState,
      aliveIds: nextAlive,
      protectedIds: nextProtected,
      deckCount: nextDeck.length,
      discardsByPlayer: nextDiscards,
      lastActionText: eventText,
      actionLog: [eventText, ...publicState.actionLog].slice(0, 10),
    };

    const updatedSecrets: LoveLetterServerSecrets = {
      ...serverSecrets,
      deck: nextDeck,
      hands: nextHands,
      peekNotes: nextPeekNotes,
    };

    // Round ends if only 1 player remains OR the draw deck is empty
    if (nextAlive.length <= 1 || nextDeck.length === 0) {
      return concludeRound(updatedPublic, updatedSecrets, ctx, eventText);
    }

    // Advance to next alive player & deal them 1 card
    let nextTurnIdx = publicState.currentTurnIndex;
    for (let step = 1; step <= publicState.turnOrder.length; step++) {
      const candidateIdx = (publicState.currentTurnIndex + step) % publicState.turnOrder.length;
      if (nextAlive.includes(publicState.turnOrder[candidateIdx])) {
        nextTurnIdx = candidateIdx;
        break;
      }
    }

    const nextActiveId = publicState.turnOrder[nextTurnIdx];
    nextProtected = nextProtected.filter((id) => id !== nextActiveId);
    const drawnCard = nextDeck.pop();
    if (drawnCard) {
      nextHands[nextActiveId] = [...(nextHands[nextActiveId] ?? []), drawnCard];
    }

    return {
      ...current,
      publicState: {
        ...updatedPublic,
        protectedIds: nextProtected,
        currentTurnIndex: nextTurnIdx,
        deckCount: nextDeck.length,
        turnEndsAt: computeDeadline(ctx),
      },
      privateStates: buildPrivateMap(publicState.turnOrder, nextHands, nextPeekNotes),
      serverSecrets: {
        ...updatedSecrets,
        deck: nextDeck,
        hands: nextHands,
      },
    };
  },

  getBotAction(current, botId) {
    if (current.phase === "round_result") return null;
    if (current.phase !== "playing") return null;
    const { publicState, serverSecrets } = current;
    const activeId = publicState.turnOrder[publicState.currentTurnIndex];
    if (activeId !== botId) return null;

    const hand = serverSecrets.hands[botId] ?? [];
    if (hand.length === 0) return null;

    const enemies = publicState.aliveIds.filter(
      (id) => id !== botId && !publicState.protectedIds.includes(id)
    );
    const targetId = enemies[0] ?? botId;

    // Obey Countess rule
    let chosenCard: LoveLetterCardId = hand[0];
    if (mustPlayCountess(hand)) {
      chosenCard = 7;
    } else {
      // Never play Princess (8) if another option exists
      const playable = hand.filter((c) => c !== 8);
      if (playable.length > 0) {
        // Prefer Handmaid (4) or lower card to keep higher card in hand
        if (playable.includes(4)) chosenCard = 4;
        else if (playable.includes(1) && enemies.length > 0) chosenCard = 1;
        else chosenCard = [...playable].sort((a, b) => a - b)[0];
      }
    }

    const guessOptions: LoveLetterCardId[] = [2, 3, 4, 5, 6, 8];
    const guessRank = guessOptions[(publicState.actionLog.length + botId.length) % guessOptions.length];

    return {
      type: "PLAY_CARD",
      payload: {
        cardId: chosenCard,
        targetId: chosenCard === 5 && enemies.length === 0 ? botId : targetId,
        guessRank,
      },
    };
  },
};
