import { shuffleArray } from "@/lib/engines/roles";
import { isWordMatch, normalizeWord } from "@/lib/utils";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";
import { JUST_ONE_WORDS } from "./words";

export interface JustOneClueItem {
  playerId: string;
  word: string;
  autoCanceled: boolean;
  manuallyCanceled: boolean;
  cancelReason?: string;
}

export interface JustOneRoundOutcome {
  mysteryWord: string;
  guesserId: string;
  guess: string | null;
  verdict: "correct" | "wrong" | "skipped";
  clues: JustOneClueItem[];
}

export interface JustOnePublicState {
  round: number;
  totalRounds: number;
  cardsRemaining: number;
  score: number;
  guesserOrder: string[];
  guesserIndex: number;
  guesserId: string;
  clueGiverIds: string[];
  /** Only tracks WHO submitted during write_clues — clue text stays strictly hidden! */
  submittedPlayerIds: string[];
  /** Populated ONLY after all clue-givers submit (during review_duplicates / guess) */
  clues: JustOneClueItem[];
  lastResult: JustOneRoundOutcome | null;
  history: JustOneRoundOutcome[];
  notice: string | null;
  turnEndsAt: number | null;
}

export interface JustOnePrivateState {
  isGuesser: boolean;
  /** Strictly null for the Guesser! Only clue-givers see the mystery word. */
  mysteryWord: string | null;
}

export interface JustOneServerSecrets {
  mysteryWord: string;
  deck: string[];
  deckCursor: number;
  rawClues: Record<string, string>;
}

type JustOneBundle = EngineStateBundle<
  JustOnePublicState,
  JustOnePrivateState,
  JustOneServerSecrets
>;

const TOTAL_CARDS = 7;

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function buildPrivateStates(
  playerIds: readonly string[],
  guesserId: string,
  mysteryWord: string
): Record<string, JustOnePrivateState> {
  const map: Record<string, JustOnePrivateState> = {};
  for (const id of playerIds) {
    const isGuesser = id === guesserId;
    map[id] = {
      isGuesser,
      mysteryWord: isGuesser ? null : mysteryWord,
    };
  }
  return map;
}

function normalizeClueKey(word: string): string {
  const clean = normalizeWord(word);
  if (clean.length > 3 && clean.endsWith("s")) {
    return clean.slice(0, -1);
  }
  return clean;
}

