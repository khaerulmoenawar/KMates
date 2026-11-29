import {
  LUDO_SAFE_TRACK_INDICES,
  ludoProgressToTrackIndex,
  rollDie,
  type LudoSeatIndex,
} from "@/lib/engines/board";
import type { EngineStateBundle, GameAction, GameEngine, GameEngineContext, GameOutcome } from "@/types/game";

export interface LudoEventLog {
  seq: number;
  type: "roll" | "move" | "capture" | "home" | "forfeit" | "no-move" | "win";
  text: string;
}

export interface LudoMoveDetail {
  seq: number;
  playerId: string;
  tokenIndex: number;
  fromPos: number;
  toPos: number;
  captured: Array<{ playerId: string; tokenIndex: number }>;
}

export interface LudoPublicState {
  turnOrder: string[];
  seats: Record<string, LudoSeatIndex>;
  /** Each player owns 4 tokens: -1 = yard, 0..50 = outer track, 51..55 = home stretch, 56 = finished */
  tokens: Record<string, [number, number, number, number]>;
  currentTurnIndex: number;
  step: "roll" | "move";
  diceValue: number | null;
  consecutiveSixes: number;
  legalTokenIndices: number[];
  lastEvent: LudoEventLog;
  lastMoveDetail: LudoMoveDetail | null;
  winnerId: string | null;
  turnEndsAt: number | null;
}

type LudoBundle = EngineStateBundle<
  LudoPublicState,
  Record<string, never>,
  Record<string, never>
>;

function assignSeats(playerIds: readonly string[]): Record<string, LudoSeatIndex> {
  const layout: LudoSeatIndex[] =
    playerIds.length === 2 ? [0, 2] : [0, 1, 2, 3];
  const seats: Record<string, LudoSeatIndex> = {};
  playerIds.slice(0, 4).forEach((id, i) => {
    seats[id] = layout[i];
  });
  return seats;
}

function getLegalTokens(tokenPositions: readonly number[], dice: number): number[] {
  const legal: number[] = [];
  tokenPositions.forEach((pos, idx) => {
    if (pos === -1 && dice === 6) {
      legal.push(idx);
    } else if (pos >= 0 && pos < 56 && pos + dice <= 56) {
      legal.push(idx);
    }
  });
  return legal;
}

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function nextPlayerIndex(state: LudoPublicState): number {
  return (state.currentTurnIndex + 1) % state.turnOrder.length;
}

