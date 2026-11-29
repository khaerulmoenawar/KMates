import type { CanvasStroke } from "@/lib/engines/canvas";
import { pickRandomItem } from "@/lib/engines/deck";
import { shuffleArray } from "@/lib/engines/roles";
import { allEligibleVoted, tallyVotes } from "@/lib/engines/voting";
import { isWordMatch, randomInt } from "@/lib/utils";
import type { EngineStateBundle, GameAction, GameEngine, GameEngineContext, GameOutcome, LiveStrokePoint } from "@/types/game";
import { FAKE_ARTIST_PROMPTS } from "./prompts";

export interface FakeArtistPublicState {
  category: string;
  revealedPlayerIds: string[];
  drawOrder: string[];
  round: 1 | 2;
  currentTurnIndex: number;
  strokes: CanvasStroke[];
  votedPlayerIds: string[];
  lastVoteTallies: Record<string, number> | null;
  accusedPlayerId: string | null;
  notice: string | null;
  turnEndsAt: number | null;
  revealSummary: {
    fakeArtistId: string;
    secretWord: string;
    guessAttempt?: string;
  } | null;
}

export interface FakeArtistPrivateState {
  isFakeArtist: boolean;
  category: string;
  /** Strictly null for the Fake Artist! */
  secretWord: string | null;
}

export interface FakeArtistServerSecrets {
  fakeArtistId: string;
  secretWord: string;
  ballots: Record<string, string>;
}

type FakeArtistBundle = EngineStateBundle<
  FakeArtistPublicState,
  FakeArtistPrivateState,
  FakeArtistServerSecrets
>;

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function buildOutcome(
  publicState: FakeArtistPublicState,
  secrets: FakeArtistServerSecrets,
  fakeArtistWins: boolean,
  headline: string,
  subheadline: string,
  guessAttempt?: string
): FakeArtistBundle {
  const allIds = publicState.drawOrder;
  const winnerIds = fakeArtistWins
    ? [secrets.fakeArtistId]
    : allIds.filter((id) => id !== secrets.fakeArtistId);

  const scoreDeltas: Record<string, number> = {};
  for (const id of winnerIds) {
    scoreDeltas[id] = fakeArtistWins ? 3 : 1;
  }

  const outcome: GameOutcome = {
    headline,
    subheadline,
    winnerIds,
    scoreDeltas,
    highlights: [
      { label: "Category", value: publicState.category },
      { label: "Secret Word", value: secrets.secretWord },
      ...(guessAttempt ? [{ label: "Fake's Guess", value: guessAttempt }] : []),
    ],
  };

  return {
    phase: "gameover",
    publicState: {
      ...publicState,
      turnEndsAt: null,
      revealSummary: {
        fakeArtistId: secrets.fakeArtistId,
        secretWord: secrets.secretWord,
        guessAttempt,
      },
    },
    privateStates: {},
    serverSecrets: secrets,
    outcome,
  };
}

function advanceDrawingTurn(bundle: FakeArtistBundle, ctx: GameEngineContext): FakeArtistBundle {
  const { publicState } = bundle;
  const nextIndex = publicState.currentTurnIndex + 1;

  if (nextIndex < publicState.drawOrder.length) {
    return {
      ...bundle,
      publicState: {
        ...publicState,
        currentTurnIndex: nextIndex,
        turnEndsAt: computeDeadline(ctx),
      },
    };
  }

  if (publicState.round === 1) {
    return {
      ...bundle,
      publicState: {
        ...publicState,
        round: 2,
        currentTurnIndex: 0,
        notice: "Round 2 of 2! Add your final stroke carefully.",
        turnEndsAt: computeDeadline(ctx),
      },
    };
  }

  return {
    ...bundle,
    phase: "voting",
    publicState: {
      ...publicState,
      votedPlayerIds: [],
      notice: "Gallery complete! Study every color's strokes and vote for the Fake Artist.",
      turnEndsAt: computeDeadline(ctx),
    },
    serverSecrets: {
      ...bundle.serverSecrets,
      ballots: {},
    },
  };
}

