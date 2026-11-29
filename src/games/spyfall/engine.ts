import { pickRandomItem } from "@/lib/engines/deck";
import { shuffleArray } from "@/lib/engines/roles";
import { allEligibleVoted, tallyVotes } from "@/lib/engines/voting";
import { randomInt } from "@/lib/utils";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";
import { SPYFALL_LOCATIONS } from "./locations";

export interface SpyfallQuestionEntry {
  askerId: string;
  targetId: string;
  turn: number;
}

export interface SpyfallPublicState {
  allLocations: string[];
  playerOrder: string[];
  revealedPlayerIds: string[];
  currentAskerId: string;
  lastAskerId: string | null;
  questionLog: SpyfallQuestionEntry[];
  votedPlayerIds: string[];
  accusedPlayerId: string | null;
  lastVoteTallies: Record<string, number> | null;
  notice: string | null;
  roundEndsAt: number | null;
  /** Strictly null until gameover */
  revealSummary: {
    spyId: string;
    location: string;
    rolesByPlayerId: Record<string, string>;
    spyGuess?: string;
  } | null;
}

export interface SpyfallPrivateState {
  isSpy: boolean;
  /** Strictly null for the Spy */
  location: string | null;
  role: string;
}

export interface SpyfallServerSecrets {
  spyId: string;
  location: string;
  rolesByPlayerId: Record<string, string>;
  ballots: Record<string, string>;
}

type SpyfallBundle = EngineStateBundle<
  SpyfallPublicState,
  SpyfallPrivateState,
  SpyfallServerSecrets
>;

function computeSpyfallTimer(ctx: GameEngineContext): number | null {
  if (ctx.settings.roundTimerSeconds <= 0) return null;
  // Scale room timer smoothly into a Spyfall investigation clock (3 to 8 minutes)
  const seconds = Math.max(180, Math.min(480, ctx.settings.roundTimerSeconds * 5));
  return ctx.now + seconds * 1000;
}

function buildOutcome(
  publicState: SpyfallPublicState,
  secrets: SpyfallServerSecrets,
  spyWins: boolean,
  headline: string,
  subheadline: string,
  spyGuess?: string
): SpyfallBundle {
  const winnerIds = spyWins
    ? [secrets.spyId]
    : publicState.playerOrder.filter((id) => id !== secrets.spyId);

  const scoreDeltas: Record<string, number> = {};
  for (const id of winnerIds) {
    scoreDeltas[id] = spyWins ? 3 : 1;
  }

  const outcome: GameOutcome = {
    headline,
    subheadline,
    winnerIds,
    scoreDeltas,
    highlights: [
      { label: "Location", value: secrets.location },
      ...(spyGuess ? [{ label: "Spy Guess", value: spyGuess }] : []),
    ],
  };

  return {
    phase: "gameover",
    publicState: {
      ...publicState,
      roundEndsAt: null,
      revealSummary: {
        spyId: secrets.spyId,
        location: secrets.location,
        rolesByPlayerId: { ...secrets.rolesByPlayerId },
        spyGuess,
      },
    },
    privateStates: {},
    serverSecrets: secrets,
    outcome,
  };
}

function resolveVote(bundle: SpyfallBundle, ctx: GameEngineContext): SpyfallBundle {
  const { publicState, serverSecrets } = bundle;
  const tally = tallyVotes(serverSecrets.ballots, publicState.playerOrder);
  const spyPlayer = ctx.players.find((p) => p.id === serverSecrets.spyId);
  const spyName = spyPlayer?.nickname ?? "The Spy";

  const caught = tally.leaders.length === 1 && tally.leaders[0] === serverSecrets.spyId;

  const updatedPublic: SpyfallPublicState = {
    ...publicState,
    accusedPlayerId: tally.leaders[0] ?? null,
    lastVoteTallies: tally.counts,
    votedPlayerIds: [],
  };

  if (!caught) {
    const accusedName =
      tally.leaders.length === 1
        ? ctx.players.find((p) => p.id === tally.leaders[0])?.nickname ?? "an innocent player"
        : "nobody (vote tied)";
    return buildOutcome(
      updatedPublic,
      serverSecrets,
      true,
      `${spyName} Escaped Cover!`,
      `The table accused ${accusedName}, letting the Spy slip away from ${serverSecrets.location}.`
    );
  }

  return {
    ...bundle,
    phase: "spy_guess",
    publicState: {
      ...updatedPublic,
      notice: `${spyName} was exposed as the Spy! Pick the exact location to steal the win.`,
    },
  };
}

