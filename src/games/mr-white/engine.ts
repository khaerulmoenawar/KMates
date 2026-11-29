import { pickRandomItem } from "@/lib/engines/deck";
import { distributeRoles, shuffleArray } from "@/lib/engines/roles";
import { allEligibleVoted, tallyVotes } from "@/lib/engines/voting";
import { isWordMatch, randomInt } from "@/lib/utils";
import type { EngineStateBundle, GameAction, GameEngine, GameEngineContext, GameOutcome } from "@/types/game";
import { MR_WHITE_WORD_PAIRS } from "./words";

export type MrWhiteRole = "civilian" | "undercover" | "mr-white";

export interface MrWhiteClue {
  round: number;
  playerId: string;
  text: string;
}

export interface MrWhiteEliminatedRecord {
  playerId: string;
  role: MrWhiteRole;
  round: number;
}

export interface MrWhitePublicState {
  round: number;
  alivePlayerIds: string[];
  eliminated: MrWhiteEliminatedRecord[];
  revealedPlayerIds: string[];
  clueOrder: string[];
  currentClueIndex: number;
  clues: MrWhiteClue[];
  votedPlayerIds: string[];
  lastVoteTallies: Record<string, number> | null;
  pendingMrWhiteId: string | null;
  notice: string | null;
  turnEndsAt: number | null;
  mrWhiteCount: number;
  undercoverCount: number;
  revealSummary: {
    civilianWord: string;
    undercoverWord: string;
    roles: Record<string, MrWhiteRole>;
    mrWhiteGuess?: string;
  } | null;
}

export interface MrWhitePrivateState {
  isMrWhite: boolean;
  /** Civilians & Undercover both see only their word, preserving genuine uncertainty */
  word: string | null;
}

export interface MrWhiteServerSecrets {
  civilianWord: string;
  undercoverWord: string;
  roles: Record<string, MrWhiteRole>;
  ballots: Record<string, string>;
}

type MrWhiteBundle = EngineStateBundle<MrWhitePublicState, MrWhitePrivateState, MrWhiteServerSecrets>;

function computeRoleCounts(playerCount: number): { mrWhite: number; undercover: number } {
  if (playerCount <= 4) return { mrWhite: 1, undercover: 0 };
  if (playerCount <= 7) return { mrWhite: 1, undercover: 1 };
  if (playerCount <= 11) return { mrWhite: 2, undercover: 1 };
  return { mrWhite: 2, undercover: 2 };
}

function buildClueOrder(alivePlayerIds: string[], roles: Record<string, MrWhiteRole>): string[] {
  const shuffled = shuffleArray(alivePlayerIds);
  // Guarantee Mr. White never has to speak first in a round
  const firstNonMrWhiteIdx = shuffled.findIndex((id) => roles[id] !== "mr-white");
  if (firstNonMrWhiteIdx > 0) {
    const [starter] = shuffled.splice(firstNonMrWhiteIdx, 1);
    shuffled.unshift(starter);
  }
  return shuffled;
}

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function buildGameOver(
  state: MrWhitePublicState,
  secrets: MrWhiteServerSecrets,
  winners: "civilians" | "impostors" | "mr-white",
  headline: string,
  subheadline: string,
  mrWhiteGuess?: string
): MrWhiteBundle {
  const allIds = Object.keys(secrets.roles);
  const scoreDeltas: Record<string, number> = {};
  const winnerIds: string[] = [];

  for (const id of allIds) {
    const role = secrets.roles[id];
    if (winners === "civilians" && role === "civilian") {
      winnerIds.push(id);
      scoreDeltas[id] = 1;
    } else if (winners === "impostors" && (role === "mr-white" || role === "undercover")) {
      winnerIds.push(id);
      scoreDeltas[id] = role === "mr-white" ? 3 : 2;
    } else if (winners === "mr-white" && role === "mr-white") {
      winnerIds.push(id);
      scoreDeltas[id] = 3;
    }
  }

  const outcome: GameOutcome = {
    headline,
    subheadline,
    winnerIds,
    scoreDeltas,
    highlights: [
      { label: "Civilian Word", value: secrets.civilianWord },
      ...(state.undercoverCount > 0
        ? [{ label: "Undercover Word", value: secrets.undercoverWord }]
        : []),
      ...(mrWhiteGuess ? [{ label: "Mr. White Guess", value: mrWhiteGuess }] : []),
    ],
  };

  return {
    phase: "gameover",
    publicState: {
      ...state,
      pendingMrWhiteId: null,
      turnEndsAt: null,
      revealSummary: {
        civilianWord: secrets.civilianWord,
        undercoverWord: secrets.undercoverWord,
        roles: { ...secrets.roles },
        mrWhiteGuess,
      },
    },
    privateStates: {},
    serverSecrets: secrets,
    outcome,
  };
}

