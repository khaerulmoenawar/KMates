import { shuffleArray } from "@/lib/engines/roles";
import { normalizeWord, randomInt } from "@/lib/utils";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";
import { JINXO_WORDS, type JinxoWord } from "./words";

export type JinxoTeam = "amber" | "teal";

export interface JinxoRoundResult {
  targetIndex: number;
  coordLabel: string;
  activePickIndex: number;
  interceptPickIndex: number;
  outcome: "clean_signal" | "jinxed" | "missed";
  amberDelta: number;
  tealDelta: number;
  summary: string;
}

export interface JinxoPublicState {
  round: number;
  maxRounds: number;
  targetScore: number;
  teams: Record<string, JinxoTeam>;
  rosters: Record<JinxoTeam, string[]>;
  teamScores: Record<JinxoTeam, number>;
  teamCursors: Record<JinxoTeam, number>;
  activeTeam: JinxoTeam;
  clueGiverId: string;
  /** 16 words in a 4x4 grid (indices 0..15 -> A1..D4) */
  grid: JinxoWord[];
  clue: string | null;
  activeTeamLocked: boolean;
  rivalTeamLocked: boolean;
  /** Strictly null until round_result or gameover! */
  lastResult: JinxoRoundResult | null;
  notice: string;
  turnEndsAt: number | null;
}

export interface JinxoPrivateState {
  isClueGiver: boolean;
  /** Strictly visible ONLY to the active Clue-Giver during give_clues! */
  targetIndex: number | null;
  coordLabel: string | null;
}

export interface JinxoServerSecrets {
  targetIndex: number;
  activePickIndex: number | null;
  interceptPickIndex: number | null;
}

type JinxoBundle = EngineStateBundle<
  JinxoPublicState,
  JinxoPrivateState,
  JinxoServerSecrets
>;

export function indexToCoord(index: number): string {
  const row = Math.floor(index / 4);
  const col = index % 4;
  return `${["A", "B", "C", "D"][row] ?? "A"}${col + 1}`;
}

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function buildPrivateMap(
  playerIds: readonly string[],
  clueGiverId: string,
  targetIndex: number
): Record<string, JinxoPrivateState> {
  const map: Record<string, JinxoPrivateState> = {};
  const label = indexToCoord(targetIndex);
  for (const id of playerIds) {
    const isGiver = id === clueGiverId;
    map[id] = {
      isClueGiver: isGiver,
      targetIndex: isGiver ? targetIndex : null,
      coordLabel: isGiver ? label : null,
    };
  }
  return map;
}

function resolvePicks(
  publicState: JinxoPublicState,
  secrets: JinxoServerSecrets,
  ctx: GameEngineContext
): JinxoBundle {
  const target = secrets.targetIndex;
  const activePick = secrets.activePickIndex ?? 0;
  const interceptPick = secrets.interceptPickIndex ?? 0;
  const rivalTeam: JinxoTeam = publicState.activeTeam === "amber" ? "teal" : "amber";

  let outcomeType: JinxoRoundResult["outcome"] = "missed";
  let amberDelta = 0;
  let tealDelta = 0;
  let summary = "";

  const targetWord = publicState.grid[target]?.en ?? "Target";
  const coordLabel = indexToCoord(target);

  if (interceptPick === target) {
    outcomeType = "jinxed";
    if (rivalTeam === "amber") amberDelta = 2;
    else tealDelta = 2;
    summary = `JINXED! ${rivalTeam === "amber" ? "Amber" : "Teal"} intercepted ${coordLabel} (${targetWord}) for +2 pts!`;
  } else if (activePick === target) {
    outcomeType = "clean_signal";
    if (publicState.activeTeam === "amber") amberDelta = 2;
    else tealDelta = 2;
    summary = `Clean Signal! ${publicState.activeTeam === "amber" ? "Amber" : "Teal"} matched ${coordLabel} (${targetWord}) for +2 pts!`;
  } else {
    outcomeType = "missed";
    summary = `Signal Lost! Neither team locked onto ${coordLabel} (${targetWord}).`;
  }

  const nextScores: Record<JinxoTeam, number> = {
    amber: publicState.teamScores.amber + amberDelta,
    teal: publicState.teamScores.teal + tealDelta,
  };

  const roundResult: JinxoRoundResult = {
    targetIndex: target,
    coordLabel,
    activePickIndex: activePick,
    interceptPickIndex: interceptPick,
    outcome: outcomeType,
    amberDelta,
    tealDelta,
    summary,
  };

  const reachedTarget =
    nextScores.amber >= publicState.targetScore ||
    nextScores.teal >= publicState.targetScore;
  const reachedMaxRounds = publicState.round >= publicState.maxRounds;

  if (reachedTarget || reachedMaxRounds) {
    let headline = "Jinxo Dead Heat!";
    let winnerIds = ctx.players.map((p) => p.id);
    if (nextScores.amber > nextScores.teal) {
      headline = "Amber Team Wins Jinxo!";
      winnerIds = publicState.rosters.amber;
    } else if (nextScores.teal > nextScores.amber) {
      headline = "Teal Team Wins Jinxo!";
      winnerIds = publicState.rosters.teal;
    }
    const scoreDeltas: Record<string, number> = {};
    for (const id of winnerIds) scoreDeltas[id] = 2;

    const outcome: GameOutcome = {
      headline,
      subheadline: `Final Grid Score: Amber ${nextScores.amber} – Teal ${nextScores.teal}.`,
      winnerIds,
      scoreDeltas,
      highlights: [
        { label: "Amber", value: String(nextScores.amber) },
        { label: "Teal", value: String(nextScores.teal) },
        { label: "Last Target", value: `${coordLabel} • ${targetWord}` },
      ],
    };

    return {
      phase: "gameover",
      publicState: {
        ...publicState,
        teamScores: nextScores,
        activeTeamLocked: true,
        rivalTeamLocked: true,
        lastResult: roundResult,
        notice: summary,
        turnEndsAt: null,
      },
      privateStates: buildPrivateMap(
        Object.keys(publicState.teams),
        publicState.clueGiverId,
        target
      ),
      serverSecrets: secrets,
      outcome,
    };
  }

  return {
    phase: "round_result",
    publicState: {
      ...publicState,
      teamScores: nextScores,
      activeTeamLocked: true,
      rivalTeamLocked: true,
      lastResult: roundResult,
      notice: summary,
      turnEndsAt: null,
    },
    privateStates: buildPrivateMap(
      Object.keys(publicState.teams),
      publicState.clueGiverId,
      target
    ),
    serverSecrets: secrets,
    outcome: null,
  };
}