function applyTokenMove(
  current: LudoBundle,
  activeId: string,
  tokenIndex: number,
  ctx: GameEngineContext
): LudoBundle {
  const { publicState } = current;
  const dice = publicState.diceValue;
  if (dice === null || !publicState.legalTokenIndices.includes(tokenIndex)) {
    return current;
  }

  const activeSeat = publicState.seats[activeId];
  const activeName = ctx.players.find((p) => p.id === activeId)?.nickname ?? "Player";
  const currentTokens = [...publicState.tokens[activeId]] as [number, number, number, number];
  const oldPos = currentTokens[tokenIndex];
  const newPos = oldPos === -1 ? 0 : oldPos + dice;
  currentTokens[tokenIndex] = newPos;

  const nextTokens: Record<string, [number, number, number, number]> = {
    ...publicState.tokens,
    [activeId]: currentTokens,
  };

  let capturedNames: string[] = [];
  const capturedTokens: Array<{ playerId: string; tokenIndex: number }> = [];

  // Check captures on outer track (0..50) when destination is NOT a safe square
  if (newPos >= 0 && newPos <= 50) {
    const destTrackIdx = ludoProgressToTrackIndex(activeSeat, newPos)!;
    if (!LUDO_SAFE_TRACK_INDICES.has(destTrackIdx)) {
      for (const oppId of publicState.turnOrder) {
        if (oppId === activeId) continue;
        const oppSeat = publicState.seats[oppId];
        const oppTokens = [...nextTokens[oppId]] as [number, number, number, number];
        let modified = false;

        for (let i = 0; i < 4; i++) {
          const oppPos = oppTokens[i];
          if (oppPos >= 0 && oppPos <= 50) {
            const oppTrackIdx = ludoProgressToTrackIndex(oppSeat, oppPos);
            if (oppTrackIdx === destTrackIdx) {
              oppTokens[i] = -1;
              modified = true;
              capturedTokens.push({ playerId: oppId, tokenIndex: i });
              const oppName = ctx.players.find((p) => p.id === oppId)?.nickname ?? "Opponent";
              capturedNames.push(oppName);
            }
          }
        }

        if (modified) {
          nextTokens[oppId] = oppTokens;
        }
      }
    }
  }

  capturedNames = Array.from(new Set(capturedNames));
  const finishedNow = newPos === 56;
  const allFinished = currentTokens.every((p) => p === 56);
  const seq = publicState.lastEvent.seq + 1;
  const moveDetail: LudoMoveDetail = {
    seq,
    playerId: activeId,
    tokenIndex,
    fromPos: oldPos,
    toPos: newPos,
    captured: capturedTokens,
  };

  if (allFinished) {
    const outcome: GameOutcome = {
      headline: `${activeName} Claims the Ludo Crown!`,
      subheadline: "All 4 tokens safely marched into the center home.",
      winnerIds: [activeId],
      scoreDeltas: { [activeId]: 3 },
      highlights: [{ label: "Turns Played", value: String(seq) }],
    };

    return {
      phase: "gameover",
      publicState: {
        ...publicState,
        tokens: nextTokens,
        step: "roll",
        legalTokenIndices: [],
        lastMoveDetail: moveDetail,
        winnerId: activeId,
        turnEndsAt: null,
        lastEvent: {
          seq,
          type: "win",
          text: `${activeName} brought all 4 tokens home to win!`,
        },
      },
      privateStates: {},
      serverSecrets: {},
      outcome,
    };
  }

  const earnedBonusTurn = dice === 6 || capturedNames.length > 0 || finishedNow;
  let eventType: LudoEventLog["type"] = "move";
  let text =
    oldPos === -1
      ? `${activeName} deployed token #${tokenIndex + 1} onto the start tile!`
      : `${activeName} moved token #${tokenIndex + 1} forward ${dice}.`;

  if (capturedNames.length > 0) {
    eventType = "capture";
    text = `${activeName} captured ${capturedNames.join(" & ")}! Bonus roll!`;
  } else if (finishedNow) {
    eventType = "home";
    text = `${activeName} brought token #${tokenIndex + 1} into the Crown! Bonus roll!`;
  } else if (dice === 6) {
    text += " Rolled 6 — bonus roll!";
  }

  return {
    ...current,
    publicState: {
      ...publicState,
      tokens: nextTokens,
      currentTurnIndex: earnedBonusTurn
        ? publicState.currentTurnIndex
        : nextPlayerIndex(publicState),
      step: "roll",
      legalTokenIndices: [],
      consecutiveSixes: dice === 6 ? publicState.consecutiveSixes : 0,
      lastEvent: { seq, type: eventType, text },
      lastMoveDetail: moveDetail,
      turnEndsAt: computeDeadline(ctx),
    },
  };
}

export const ludoEngine: GameEngine<
  LudoPublicState,
  Record<string, never>,
  Record<string, never>