function resolveAccusation(bundle: FakeArtistBundle, ctx: GameEngineContext): FakeArtistBundle {
  const { publicState, serverSecrets } = bundle;
  const tally = tallyVotes(serverSecrets.ballots, publicState.drawOrder);
  const fakePlayer = ctx.players.find((p) => p.id === serverSecrets.fakeArtistId);
  const fakeName = fakePlayer?.nickname ?? "The Fake Artist";

  // Fake artist is only caught if they strictly have the sole plurality (or tied plurality containing them)
  const caught =
    tally.leaders.length === 1 && tally.leaders[0] === serverSecrets.fakeArtistId;

  const updatedPublic: FakeArtistPublicState = {
    ...publicState,
    lastVoteTallies: tally.counts,
    accusedPlayerId: tally.leaders[0] ?? null,
    votedPlayerIds: [],
  };

  if (!caught) {
    const accusedName =
      tally.leaders.length === 1
        ? ctx.players.find((p) => p.id === tally.leaders[0])?.nickname ?? "an innocent artist"
        : "no clear suspect (vote tied)";
    return buildOutcome(
      updatedPublic,
      serverSecrets,
      true,
      `${fakeName} Escapes Undetected!`,
      `The gallery accused ${accusedName}, letting the Fake Artist walk away with the win.`
    );
  }

  return {
    ...bundle,
    phase: "fake_guess",
    publicState: {
      ...updatedPublic,
      notice: `${fakeName} was exposed as the Fake Artist! They get ONE guess at the secret word to steal the victory.`,
      turnEndsAt: computeDeadline(ctx),
    },
  };
}

function sanitizePoints(raw: unknown): LiveStrokePoint[] {
  if (!Array.isArray(raw)) return [];
  const points: LiveStrokePoint[] = [];
  for (const item of raw.slice(0, 600)) {
    if (
      item &&
      typeof item === "object" &&
      typeof (item as LiveStrokePoint).x === "number" &&
      typeof (item as LiveStrokePoint).y === "number"
    ) {
      points.push({
        x: Math.max(0, Math.min(1, (item as LiveStrokePoint).x)),
        y: Math.max(0, Math.min(1, (item as LiveStrokePoint).y)),
      });
    }
  }
  return points;
}

export const fakeArtistEngine: GameEngine<
  FakeArtistPublicState,
  FakeArtistPrivateState,
  FakeArtistServerSecrets
