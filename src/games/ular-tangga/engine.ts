import { rollDie, ULAR_TANGGA_LADDERS, ULAR_TANGGA_SNAKES } from "@/lib/engines/board";
import type { EngineStateBundle, GameAction, GameEngine, GameEngineContext, GameOutcome } from "@/types/game";

export interface UlarTanggaRollLog {
  seq: number;
  playerId: string;
  dice: number;
  from: number;
  landed: number;
  final: number;
  event: "normal" | "ladder" | "snake" | "bounce" | "win";
  bonusTurn: boolean;
  summary: string;
}

export interface UlarTanggaPublicState {
  turnOrder: string[];
  currentTurnIndex: number;
  positions: Record<string, number>;
  lastRoll: UlarTanggaRollLog | null;
  history: UlarTanggaRollLog[];
  winnerId: string | null;
  turnEndsAt: number | null;
}

type UlarTanggaBundle = EngineStateBundle<
  UlarTanggaPublicState,
  Record<string, never>,
  Record<string, never>
>;

const LADDER_MAP = new Map(ULAR_TANGGA_LADDERS.map((l) => [l.from, l.to]));
const SNAKE_MAP = new Map(ULAR_TANGGA_SNAKES.map((s) => [s.from, s.to]));

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

export const ularTanggaEngine: GameEngine<
  UlarTanggaPublicState,
  Record<string, never>,
  Record<string, never>
> = {
  id: "ular-tangga",

  init(ctx) {
    const turnOrder = ctx.players.slice(0, 6).map((p) => p.id);
    const positions: Record<string, number> = {};
    for (const id of turnOrder) {
      positions[id] = 0;
    }

    return {
      phase: "playing",
      publicState: {
        turnOrder,
        currentTurnIndex: 0,
        positions,
        lastRoll: null,
        history: [],
        winnerId: null,
        turnEndsAt: computeDeadline(ctx),
      },
      privateStates: {},
      serverSecrets: {},
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx): UlarTanggaBundle {
    if (current.phase !== "playing" || action.type !== "ROLL_DICE") {
      return current;
    }

    const { publicState } = current;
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

    const dice = rollDie(6);
    const from = publicState.positions[activeId] ?? 0;
    const rawTarget = from + dice;
    let landed = rawTarget;
    let finalPos = rawTarget;
    let event: UlarTanggaRollLog["event"] = "normal";

    if (rawTarget > 100) {
      landed = 100 - (rawTarget - 100);
      finalPos = landed;
      event = "bounce";
    }

    const ladderTop = LADDER_MAP.get(finalPos);
    const snakeTail = SNAKE_MAP.get(finalPos);

    if (ladderTop !== undefined) {
      finalPos = ladderTop;
      event = "ladder";
    } else if (snakeTail !== undefined) {
      finalPos = snakeTail;
      event = "snake";
    }

    const won = finalPos === 100;
    if (won) event = "win";

    const bonusTurn = dice === 6 && !won;
    const name = activePlayer?.nickname ?? "Player";

    let summary = `${name} rolled ${dice} and moved to #${finalPos}.`;
    if (event === "ladder") {
      summary = `${name} rolled ${dice}, hit ladder #${landed} → climbed to #${finalPos}!`;
    } else if (event === "snake") {
      summary = `${name} rolled ${dice}, bitten at #${landed} → slid down to #${finalPos}!`;
    } else if (event === "bounce") {
      summary = `${name} rolled ${dice}, overshot 100 and bounced back to #${finalPos}.`;
    } else if (event === "win") {
      summary = `${name} rolled ${dice} and reached Square 100 to win!`;
    }
    if (bonusTurn) {
      summary += " Bonus roll!";
    }

    const rollLog: UlarTanggaRollLog = {
      seq: (publicState.lastRoll?.seq ?? 0) + 1,
      playerId: activeId,
      dice,
      from,
      landed,
      final: finalPos,
      event,
      bonusTurn,
      summary,
    };

    const nextPositions = {
      ...publicState.positions,
      [activeId]: finalPos,
    };

    const nextHistory = [rollLog, ...publicState.history].slice(0, 12);

    if (won) {
      const outcome: GameOutcome = {
        headline: `${name} Reached Square 100!`,
        subheadline: "Master of ladders and dodger of snakes.",
        winnerIds: [activeId],
        scoreDeltas: { [activeId]: 2 },
        highlights: [
          { label: "Winning Roll", value: String(dice) },
          { label: "Total Turns", value: String(rollLog.seq) },
        ],
      };

      return {
        phase: "gameover",
        publicState: {
          ...publicState,
          positions: nextPositions,
          lastRoll: rollLog,
          history: nextHistory,
          winnerId: activeId,
          turnEndsAt: null,
        },
        privateStates: {},
        serverSecrets: {},
        outcome,
      };
    }

    const nextTurnIndex = bonusTurn
      ? publicState.currentTurnIndex
      : (publicState.currentTurnIndex + 1) % publicState.turnOrder.length;

    return {
      ...current,
      publicState: {
        ...publicState,
        positions: nextPositions,
        currentTurnIndex: nextTurnIndex,
        lastRoll: rollLog,
        history: nextHistory,
        turnEndsAt: computeDeadline(ctx),
      },
    };
  },

  getBotAction(current, botId) {
    if (current.phase !== "playing") return null;
    const activeId = current.publicState.turnOrder[current.publicState.currentTurnIndex];
    if (activeId !== botId) return null;
    return { type: "ROLL_DICE" };
  },
};