function evaluateVictoryOrNextRound(
  bundle: MrWhiteBundle,
  ctx: GameEngineContext,
  notice: string
): MrWhiteBundle {
  const { publicState, serverSecrets } = bundle;
  const aliveImpostors = publicState.alivePlayerIds.filter(
    (id) => serverSecrets.roles[id] !== "civilian"
  );

  if (aliveImpostors.length === 0) {
    return buildGameOver(
      publicState,
      serverSecrets,
      "civilians",
      "Civilians Win!",
      "Every impostor has been uncovered and eliminated."
    );
  }

  if (publicState.alivePlayerIds.length <= 2) {
    return buildGameOver(
      publicState,
      serverSecrets,
      "impostors",
      "Impostors Win!",
      "The impostors blended in until only two players remained."
    );
  }

  const nextRound = publicState.round + 1;
  const nextOrder = buildClueOrder(publicState.alivePlayerIds, serverSecrets.roles);

  return {
    ...bundle,
    phase: "clues",
    publicState: {
      ...publicState,
      round: nextRound,
      clueOrder: nextOrder,
      currentClueIndex: 0,
      votedPlayerIds: [],
      pendingMrWhiteId: null,
      notice,
      turnEndsAt: computeDeadline(ctx),
    },
    serverSecrets: {
      ...serverSecrets,
      ballots: {},
    },
  };
}

function resolveVoting(bundle: MrWhiteBundle, ctx: GameEngineContext): MrWhiteBundle {
  const { publicState, serverSecrets } = bundle;
  const tally = tallyVotes(serverSecrets.ballots, publicState.alivePlayerIds);

  if (tally.leaders.length === 0 || tally.isTie) {
    const nextOrder = buildClueOrder(publicState.alivePlayerIds, serverSecrets.roles);
    return {
      ...bundle,
      phase: "clues",
      publicState: {
        ...publicState,
        round: publicState.round + 1,
        clueOrder: nextOrder,
        currentClueIndex: 0,
        votedPlayerIds: [],
        lastVoteTallies: tally.counts,
        notice: tally.isTie
          ? "The vote tied! Nobody was eliminated—start another round of clues."
          : "No votes recorded—moving to another clue round.",
        turnEndsAt: computeDeadline(ctx),
      },
      serverSecrets: {
        ...serverSecrets,
        ballots: {},
      },
    };
  }

  const eliminatedId = tally.leaders[0];
  const eliminatedRole = serverSecrets.roles[eliminatedId];
  const eliminatedPlayer = ctx.players.find((p) => p.id === eliminatedId);
  const alivePlayerIds = publicState.alivePlayerIds.filter((id) => id !== eliminatedId);

  const updatedState: MrWhitePublicState = {
    ...publicState,
    alivePlayerIds,
    eliminated: [
      ...publicState.eliminated,
      { playerId: eliminatedId, role: eliminatedRole, round: publicState.round },
    ],
    lastVoteTallies: tally.counts,
    votedPlayerIds: [],
  };

  if (eliminatedRole === "mr-white") {
    return {
      ...bundle,
      phase: "mr_white_guess",
      publicState: {
        ...updatedState,
        pendingMrWhiteId: eliminatedId,
        notice: `${eliminatedPlayer?.nickname ?? "Player"} was Mr. White! They get one last guess at the secret word.`,
        turnEndsAt: computeDeadline(ctx),
      },
      serverSecrets: {
        ...serverSecrets,
        ballots: {},
      },
    };
  }

  const roleLabel = eliminatedRole === "undercover" ? "an Undercover agent" : "a Civilian";
  return evaluateVictoryOrNextRound(
    {
      ...bundle,
      publicState: updatedState,
      serverSecrets: { ...serverSecrets, ballots: {} },
    },
    ctx,
    `${eliminatedPlayer?.nickname ?? "Player"} was eliminated — they were ${roleLabel}!`
  );
}