> = {
  id: "fake-artist",

  init(ctx) {
    const drawOrder = shuffleArray(ctx.players.map((p) => p.id));
    const prompt = pickRandomItem(FAKE_ARTIST_PROMPTS);
    const fakeIndex = randomInt(0, drawOrder.length - 1);
    const fakeArtistId = drawOrder[fakeIndex];

    const privateStates: Record<string, FakeArtistPrivateState> = {};
    for (const id of drawOrder) {
      const isFakeArtist = id === fakeArtistId;
      privateStates[id] = {
        isFakeArtist,
        category: prompt.category,
        secretWord: isFakeArtist ? null : prompt.word,
      };
    }

    return {
      phase: "reveal",
      publicState: {
        category: prompt.category,
        revealedPlayerIds: [],
        drawOrder,
        round: 1,
        currentTurnIndex: 0,
        strokes: [],
        votedPlayerIds: [],
        lastVoteTallies: null,
        accusedPlayerId: null,
        notice: `Category: ${prompt.category}. Check your secret canvas prompt before drawing starts!`,
        turnEndsAt: null,
        revealSummary: null,
      },
      privateStates,
      serverSecrets: {
        fakeArtistId,
        secretWord: prompt.word,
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
        if (!publicState.drawOrder.includes(targetId)) return current;

        const nextSet = new Set(publicState.revealedPlayerIds);
        nextSet.add(targetId);
        const revealedPlayerIds = Array.from(nextSet);

        if (revealedPlayerIds.length >= publicState.drawOrder.length) {
          return {
            ...current,
            phase: "drawing",
            publicState: {
              ...publicState,
              revealedPlayerIds,
              round: 1,
              currentTurnIndex: 0,
              notice: "Round 1 of 2 — each artist draws ONE continuous stroke!",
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

      case "COMMIT_STROKE": {
        if (phase !== "drawing") return current;
        const currentDrawerId = publicState.drawOrder[publicState.currentTurnIndex];
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (actorId !== currentDrawerId && ctx.mode !== "local" && !isHost) {
          return current;
        }

        const payloadStroke = action.payload?.stroke as Partial<CanvasStroke> | undefined;
        const points = sanitizePoints(payloadStroke?.points);
        if (points.length === 0) return current;

        const drawer = ctx.players.find((p) => p.id === currentDrawerId);
        const committedStroke: CanvasStroke = {
          id: typeof payloadStroke?.id === "string" ? payloadStroke.id : `s_${ctx.now}`,
          playerId: currentDrawerId,
          color: drawer?.color ?? "#E5A93C",
          width:
            typeof payloadStroke?.width === "number"
              ? Math.max(2, Math.min(18, payloadStroke.width))
              : 5,
          points,
        };

        return advanceDrawingTurn(
          {
            ...current,
            publicState: {
              ...publicState,
              strokes: [...publicState.strokes, committedStroke],
            },
          },
          ctx
        );
      }

      case "SKIP_TURN": {
        if (phase !== "drawing") return current;
        const currentDrawerId = publicState.drawOrder[publicState.currentTurnIndex];
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (actorId !== currentDrawerId && ctx.mode !== "local" && !isHost) return current;
        return advanceDrawingTurn(current, ctx);
      }

      case "CAST_VOTE": {
        if (phase !== "voting") return current;
        const voterId =
          ctx.mode === "local" && typeof action.payload?.voterId === "string"
            ? action.payload.voterId
            : actorId;
        const targetId = typeof action.payload?.targetId === "string" ? action.payload.targetId : "";

        if (!publicState.drawOrder.includes(voterId)) return current;
        if (!publicState.drawOrder.includes(targetId) || targetId === voterId) return current;

        const nextBallots = {
          ...serverSecrets.ballots,
          [voterId]: targetId,
        };
        const nextBundle: FakeArtistBundle = {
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

        if (allEligibleVoted(nextBallots, publicState.drawOrder)) {
          return resolveAccusation(nextBundle, ctx);
        }
        return nextBundle;
      }

      case "GROUP_ACCUSE": {
        if (phase !== "voting") return current;
        const targetId = typeof action.payload?.targetId === "string" ? action.payload.targetId : "";
        if (!publicState.drawOrder.includes(targetId)) return current;
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (ctx.mode !== "local" && !isHost) return current;

        const ballots: Record<string, string> = {};
        for (const id of publicState.drawOrder) {
          if (id !== targetId) ballots[id] = targetId;
        }
        return resolveAccusation(
          {
            ...current,
            serverSecrets: { ...serverSecrets, ballots },
          },
          ctx
        );
      }

      case "FORCE_RESOLVE_VOTE": {
        if (phase !== "voting") return current;
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (ctx.mode !== "local" && !isHost) return current;
        return resolveAccusation(current, ctx);
      }

      case "FAKE_GUESS": {
        if (phase !== "fake_guess") return current;
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (actorId !== serverSecrets.fakeArtistId && ctx.mode !== "local" && !isHost) {
          return current;
        }

        const guess = typeof action.payload?.guess === "string" ? action.payload.guess.trim() : "";
        const fakeName =
          ctx.players.find((p) => p.id === serverSecrets.fakeArtistId)?.nickname ?? "Fake Artist";

        if (isWordMatch(guess, serverSecrets.secretWord)) {
          return buildOutcome(
            publicState,
            serverSecrets,
            true,
            `${fakeName} Cracked the Prompt!`,
            `Caught by the vote, ${fakeName} still deduced "${serverSecrets.secretWord}" and stole the match!`,
            guess
          );
        }

        return buildOutcome(
          publicState,
          serverSecrets,
          false,
          "Real Artists Win!",
          `${fakeName} guessed "${guess || "(nothing)"}" — missing "${serverSecrets.secretWord}".`,
          guess || "(no guess)"
        );
      }

      default:
        return current;
    }
  },
};
