import { shuffleArray } from "@/lib/engines/roles";
import { clamp, randomInt } from "@/lib/utils";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";
import { WAVELENGTH_SPECTRUMS } from "./spectrums";

export type WavelengthTeam = "amber" | "teal";

export interface WavelengthRoundResult {
  targetAngle: number;
  dialAngle: number;
  dialPoints: 0 | 2 | 3 | 4;
  leftRightCorrect: boolean;
  leftRightBonus: 0 | 1;
  summary: string;
}

export interface WavelengthPublicState {
  variant: "teams" | "coop";
  teams: Record<string, WavelengthTeam>;
  teamScores: Record<WavelengthTeam, number>;
  coopScore: number;
  targetScore: number;
  round: number;
  maxRounds: number;
  psychicOrder: string[];
  psychicIndex: number;
  psychicId: string;
  activeTeam: WavelengthTeam;
  spectrum: [string, string];
  clue: string | null;
  /** 0 (far left) .. 180 (far right) */
  dialAngle: number;
  leftRightCall: "left" | "right" | null;
  /** Strictly null until phase === 'reveal_result' or 'gameover' */
  roundResult: WavelengthRoundResult | null;
  notice: string | null;
  turnEndsAt: number | null;
}

export interface WavelengthPrivateState {
  isPsychic: boolean;
  /** Strictly null for non-Psychic players! */
  targetAngle: number | null;
}

export interface WavelengthServerSecrets {
  targetAngle: number;
  deckOrder: number[];
  deckCursor: number;
}

type WavelengthBundle = EngineStateBundle<
  WavelengthPublicState,
  WavelengthPrivateState,
  WavelengthServerSecrets
>;

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function buildPrivateStates(
  playerIds: readonly string[],
  psychicId: string,
  targetAngle: number
): Record<string, WavelengthPrivateState> {
  const map: Record<string, WavelengthPrivateState> = {};
  for (const id of playerIds) {
    const isPsychic = id === psychicId;
    map[id] = {
      isPsychic,
      targetAngle: isPsychic ? targetAngle : null,
    };
  }
  return map;
}

/**
 * Generates a balanced target angle between 18° and 162° so wedges fit cleanly on the 180° arc.
 */
function rollTargetAngle(): number {
  return randomInt(18, 162);
}

/**
 * Scores a guess against the secret target angle:
 * - Bullseye (±5°): 4 pts
 * - Inner band (±13°): 3 pts
 * - Outer band (±22°): 2 pts
 * - Miss: 0 pts
 */
export function scoreWavelengthAngle(dialAngle: number, targetAngle: number): 0 | 2 | 3 | 4 {
  const diff = Math.abs(dialAngle - targetAngle);
  if (diff <= 5) return 4;
  if (diff <= 13) return 3;
  if (diff <= 22) return 2;
  return 0;
}