function buildEvaluatedClues(
  rawClues: Record<string, string>,
  clueGiverIds: readonly string[],
  mysteryWord: string
): JustOneClueItem[] {
  const normMystery = normalizeClueKey(mysteryWord);
  const counts = new Map<string, number>();

  for (const id of clueGiverIds) {
    const raw = rawClues[id];
    if (!raw) continue;
    const key = normalizeClueKey(raw);
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return clueGiverIds
    .filter((id) => Boolean(rawClues[id]))
    .map((id) => {
      const word = rawClues[id];
      const key = normalizeClueKey(word);
      const isDuplicate = (counts.get(key) ?? 0) > 1;
      const matchesTarget =
        Boolean(key) &&
        (key === normMystery ||
          (key.length >= 4 && normMystery.includes(key)) ||
          (normMystery.length >= 4 && key.includes(normMystery)));

      return {
        playerId: id,
        word,
        autoCanceled: isDuplicate || matchesTarget,
        manuallyCanceled: false,
        cancelReason: matchesTarget
          ? "Too close to Mystery Word"
          : isDuplicate
            ? "Duplicate clue"
            : undefined,
      };
    });
}

function finishGame(
  state: JustOnePublicState,
  secrets: JustOneServerSecrets,
  ctx: GameEngineContext
): JustOneBundle {
  const score = state.score;
  const total = Math.max(1, state.totalRounds);
  const ratio = score / total;
  const rank =
    ratio >= 0.95
      ? "Telepathic Legends!"
      : ratio >= 0.7
        ? "Brilliant Minds!"
        : ratio >= 0.4
          ? "Solid Teamwork!"
          : "Better Luck Next Deck!";

  const winnerIds = ctx.players.map((p) => p.id);
  const scoreDeltas: Record<string, number> = {};
  for (const id of winnerIds) {
    scoreDeltas[id] = Math.max(1, Math.ceil(score / 2));
  }

  const outcome: GameOutcome = {
    headline: `${rank} (${score}/${total})`,
    subheadline: `Your table solved ${score} out of ${total} mystery words cooperatively.`,
    winnerIds,
    scoreDeltas,
    highlights: [
      { label: "Solved", value: `${score} / ${total}` },
      {
        label: "Last Word",
        value: state.lastResult?.mysteryWord ?? secrets.mysteryWord,
      },
    ],
  };

  return {
    phase: "gameover",
    publicState: {
      ...state,
      turnEndsAt: null,
    },
    privateStates: {},
    serverSecrets: secrets,
    outcome,
  };
}

export const justOneEngine: GameEngine<
  JustOnePublicState,
  JustOnePrivateState,
  JustOneServerSecrets
> = {
  id: "just-one",

  init(ctx) {
    const guesserOrder = shuffleArray(ctx.players.map((p) => p.id));
    const deck = shuffleArray(Array.from(new Set(JUST_ONE_WORDS)));
    const mysteryWord = deck[0];
    const guesserId = guesserOrder[0];
    const clueGiverIds = guesserOrder.filter((id) => id !== guesserId);
    const totalCards =
      ctx.settings.winCondition === "target_score"
        ? Math.max(3, Math.min(20, ctx.settings.targetScore || TOTAL_CARDS))
        : Math.max(1, Math.min(20, ctx.settings.roundCount || TOTAL_CARDS));

    return {
      phase: "write_clues",
      publicState: {
        round: 1,
        totalRounds: totalCards,
        cardsRemaining: totalCards,
        score: 0,
        guesserOrder,
        guesserIndex: 0,
        guesserId,
        clueGiverIds,
        submittedPlayerIds: [],
        clues: [],
        lastResult: null,
        history: [],
        notice: "Clue-givers: secretly submit ONE single word clue. Duplicates cancel out!",
        turnEndsAt: computeDeadline(ctx),
      },
      privateStates: buildPrivateStates(guesserOrder, guesserId, mysteryWord),
      serverSecrets: {
        mysteryWord,
        deck,
        deckCursor: 1,
        rawClues: {},
      },
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx) {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;

    switch (action.type) {
      case "SUBMIT_CLUE": {
        if (phase !== "write_clues") return current;
        const submitterId =
          ctx.mode === "local" && typeof action.payload?.playerId === "string"
            ? action.payload.playerId
            : actorId;
        if (!publicState.clueGiverIds.includes(submitterId)) return current;

        const raw = typeof action.payload?.word === "string" ? action.payload.word.trim() : "";
        const singleWord = raw.split(/\s+/)[0]?.slice(0, 24) ?? "";
        if (!singleWord) return current;

        const nextRawClues = { ...serverSecrets.rawClues, [submitterId]: singleWord };
        const submittedPlayerIds = Object.keys(nextRawClues);

        if (submittedPlayerIds.length >= publicState.clueGiverIds.length) {
          const evaluated = buildEvaluatedClues(
            nextRawClues,
            publicState.clueGiverIds,
            serverSecrets.mysteryWord
          );
          const canceledCount = evaluated.filter((c) => c.autoCanceled).length;

          return {
            ...current,
            phase: "review_duplicates",
            publicState: {
              ...publicState,
              submittedPlayerIds,
              clues: evaluated,
              notice:
                canceledCount > 0
                  ? `${canceledCount} duplicate or invalid clue${canceledCount === 1 ? "" : "s"} auto-canceled! Tap any other variant duplicates, then reveal to the Guesser.`
                  : "No exact duplicates! Tap any variant duplicates to cancel, or reveal clues to the Guesser.",
              turnEndsAt: null,
            },
            serverSecrets: {
              ...serverSecrets,
              rawClues: nextRawClues,
            },
          };
        }

        return {
          ...current,
          publicState: {
            ...publicState,
            submittedPlayerIds,
          },
          serverSecrets: {
            ...serverSecrets,
            rawClues: nextRawClues,
          },
        };
      }

      case "TOGGLE_CANCEL_CLUE": {
        if (phase !== "review_duplicates") return current;
        if (ctx.mode === "online" && actorId === publicState.guesserId) return current;
        const targetPlayerId =
          typeof action.payload?.playerId === "string" ? action.payload.playerId : "";
        const nextClues = publicState.clues.map((c) =>
          c.playerId === targetPlayerId && !c.autoCanceled
            ? {
                ...c,
                manuallyCanceled: !c.manuallyCanceled,
                cancelReason: !c.manuallyCanceled ? "Flagged by table" : undefined,
              }
            : c
        );
        return {
          ...current,
          publicState: {
            ...publicState,
            clues: nextClues,
          },
        };
      }

      case "REVEAL_TO_GUESSER": {
        if (phase !== "review_duplicates") return current;
        if (ctx.mode === "online" && actorId === publicState.guesserId) return current;
        const guesser = ctx.players.find((p) => p.id === publicState.guesserId);
        return {
          ...current,
          phase: "guess",
          publicState: {
            ...publicState,
            notice: `${guesser?.nickname ?? "Guesser"}, study the surviving clues and guess the Mystery Word!`,
            turnEndsAt: computeDeadline(ctx),
          },
        };
      }

      case "SUBMIT_GUESS": {
        if (phase !== "guess") return current;
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (ctx.mode === "online" && actorId !== publicState.guesserId && !isHost) {
          return current;
        }

        const skip = Boolean(action.payload?.skip);
        const guess =
          !skip && typeof action.payload?.guess === "string"
            ? action.payload.guess.trim()
            : "";

        let verdict: JustOneRoundOutcome["verdict"] = "skipped";
        let nextScore = publicState.score;
        let nextCardsRemaining = publicState.cardsRemaining - 1;

        if (!skip) {
          if (isWordMatch(guess, serverSecrets.mysteryWord)) {
            verdict = "correct";
            nextScore += 1;
          } else {
            verdict = "wrong";
            // Official Just One penalty: wrong guess discards 1 extra card from remaining deck!
            nextCardsRemaining = Math.max(0, nextCardsRemaining - 1);
          }
        }

        const roundOutcome: JustOneRoundOutcome = {
          mysteryWord: serverSecrets.mysteryWord,
          guesserId: publicState.guesserId,
          guess: skip ? null : guess,
          verdict,
          clues: publicState.clues,
        };

        const notice =
          verdict === "correct"
            ? `Spot on! "${serverSecrets.mysteryWord}" solved (+1 point)!`
            : verdict === "skipped"
              ? `Skipped! The word was "${serverSecrets.mysteryWord}" (no extra card lost).`
              : `Close, but the word was "${serverSecrets.mysteryWord}" (-1 bonus card).`;

        const updatedState: JustOnePublicState = {
          ...publicState,
          score: nextScore,
          cardsRemaining: nextCardsRemaining,
          lastResult: roundOutcome,
          history: [roundOutcome, ...publicState.history],
          notice,
          turnEndsAt: null,
        };

        if (nextCardsRemaining <= 0) {
          return finishGame(updatedState, serverSecrets, ctx);
        }

        return {
          ...current,
          phase: "round_result",
          publicState: updatedState,
        };
      }

      case "NEXT_ROUND": {
        if (phase !== "round_result") return current;
        if (publicState.cardsRemaining <= 0) {
          return finishGame(publicState, serverSecrets, ctx);
        }

        const nextGuesserIndex =
          (publicState.guesserIndex + 1) % publicState.guesserOrder.length;
        const nextGuesserId = publicState.guesserOrder[nextGuesserIndex];
        const nextClueGivers = publicState.guesserOrder.filter(
          (id) => id !== nextGuesserId
        );
        const nextCursor = serverSecrets.deckCursor % serverSecrets.deck.length;
        const nextWord = serverSecrets.deck[nextCursor];

        return {
          ...current,
          phase: "write_clues",
          publicState: {
            ...publicState,
            round: publicState.round + 1,
            guesserIndex: nextGuesserIndex,
            guesserId: nextGuesserId,
            clueGiverIds: nextClueGivers,
            submittedPlayerIds: [],
            clues: [],
            lastResult: null,
            notice: "New Mystery Word dealt! Clue-givers, write one unique word.",
            turnEndsAt: computeDeadline(ctx),
          },
          privateStates: buildPrivateStates(
            publicState.guesserOrder,
            nextGuesserId,
            nextWord
          ),
          serverSecrets: {
            ...serverSecrets,
            mysteryWord: nextWord,
            deckCursor: nextCursor + 1,
            rawClues: {},
          },
        };
      }

      default:
        return current;
    }
  },
};