> = {
  id: "ludo",

  init(ctx) {
    const turnOrder = ctx.players.slice(0, 4).map((p) => p.id);
    const seats = assignSeats(turnOrder);
    const tokens: Record<string, [number, number, number, number]> = {};
    for (const id of turnOrder) {
      tokens[id] = [-1, -1, -1, -1];
    }

    const firstName = ctx.players.find((p) => p.id === turnOrder[0])?.nickname ?? "Player 1";

    return {
      phase: "playing",
      publicState: {
        turnOrder,
        seats,
        tokens,
        currentTurnIndex: 0,
        step: "roll",
        diceValue: null,
        consecutiveSixes: 0,
        legalTokenIndices: [],
        lastEvent: {
          seq: 1,
          type: "roll",
          text: `${firstName} rolls first. Roll a 6 to deploy your first token!`,
        },
        lastMoveDetail: null,
        winnerId: null,
        turnEndsAt: computeDeadline(ctx),
      },
      privateStates: {},
      serverSecrets: {},
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx): LudoBundle {
    if (current.phase !== "playing") return current;
    const { publicState } = current;
    const activeId = publicState.turnOrder[publicState.currentTurnIndex];
    const activePlayer = ctx.players.find((p) => p.id === activeId);
    const activeName = activePlayer?.nickname ?? "Player";
    const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;

    if (
      actorId !== activeId &&
      ctx.mode !== "local" &&
      !(activePlayer?.isBot && isHost)
    ) {
      return current;
    }

    if (action.type === "ROLL_DICE") {
      if (publicState.step !== "roll") return current;
      const dice = rollDie(6);
      const nextSixes = dice === 6 ? publicState.consecutiveSixes + 1 : 0;
      const seq = publicState.lastEvent.seq + 1;

      // Authentic triple-6 rule: rolling three 6s in a row forfeits the turn
      if (nextSixes >= 3) {
        return {
          ...current,
          publicState: {
            ...publicState,
            diceValue: dice,
            consecutiveSixes: 0,
            currentTurnIndex: nextPlayerIndex(publicState),
            step: "roll",
            legalTokenIndices: [],
            lastEvent: {
              seq,
              type: "forfeit",
              text: `${activeName} rolled three 6s in a row! Turn forfeited.`,
            },
            turnEndsAt: computeDeadline(ctx),
          },
        };
      }

      const legal = getLegalTokens(publicState.tokens[activeId], dice);
      if (legal.length === 0) {
        return {
          ...current,
          publicState: {
            ...publicState,
            diceValue: dice,
            consecutiveSixes: 0,
            currentTurnIndex: nextPlayerIndex(publicState),
            step: "roll",
            legalTokenIndices: [],
            lastEvent: {
              seq,
              type: "no-move",
              text: `${activeName} rolled ${dice} — no legal moves available.`,
            },
            turnEndsAt: computeDeadline(ctx),
          },
        };
      }

      return {
        ...current,
        publicState: {
          ...publicState,
          diceValue: dice,
          consecutiveSixes: nextSixes,
          step: "move",
          legalTokenIndices: legal,
          lastEvent: {
            seq,
            type: "roll",
            text: `${activeName} rolled ${dice}! Choose a glowing token to move.`,
          },
        },
      };
    }

    if (action.type === "MOVE_TOKEN") {
      if (publicState.step !== "move") return current;
      const tokenIndex =
        typeof action.payload?.tokenIndex === "number" ? action.payload.tokenIndex : -1;
      return applyTokenMove(current, activeId, tokenIndex, ctx);
    }

    return current;
  },

  getBotAction(current, botId) {
    if (current.phase !== "playing") return null;
    const { publicState } = current;
    const activeId = publicState.turnOrder[publicState.currentTurnIndex];
    if (activeId !== botId) return null;

    if (publicState.step === "roll") {
      return { type: "ROLL_DICE" };
    }

    const dice = publicState.diceValue ?? 1;
    const seat = publicState.seats[botId];
    const myTokens = publicState.tokens[botId];
    let bestIndex = publicState.legalTokenIndices[0];
    let bestScore = -Infinity;

    for (const idx of publicState.legalTokenIndices) {
      const oldPos = myTokens[idx];
      const newPos = oldPos === -1 ? 0 : oldPos + dice;
      let score = newPos;

      if (newPos === 56) score += 1000;
      if (oldPos === -1) score += 260;
      if (newPos >= 51 && oldPos < 51) score += 320;

      if (newPos >= 0 && newPos <= 50) {
        const destTrack = ludoProgressToTrackIndex(seat, newPos)!;
        if (LUDO_SAFE_TRACK_INDICES.has(destTrack)) {
          score += 180;
        } else {
          // Check whether this move captures an opponent token
          for (const oppId of publicState.turnOrder) {
            if (oppId === botId) continue;
            const oppSeat = publicState.seats[oppId];
            for (const oppPos of publicState.tokens[oppId]) {
              if (oppPos >= 0 && oppPos <= 50) {
                if (ludoProgressToTrackIndex(oppSeat, oppPos) === destTrack) {
                  score += 650;
                }
              }
            }
          }
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestIndex = idx;
      }
    }

    return { type: "MOVE_TOKEN", payload: { tokenIndex: bestIndex } };
  },
};