function evaluateRound(
  current: WavelengthBundle,
  leftRightCall: "left" | "right" | null,
  ctx: GameEngineContext
): WavelengthBundle {
  const { publicState, serverSecrets } = current;
  const target = serverSecrets.targetAngle;
  const dial = publicState.dialAngle;
  const dialPoints = scoreWavelengthAngle(dial, target);

  const opposingTeam: WavelengthTeam =
    publicState.activeTeam === "amber" ? "teal" : "amber";
  const actualSide = target < dial ? "left" : target > dial ? "right" : null;
  // Opposing team scores +1 on Left/Right call only if active team didn't hit exact 4pt bullseye
  const leftRightCorrect =
    publicState.variant === "teams" &&
    dialPoints < 4 &&
    leftRightCall !== null &&
    actualSide === leftRightCall;
  const leftRightBonus: 0 | 1 = leftRightCorrect ? 1 : 0;

  const nextTeamScores = { ...publicState.teamScores };
  let nextCoopScore = publicState.coopScore;

  if (publicState.variant === "teams") {
    nextTeamScores[publicState.activeTeam] += dialPoints;
    nextTeamScores[opposingTeam] += leftRightBonus;
  } else {
    nextCoopScore += dialPoints;
  }

  let summary =
    dialPoints === 4
      ? "BULLSEYE! +4 points!"
      : dialPoints === 3
        ? "Locked in! +3 points!"
        : dialPoints === 2
          ? "Close signal! +2 points."
          : "Signal missed — 0 points this round.";

  if (leftRightBonus === 1) {
    summary += ` ${opposingTeam === "amber" ? "Amber" : "Teal"} called ${leftRightCall?.toUpperCase()} for +1!`;
  }

  const roundResult: WavelengthRoundResult = {
    targetAngle: target,
    dialAngle: dial,
    dialPoints,
    leftRightCorrect,
    leftRightBonus,
    summary,
  };

  // Check end-of-game conditions
  const teamWinAmber =
    publicState.variant === "teams" && nextTeamScores.amber >= publicState.targetScore;
  const teamWinTeal =
    publicState.variant === "teams" && nextTeamScores.teal >= publicState.targetScore;
  const reachedMaxRounds = publicState.round >= publicState.maxRounds;

  if (teamWinAmber || teamWinTeal || reachedMaxRounds) {
    let headline = "Wavelength Complete!";
    let subheadline = "";
    let winnerIds: string[] = [];
    const scoreDeltas: Record<string, number> = {};

    if (publicState.variant === "teams") {
      if (nextTeamScores.amber > nextTeamScores.teal) {
        headline = "Amber Team Wins!";
        subheadline = `Final frequency score: Amber ${nextTeamScores.amber} – Teal ${nextTeamScores.teal}.`;
        winnerIds = Object.entries(publicState.teams)
          .filter(([, t]) => t === "amber")
          .map(([id]) => id);
      } else if (nextTeamScores.teal > nextTeamScores.amber) {
        headline = "Teal Team Wins!";
        subheadline = `Final frequency score: Teal ${nextTeamScores.teal} – Amber ${nextTeamScores.amber}.`;
        winnerIds = Object.entries(publicState.teams)
          .filter(([, t]) => t === "teal")
          .map(([id]) => id);
      } else {
        headline = "Perfect Harmony Tie!";
        subheadline = `Both teams finished level at ${nextTeamScores.amber} points.`;
        winnerIds = ctx.players.map((p) => p.id);
      }
      for (const id of winnerIds) scoreDeltas[id] = 2;
    } else {
      const rank =
        nextCoopScore >= 18
          ? "Psychic Masters!"
          : nextCoopScore >= 13
            ? "Tuned Right In!"
            : nextCoopScore >= 8
              ? "Good Vibes!"
              : "Static Interference";
      headline = `${rank} (${nextCoopScore} pts)`;
      subheadline = `Your crew scored ${nextCoopScore} points across ${publicState.maxRounds} spectrums.`;
      winnerIds = ctx.players.map((p) => p.id);
      for (const id of winnerIds) {
        scoreDeltas[id] = Math.max(1, Math.floor(nextCoopScore / 6));
      }
    }

    const outcome: GameOutcome = {
      headline,
      subheadline,
      winnerIds,
      scoreDeltas,
      highlights:
        publicState.variant === "teams"
          ? [
              { label: "Amber", value: String(nextTeamScores.amber) },
              { label: "Teal", value: String(nextTeamScores.teal) },
              { label: "Last Clue", value: publicState.clue ?? "—" },
            ]
          : [
              { label: "Co-op Score", value: `${nextCoopScore} / ${publicState.maxRounds * 4}` },
              { label: "Last Clue", value: publicState.clue ?? "—" },
            ],
    };

    return {
      phase: "gameover",
      publicState: {
        ...publicState,
        teamScores: nextTeamScores,
        coopScore: nextCoopScore,
        leftRightCall,
        roundResult,
        turnEndsAt: null,
      },
      privateStates: current.privateStates,
      serverSecrets,
      outcome,
    };
  }

  return {
    ...current,
    phase: "reveal_result",
    publicState: {
      ...publicState,
      teamScores: nextTeamScores,
      coopScore: nextCoopScore,
      leftRightCall,
      roundResult,
      notice: summary,
      turnEndsAt: null,
    },
  };
}

export const wavelengthEngine: GameEngine<
  WavelengthPublicState,
  WavelengthPrivateState,
  WavelengthServerSecrets