export const spyfallEngine: GameEngine<
  SpyfallPublicState,
  SpyfallPrivateState,
  SpyfallServerSecrets
> = {
  id: "spyfall",

  init(ctx) {
    const playerOrder = shuffleArray(ctx.players.map((p) => p.id));
    const chosenLocation = pickRandomItem(SPYFALL_LOCATIONS);
    const spyId = playerOrder[randomInt(0, playerOrder.length - 1)];
    const shuffledRoles = shuffleArray(chosenLocation.roles);

    const rolesByPlayerId: Record<string, string> = {};
    const privateStates: Record<string, SpyfallPrivateState> = {};
    let roleCursor = 0;

    for (const id of playerOrder) {
      if (id === spyId) {
        rolesByPlayerId[id] = "Spy";
        privateStates[id] = {
          isSpy: true,
          location: null,
          role: "Spy",
        };
      } else {
        const role = shuffledRoles[roleCursor % shuffledRoles.length];
        roleCursor += 1;
        rolesByPlayerId[id] = role;
        privateStates[id] = {
          isSpy: false,
          location: chosenLocation.name,
          role,
        };
      }
    }

    return {
      phase: "reveal",
      publicState: {
        allLocations: SPYFALL_LOCATIONS.map((l) => l.name),
        playerOrder,
        revealedPlayerIds: [],
        currentAskerId: playerOrder[0],
        lastAskerId: null,
        questionLog: [],
        votedPlayerIds: [],
        accusedPlayerId: null,
        lastVoteTallies: null,
        notice: "Check your secret location & role privately before questioning begins.",
        roundEndsAt: null,
        revealSummary: null,
      },
      privateStates,
      serverSecrets: {
        spyId,
        location: chosenLocation.name,
        rolesByPlayerId,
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
        if (!publicState.playerOrder.includes(targetId)) return current;

        const revealed = Array.from(
          new Set([...publicState.revealedPlayerIds, targetId])
        );

        if (revealed.length >= publicState.playerOrder.length) {
          const starter = ctx.players.find((p) => p.id === publicState.currentAskerId);
          return {
            ...current,
            phase: "questioning",
            publicState: {
              ...publicState,
              revealedPlayerIds: revealed,
              roundEndsAt: computeSpyfallTimer(ctx),
              notice: `${starter?.nickname ?? "Player 1"} asks the first question!`,
            },
          };
        }

        return {
          ...current,
          publicState: {
            ...publicState,
            revealedPlayerIds: revealed,
          },
        };
      }

      case "PASS_QUESTION": {
        if (phase !== "questioning") return current;
        const targetId =
          typeof action.payload?.targetId === "string" ? action.payload.targetId : "";
        if (
          !publicState.playerOrder.includes(targetId) ||
          targetId === publicState.currentAskerId ||
          targetId === publicState.lastAskerId
        ) {
          return current;
        }

        const asker = ctx.players.find((p) => p.id === publicState.currentAskerId);
        const target = ctx.players.find((p) => p.id === targetId);

        return {
          ...current,
          publicState: {
            ...publicState,
            lastAskerId: publicState.currentAskerId,
            currentAskerId: targetId,
            questionLog: [
              {
                askerId: publicState.currentAskerId,
                targetId,
                turn: publicState.questionLog.length + 1,
              },
              ...publicState.questionLog,
            ].slice(0, 10),
            notice: `${asker?.nickname} questioned ${target?.nickname}. Now ${target?.nickname} asks next!`,
          },
        };
      }

      case "CALL_VOTE": {
        if (phase !== "questioning") return current;
        return {
          ...current,
          phase: "voting",
          publicState: {
            ...publicState,
            votedPlayerIds: [],
            notice: "Emergency vote called! Choose who you believe is the Spy.",
          },
          serverSecrets: {
            ...serverSecrets,
            ballots: {},
          },
        };
      }

      case "SPY_CLAIM_GUESS": {
        // The Spy can reveal themselves during questioning to guess the location immediately!
        if (phase !== "questioning") return current;
        if (ctx.mode === "online" && actorId !== serverSecrets.spyId) return current;
        const spyName =
          ctx.players.find((p) => p.id === serverSecrets.spyId)?.nickname ?? "The Spy";
        return {
          ...current,
          phase: "spy_guess",
          publicState: {
            ...publicState,
            accusedPlayerId: serverSecrets.spyId,
            notice: `${spyName} revealed themselves as the Spy and is guessing the location!`,
          },
        };
      }

      case "CAST_VOTE": {
        if (phase !== "voting") return current;
        const voterId =
          ctx.mode === "local" && typeof action.payload?.voterId === "string"
            ? action.payload.voterId
            : actorId;
        const targetId =
          typeof action.payload?.targetId === "string" ? action.payload.targetId : "";
        if (!publicState.playerOrder.includes(voterId)) return current;
        if (!publicState.playerOrder.includes(targetId) || targetId === voterId) return current;

        const nextBallots = { ...serverSecrets.ballots, [voterId]: targetId };
        const nextBundle: SpyfallBundle = {
          ...current,
          publicState: {
            ...publicState,
            votedPlayerIds: Object.keys(nextBallots),
          },
          serverSecrets: {
            ...serverSecrets,
            ballots: nextBallots,
          },
        };

        if (allEligibleVoted(nextBallots, publicState.playerOrder)) {
          return resolveVote(nextBundle, ctx);
        }
        return nextBundle;
      }

      case "GROUP_ACCUSE": {
        if (phase !== "voting") return current;
        const targetId =
          typeof action.payload?.targetId === "string" ? action.payload.targetId : "";
        if (!publicState.playerOrder.includes(targetId)) return current;
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (ctx.mode !== "local" && !isHost) return current;

        const ballots: Record<string, string> = {};
        for (const id of publicState.playerOrder) {
          if (id !== targetId) ballots[id] = targetId;
        }
        return resolveVote(
          { ...current, serverSecrets: { ...serverSecrets, ballots } },
          ctx
        );
      }

      case "FORCE_RESOLVE_VOTE": {
        if (phase !== "voting") return current;
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (ctx.mode !== "local" && !isHost) return current;
        return resolveVote(current, ctx);
      }

      case "SPY_GUESS_LOCATION": {
        if (phase !== "spy_guess") return current;
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (ctx.mode === "online" && actorId !== serverSecrets.spyId && !isHost) {
          return current;
        }

        const guessed =
          typeof action.payload?.location === "string" ? action.payload.location : "";
        const spyName =
          ctx.players.find((p) => p.id === serverSecrets.spyId)?.nickname ?? "The Spy";

        if (guessed === serverSecrets.location) {
          return buildOutcome(
            publicState,
            serverSecrets,
            true,
            `${spyName} Nailed the Location!`,
            `The Spy correctly deduced everyone was at ${serverSecrets.location}!`,
            guessed
          );
        }

        return buildOutcome(
          publicState,
          serverSecrets,
          false,
          "Locals Win!",
          `${spyName} guessed "${guessed || "nothing"}" instead of ${serverSecrets.location}.`,
          guessed || "(no guess)"
        );
      }

      default:
        return current;
    }
  },
};