export const mrWhiteEngine: GameEngine<
  MrWhitePublicState,
  MrWhitePrivateState,
  MrWhiteServerSecrets
> = {
  id: "mr-white",

  init(ctx) {
    const playerIds = ctx.players.map((p) => p.id);
    const pair = pickRandomItem(MR_WHITE_WORD_PAIRS);
    const flip = randomInt(0, 1) === 1;
    const civilianWord = flip ? pair[1] : pair[0];
    const undercoverWord = flip ? pair[0] : pair[1];

    const counts = computeRoleCounts(playerIds.length);
    const roles = distributeRoles<MrWhiteRole>(
      playerIds,
      [
        { role: "mr-white", count: counts.mrWhite },
        { role: "undercover", count: counts.undercover },
      ],
      "civilian"
    );

    const privateStates: Record<string, MrWhitePrivateState> = {};
    for (const id of playerIds) {
      const role = roles[id];
      privateStates[id] = {
        isMrWhite: role === "mr-white",
        word:
          role === "mr-white"
            ? null
            : role === "undercover"
              ? undercoverWord
              : civilianWord,
      };
    }

    return {
      phase: "reveal",
      publicState: {
        round: 1,
        alivePlayerIds: [...playerIds],
        eliminated: [],
        revealedPlayerIds: [],
        clueOrder: buildClueOrder(playerIds, roles),
        currentClueIndex: 0,
        clues: [],
        votedPlayerIds: [],
        lastVoteTallies: null,
        pendingMrWhiteId: null,
        notice: "Inspect your secret card privately before clue round 1 begins.",
        turnEndsAt: null,
        mrWhiteCount: counts.mrWhite,
        undercoverCount: counts.undercover,
        revealSummary: null,
      },
      privateStates,
      serverSecrets: {
        civilianWord,
        undercoverWord,
        roles,
        ballots: {},
      },
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx) {
    const { phase, publicState, serverSecrets } = current;

    if (phase === "gameover") return current;

    switch (action.type) {
      case "CONFIRM_REVEAL": {
        if (phase !== "reveal") return current;
        const targetId =
          ctx.mode === "local" && typeof action.payload?.playerId === "string"
            ? action.payload.playerId
            : actorId;
        if (!publicState.alivePlayerIds.includes(targetId)) return current;

        const revealedSet = new Set(publicState.revealedPlayerIds);
        revealedSet.add(targetId);
        const revealedPlayerIds = Array.from(revealedSet);

        if (revealedPlayerIds.length >= publicState.alivePlayerIds.length) {
          return {
            ...current,
            phase: "clues",
            publicState: {
              ...publicState,
              revealedPlayerIds,
              currentClueIndex: 0,
              notice: "Round 1 clues! Give one sharp word without exposing yourself.",
              turnEndsAt: computeDeadline(ctx),
            },
          };
        }

        return {
          ...current,
          publicState: {
            ...publicState,
            revealedPlayerIds,
          },
        };
      }

      case "SUBMIT_CLUE": {
        if (phase !== "clues") return current;
        const expectedSpeakerId = publicState.clueOrder[publicState.currentClueIndex];
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (actorId !== expectedSpeakerId && !(ctx.mode === "local" || isHost)) {
          return current;
        }

        const rawText = typeof action.payload?.text === "string" ? action.payload.text.trim() : "";
        const clueText = rawText.length > 0 ? rawText.slice(0, 32) : "(Spoken aloud)";
        const nextClues = [
          ...publicState.clues,
          { round: publicState.round, playerId: expectedSpeakerId, text: clueText },
        ];
        const nextIdx = publicState.currentClueIndex + 1;

        if (nextIdx >= publicState.clueOrder.length) {
          return {
            ...current,
            phase: "vote",
            publicState: {
              ...publicState,
              clues: nextClues,
              currentClueIndex: nextIdx,
              votedPlayerIds: [],
              notice: "All clues are in! Discuss briefly, then vote out the biggest suspect.",
              turnEndsAt: computeDeadline(ctx),
            },
            serverSecrets: {
              ...serverSecrets,
              ballots: {},
            },
          };
        }

        return {
          ...current,
          publicState: {
            ...publicState,
            clues: nextClues,
            currentClueIndex: nextIdx,
            turnEndsAt: computeDeadline(ctx),
          },
        };
      }

      case "CAST_VOTE": {
        if (phase !== "vote") return current;
        const voterId =
          ctx.mode === "local" && typeof action.payload?.voterId === "string"
            ? action.payload.voterId
            : actorId;
        const targetId = typeof action.payload?.targetId === "string" ? action.payload.targetId : "";

        if (!publicState.alivePlayerIds.includes(voterId)) return current;
        if (!publicState.alivePlayerIds.includes(targetId) || targetId === voterId) return current;

        const nextBallots = {
          ...serverSecrets.ballots,
          [voterId]: targetId,
        };
        const votedPlayerIds = Object.keys(nextBallots);

        const nextBundle: MrWhiteBundle = {
          ...current,
          publicState: {
            ...publicState,
            votedPlayerIds,
          },
          serverSecrets: {
            ...serverSecrets,
            ballots: nextBallots,
          },
        };

        if (allEligibleVoted(nextBallots, publicState.alivePlayerIds)) {
          return resolveVoting(nextBundle, ctx);
        }
        return nextBundle;
      }

      case "GROUP_ELIMINATE": {
        // Fast local table option: group votes aloud and selects who gets eliminated
        if (phase !== "vote") return current;
        const targetId = typeof action.payload?.targetId === "string" ? action.payload.targetId : "";
        if (!publicState.alivePlayerIds.includes(targetId)) return current;
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (ctx.mode !== "local" && !isHost) return current;

        const consensusBallots: Record<string, string> = {};
        for (const id of publicState.alivePlayerIds) {
          if (id !== targetId) consensusBallots[id] = targetId;
        }
        return resolveVoting(
          {
            ...current,
            serverSecrets: {
              ...serverSecrets,
              ballots: consensusBallots,
            },
          },
          ctx
        );
      }

      case "FORCE_RESOLVE_VOTE": {
        if (phase !== "vote") return current;
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (ctx.mode !== "local" && !isHost) return current;
        return resolveVoting(current, ctx);
      }

      case "MR_WHITE_GUESS": {
        if (phase !== "mr_white_guess" || !publicState.pendingMrWhiteId) return current;
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (actorId !== publicState.pendingMrWhiteId && ctx.mode !== "local" && !isHost) {
          return current;
        }

        const guess = typeof action.payload?.guess === "string" ? action.payload.guess.trim() : "";
        const mrWhiteName =
          ctx.players.find((p) => p.id === publicState.pendingMrWhiteId)?.nickname ?? "Mr. White";

        if (isWordMatch(guess, serverSecrets.civilianWord)) {
          return buildGameOver(
            publicState,
            serverSecrets,
            "mr-white",
            `${mrWhiteName} Steals the Win!`,
            `Caught by the vote, Mr. White nailed the secret word "${serverSecrets.civilianWord}"!`,
            guess
          );
        }

        return evaluateVictoryOrNextRound(
          current,
          ctx,
          `${mrWhiteName} guessed "${guess || "(nothing)"}" — WRONG! The hunt continues.`
        );
      }

      default:
        return current;
    }
  },
};