> = {
  id: "wavelength",

  init(ctx) {
    const playerOrder = shuffleArray(ctx.players.map((p) => p.id));
    const variant: "teams" | "coop" = playerOrder.length >= 4 ? "teams" : "coop";

    const teams: Record<string, WavelengthTeam> = {};
    playerOrder.forEach((id, idx) => {
      teams[id] = idx % 2 === 0 ? "amber" : "teal";
    });

    const deckOrder = shuffleArray(WAVELENGTH_SPECTRUMS.map((_, i) => i));
    const spectrum = WAVELENGTH_SPECTRUMS[deckOrder[0]];
    const psychicId = playerOrder[0];
    const targetAngle = rollTargetAngle();
    const activeTeam = teams[psychicId] ?? "amber";
    const maxRounds =
      ctx.settings.winCondition === "fixed_rounds"
        ? Math.max(1, ctx.settings.roundCount)
        : variant === "coop"
          ? Math.max(4, ctx.settings.roundCount)
          : 20;
    const targetScore =
      ctx.settings.winCondition === "target_score"
        ? Math.max(2, ctx.settings.targetScore)
        : 999;

    return {
      phase: "psychic_clue",
      publicState: {
        variant,
        teams,
        teamScores: { amber: 0, teal: 0 },
        coopScore: 0,
        targetScore,
        round: 1,
        maxRounds,
        psychicOrder: playerOrder,
        psychicIndex: 0,
        psychicId,
        activeTeam,
        spectrum,
        clue: null,
        dialAngle: 90,
        leftRightCall: null,
        roundResult: null,
        notice: "Psychic: inspect the hidden target band and enter one crisp clue.",
        turnEndsAt: computeDeadline(ctx),
      },
      privateStates: buildPrivateStates(playerOrder, psychicId, targetAngle),
      serverSecrets: {
        targetAngle,
        deckOrder,
        deckCursor: 1,
      },
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx) {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;

    switch (action.type) {
      case "SUBMIT_CLUE": {
        if (phase !== "psychic_clue") return current;
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (ctx.mode === "online" && actorId !== publicState.psychicId && !isHost) {
          return current;
        }

        const clue =
          typeof action.payload?.clue === "string"
            ? action.payload.clue.trim().slice(0, 48)
            : "";
        if (!clue) return current;

        return {
          ...current,
          phase: "tune_dial",
          publicState: {
            ...publicState,
            clue,
            dialAngle: 90,
            notice: `Clue: "${clue}" — drag the dial to match the Psychic's wavelength!`,
            turnEndsAt: computeDeadline(ctx),
          },
        };
      }

      case "SET_DIAL": {
        if (phase !== "tune_dial") return current;
        if (ctx.mode === "online" && actorId === publicState.psychicId) return current;
        const raw = typeof action.payload?.angle === "number" ? action.payload.angle : 90;
        const angle = Math.round(clamp(raw, 4, 176));

        return {
          ...current,
          publicState: {
            ...publicState,
            dialAngle: angle,
          },
        };
      }

      case "LOCK_DIAL": {
        if (phase !== "tune_dial") return current;
        if (ctx.mode === "online" && actorId === publicState.psychicId) return current;

        const angleOverride =
          typeof action.payload?.angle === "number"
            ? Math.round(clamp(action.payload.angle, 4, 176))
            : publicState.dialAngle;

        const lockedBundle: WavelengthBundle = {
          ...current,
          publicState: {
            ...publicState,
            dialAngle: angleOverride,
          },
        };

        if (publicState.variant === "teams") {
          const opp = publicState.activeTeam === "amber" ? "Teal" : "Amber";
          return {
            ...lockedBundle,
            phase: "left_right_bet",
            publicState: {
              ...lockedBundle.publicState,
              notice: `${opp} Team: is the true target to the LEFT or RIGHT of the needle?`,
              turnEndsAt: computeDeadline(ctx),
            },
          };
        }

        return evaluateRound(lockedBundle, null, ctx);
      }

      case "CALL_LEFT_RIGHT": {
        if (phase !== "left_right_bet") return current;
        const side = action.payload?.side === "right" ? "right" : "left";
        return evaluateRound(current, side, ctx);
      }

      case "NEXT_ROUND": {
        if (phase !== "reveal_result") return current;
        const nextPsychicIndex =
          (publicState.psychicIndex + 1) % publicState.psychicOrder.length;
        const nextPsychicId = publicState.psychicOrder[nextPsychicIndex];
        const nextCursor = serverSecrets.deckCursor % serverSecrets.deckOrder.length;
        const nextSpectrum = WAVELENGTH_SPECTRUMS[serverSecrets.deckOrder[nextCursor]];
        const nextTarget = rollTargetAngle();

        return {
          ...current,
          phase: "psychic_clue",
          publicState: {
            ...publicState,
            round: publicState.round + 1,
            psychicIndex: nextPsychicIndex,
            psychicId: nextPsychicId,
            activeTeam: publicState.teams[nextPsychicId] ?? "amber",
            spectrum: nextSpectrum,
            clue: null,
            dialAngle: 90,
            leftRightCall: null,
            roundResult: null,
            notice: "New Psychic up! Peek at the hidden target and give a clue.",
            turnEndsAt: computeDeadline(ctx),
          },
          privateStates: buildPrivateStates(
            publicState.psychicOrder,
            nextPsychicId,
            nextTarget
          ),
          serverSecrets: {
            ...serverSecrets,
            targetAngle: nextTarget,
            deckCursor: nextCursor + 1,
          },
        };
      }

      default:
        return current;
    }
  },
};