export const jinxoEngine: GameEngine<
  JinxoPublicState,
  JinxoPrivateState,
  JinxoServerSecrets
> = {
  id: "jinxo",

  init(ctx) {
    const order = shuffleArray(ctx.players.slice(0, 12).map((p) => p.id));
    const teams: Record<string, JinxoTeam> = {};
    const rosters: Record<JinxoTeam, string[]> = { amber: [], teal: [] };

    order.forEach((pid, idx) => {
      const team: JinxoTeam = idx % 2 === 0 ? "amber" : "teal";
      teams[pid] = team;
      rosters[team].push(pid);
    });

    const grid = shuffleArray([...JINXO_WORDS]).slice(0, 16);
    const targetIndex = randomInt(0, 15);
    const clueGiverId = rosters.amber[0] ?? order[0];
    const giverName =
      ctx.players.find((p) => p.id === clueGiverId)?.nickname ?? "Clue-Giver";

    const maxRounds =
      ctx.settings.winCondition === "fixed_rounds"
        ? Math.max(1, ctx.settings.roundCount || 5)
        : 20;
    const targetScore =
      ctx.settings.winCondition === "target_score"
        ? Math.max(2, ctx.settings.targetScore || 10)
        : 999;

    return {
      phase: "give_clues",
      publicState: {
        round: 1,
        maxRounds,
        targetScore,
        teams,
        rosters,
        teamScores: { amber: 0, teal: 0 },
        teamCursors: {
          amber: 1 % Math.max(1, rosters.amber.length),
          teal: 0,
        },
        activeTeam: "amber",
        clueGiverId,
        grid,
        clue: null,
        activeTeamLocked: false,
        rivalTeamLocked: false,
        lastResult: null,
        notice: `Round 1: ${giverName} (Amber) secretly inspects the target coordinate and sends a 1-word signal.`,
        turnEndsAt: computeDeadline(ctx),
      },
      privateStates: buildPrivateMap(order, clueGiverId, targetIndex),
      serverSecrets: {
        targetIndex,
        activePickIndex: null,
        interceptPickIndex: null,
      },
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx): JinxoBundle {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;

    const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;

    switch (action.type) {
      case "SUBMIT_CLUE": {
        if (phase !== "give_clues") return current;
        if (actorId !== publicState.clueGiverId && ctx.mode !== "local" && !isHost) {
          return current;
        }
        const raw =
          typeof action.payload?.clue === "string" ? action.payload.clue.trim() : "";
        const single = raw.split(/\s+/)[0]?.slice(0, 24) ?? "";
        if (!single) return current;

        const targetWord = publicState.grid[serverSecrets.targetIndex];
        const normClue = normalizeWord(single);
        const normEn = normalizeWord(targetWord.en);
        const normId = normalizeWord(targetWord.id);
        if (
          normClue &&
          (normClue === normEn ||
            normClue === normId ||
            (normClue.length >= 4 && (normEn.includes(normClue) || normId.includes(normClue))))
        ) {
          return {
            ...current,
            publicState: {
              ...publicState,
              notice: "Clue cannot directly match the secret target word — try a subtler hint!",
            },
          };
        }

        const giverName =
          ctx.players.find((p) => p.id === publicState.clueGiverId)?.nickname ??
          "Clue-Giver";
        return {
          ...current,
          phase: "race_lock",
          publicState: {
            ...publicState,
            clue: single,
            activeTeamLocked: false,
            rivalTeamLocked: false,
            notice: `${giverName} transmitted "${single.toUpperCase()}"! Active team guesses & Rival team attempts to INTERCEPT!`,
            turnEndsAt: computeDeadline(ctx),
          },
          serverSecrets: {
            ...serverSecrets,
            activePickIndex: null,
            interceptPickIndex: null,
          },
        };
      }

      case "LOCK_PICK": {
        if (phase !== "race_lock") return current;
        const cellIndex = Math.floor(Number(action.payload?.cellIndex));
        if (cellIndex < 0 || cellIndex > 15) return current;

        const sidePayload = action.payload?.side;
        const actorTeam = publicState.teams[actorId];
        const isActiveSide =
          ctx.mode === "local"
            ? sidePayload === "active"
            : actorTeam === publicState.activeTeam && actorId !== publicState.clueGiverId;
        const isRivalSide =
          ctx.mode === "local"
            ? sidePayload === "rival"
            : Boolean(actorTeam && actorTeam !== publicState.activeTeam);

        if (!isActiveSide && !isRivalSide) return current;

        const nextSecrets: JinxoServerSecrets = {
          ...serverSecrets,
          activePickIndex: isActiveSide ? cellIndex : serverSecrets.activePickIndex,
          interceptPickIndex: isRivalSide ? cellIndex : serverSecrets.interceptPickIndex,
        };

        const activeLocked = nextSecrets.activePickIndex !== null;
        const rivalLocked = nextSecrets.interceptPickIndex !== null;

        if (activeLocked && rivalLocked) {
          return resolvePicks(publicState, nextSecrets, ctx);
        }

        return {
          ...current,
          publicState: {
            ...publicState,
            activeTeamLocked: activeLocked,
            rivalTeamLocked: rivalLocked,
            notice: activeLocked
              ? "Active team locked their guess! Waiting for Rival team Intercept..."
              : "Rival team armed their Intercept! Waiting for Active team guess...",
          },
          serverSecrets: nextSecrets,
        };
      }

      case "NEXT_ROUND": {
        if (phase !== "round_result") return current;
        const nextTeam: JinxoTeam =
          publicState.activeTeam === "amber" ? "teal" : "amber";
        const nextRoster = publicState.rosters[nextTeam];
        const cursor =
          (publicState.teamCursors[nextTeam] ?? 0) % Math.max(1, nextRoster.length);
        const nextGiverId = nextRoster[cursor] ?? publicState.clueGiverId;
        const nextGiverName =
          ctx.players.find((p) => p.id === nextGiverId)?.nickname ?? "Clue-Giver";
        const nextGrid = shuffleArray([...JINXO_WORDS]).slice(0, 16);
        const nextTarget = randomInt(0, 15);

        return {
          phase: "give_clues",
          publicState: {
            ...publicState,
            round: publicState.round + 1,
            activeTeam: nextTeam,
            clueGiverId: nextGiverId,
            teamCursors: {
              ...publicState.teamCursors,
              [nextTeam]: (cursor + 1) % Math.max(1, nextRoster.length),
            },
            grid: nextGrid,
            clue: null,
            activeTeamLocked: false,
            rivalTeamLocked: false,
            lastResult: null,
            notice: `Round ${publicState.round + 1}: ${nextGiverName} (${nextTeam === "amber" ? "Amber" : "Teal"}) sends a subtle signal!`,
            turnEndsAt: computeDeadline(ctx),
          },
          privateStates: buildPrivateMap(
            Object.keys(publicState.teams),
            nextGiverId,
            nextTarget
          ),
          serverSecrets: {
            targetIndex: nextTarget,
            activePickIndex: null,
            interceptPickIndex: null,
          },
          outcome: null,
        };
      }

      default:
        return current;
    }
  },
};
