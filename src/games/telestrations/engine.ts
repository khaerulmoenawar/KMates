import type { CanvasStroke } from "@/lib/engines/canvas";
import { shuffleArray } from "@/lib/engines/roles";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";
import { TELESTRATIONS_PROMPTS, type TelestrationsPrompt } from "./prompts";

export type TelestrationsEntry =
  | {
      kind: "prompt";
      authorId: string;
      textEn: string;
      textId: string;
    }
  | {
      kind: "drawing";
      authorId: string;
      strokes: CanvasStroke[];
    }
  | {
      kind: "guess";
      authorId: string;
      text: string;
    };

export interface TelestrationsBook {
  ownerId: string;
  entries: TelestrationsEntry[];
}

export interface TelestrationsPublicState {
  playerOrder: string[];
  /** Current chain step index (0..totalSteps-1). Even = draw, Odd = guess. */
  step: number;
  totalSteps: number;
  stepKind: "draw" | "guess";
  /** Tracks ONLY who submitted for the current step */
  submittedPlayerIds: string[];
  /** Strictly null until phase === 'gallery' or 'gameover' */
  revealedBooks: TelestrationsBook[] | null;
  galleryBookIndex: number;
  galleryRevealCount: number;
  favoriteVotes: Record<string, string>; // voterId -> ownerId
  notice: string;
  turnEndsAt: number | null;
}

export interface TelestrationsPrivateState {
  step: number;
  stepKind: "draw" | "guess";
  /** Shown on even steps (either initial bilingual prompt or previous player's text guess) */
  promptToDrawEn: string | null;
  promptToDrawId: string | null;
  /** Shown on odd steps (previous player's strokes to decipher) */
  strokesToGuess: CanvasStroke[] | null;
  alreadySubmitted: boolean;
}

export interface TelestrationsServerSecrets {
  books: TelestrationsBook[];
  pendingSubmissions: Record<string, TelestrationsEntry>;
}

type TelestrationsBundle = EngineStateBundle<
  TelestrationsPublicState,
  TelestrationsPrivateState,
  TelestrationsServerSecrets
>;

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function getBookIndexForSeat(seatIndex: number, step: number, count: number): number {
  return (((seatIndex - step) % count) + count) % count;
}

function buildPrivateMap(
  playerOrder: readonly string[],
  books: readonly TelestrationsBook[],
  step: number,
  submittedSet: ReadonlySet<string>
): Record<string, TelestrationsPrivateState> {
  const stepKind: "draw" | "guess" = step % 2 === 0 ? "draw" : "guess";
  const count = playerOrder.length;
  const map: Record<string, TelestrationsPrivateState> = {};

  playerOrder.forEach((pid, seatIdx) => {
    const book = books[getBookIndexForSeat(seatIdx, step, count)];
    const lastEntry = book?.entries[book.entries.length - 1];

    let promptToDrawEn: string | null = null;
    let promptToDrawId: string | null = null;
    let strokesToGuess: CanvasStroke[] | null = null;

    if (stepKind === "draw" && lastEntry) {
      if (lastEntry.kind === "prompt") {
        promptToDrawEn = lastEntry.textEn;
        promptToDrawId = lastEntry.textId;
      } else if (lastEntry.kind === "guess") {
        promptToDrawEn = lastEntry.text;
        promptToDrawId = lastEntry.text;
      }
    } else if (stepKind === "guess" && lastEntry?.kind === "drawing") {
      strokesToGuess = lastEntry.strokes;
    }

    map[pid] = {
      step,
      stepKind,
      promptToDrawEn,
      promptToDrawId,
      strokesToGuess,
      alreadySubmitted: submittedSet.has(pid),
    };
  });

  return map;
}

function sanitizeStrokes(raw: unknown, authorId: string): CanvasStroke[] {
  if (!Array.isArray(raw)) return [];
  const safe: CanvasStroke[] = [];
  for (let i = 0; i < Math.min(raw.length, 40); i++) {
    const item = raw[i] as Partial<CanvasStroke> | null;
    if (!item || !Array.isArray(item.points)) continue;
    const pts = item.points
      .filter(
        (pt): pt is { x: number; y: number } =>
          Boolean(pt && typeof pt.x === "number" && typeof pt.y === "number")
      )
      .slice(0, 120)
      .map((pt) => ({
        x: Math.max(0, Math.min(1, Number(pt.x.toFixed(4)))),
        y: Math.max(0, Math.min(1, Number(pt.y.toFixed(4)))),
      }));
    if (pts.length === 0) continue;
    safe.push({
      id: typeof item.id === "string" ? item.id.slice(0, 32) : `st_${i}`,
      playerId: authorId,
      color: typeof item.color === "string" ? item.color.slice(0, 16) : "#141A22",
      width: typeof item.width === "number" ? Math.max(2, Math.min(14, item.width)) : 4,
      points: pts,
    });
  }
  return safe;
}

function commitStepAndAdvance(
  publicState: TelestrationsPublicState,
  secrets: TelestrationsServerSecrets,
  ctx: GameEngineContext
): TelestrationsBundle {
  const count = publicState.playerOrder.length;
  const nextBooks: TelestrationsBook[] = secrets.books.map((book) => ({
    ownerId: book.ownerId,
    entries: [...book.entries],
  }));

  publicState.playerOrder.forEach((pid, seatIdx) => {
    const bookIdx = getBookIndexForSeat(seatIdx, publicState.step, count);
    const sub = secrets.pendingSubmissions[pid];
    if (sub) {
      nextBooks[bookIdx].entries.push(sub);
    } else if (publicState.stepKind === "draw") {
      nextBooks[bookIdx].entries.push({
        kind: "drawing",
        authorId: pid,
        strokes: [],
      });
    } else {
      nextBooks[bookIdx].entries.push({
        kind: "guess",
        authorId: pid,
        text: "???",
      });
    }
  });

  const nextStep = publicState.step + 1;
  if (nextStep >= publicState.totalSteps) {
    return {
      phase: "gallery",
      publicState: {
        ...publicState,
        step: nextStep,
        submittedPlayerIds: [],
        revealedBooks: nextBooks,
        galleryBookIndex: 0,
        galleryRevealCount: 2,
        notice: "All sketchbooks are complete! Step through every hilarious chain reaction.",
        turnEndsAt: null,
      },
      privateStates: {},
      serverSecrets: {
        books: nextBooks,
        pendingSubmissions: {},
      },
      outcome: null,
    };
  }

  const nextKind: "draw" | "guess" = nextStep % 2 === 0 ? "draw" : "guess";
  return {
    phase: "active_step",
    publicState: {
      ...publicState,
      step: nextStep,
      stepKind: nextKind,
      submittedPlayerIds: [],
      notice:
        nextKind === "draw"
          ? `Step ${nextStep + 1}/${publicState.totalSteps}: Draw the guess you just received!`
          : `Step ${nextStep + 1}/${publicState.totalSteps}: Guess what the previous player sketched!`,
      turnEndsAt: computeDeadline(ctx),
    },
    privateStates: buildPrivateMap(
      publicState.playerOrder,
      nextBooks,
      nextStep,
      new Set()
    ),
    serverSecrets: {
      books: nextBooks,
      pendingSubmissions: {},
    },
    outcome: null,
  };
}

export const telestrationsEngine: GameEngine<
  TelestrationsPublicState,
  TelestrationsPrivateState,
  TelestrationsServerSecrets
> = {
  id: "telestrations",

  init(ctx) {
    const playerOrder = shuffleArray(ctx.players.slice(0, 12).map((p) => p.id));
    const prompts: TelestrationsPrompt[] = shuffleArray([...TELESTRATIONS_PROMPTS]);

    // Always an even step count (4 or 6) so every chain finishes on a Guess!
    const totalSteps = playerOrder.length >= 6 ? 6 : 4;

    const books: TelestrationsBook[] = playerOrder.map((pid, idx) => {
      const pr = prompts[idx % prompts.length];
      return {
        ownerId: pid,
        entries: [
          {
            kind: "prompt",
            authorId: pid,
            textEn: pr.en,
            textId: pr.id,
          },
        ],
      };
    });

    return {
      phase: "active_step",
      publicState: {
        playerOrder,
        step: 0,
        totalSteps,
        stepKind: "draw",
        submittedPlayerIds: [],
        revealedBooks: null,
        galleryBookIndex: 0,
        galleryRevealCount: 2,
        favoriteVotes: {},
        notice: `Step 1/${totalSteps}: Secretly draw your starting prompt!`,
        turnEndsAt: computeDeadline(ctx),
      },
      privateStates: buildPrivateMap(playerOrder, books, 0, new Set()),
      serverSecrets: {
        books,
        pendingSubmissions: {},
      },
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx): TelestrationsBundle {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;

    switch (action.type) {
      case "SUBMIT_STEP": {
        if (phase !== "active_step") return current;
        const submitterId =
          ctx.mode === "local" && typeof action.payload?.playerId === "string"
            ? action.payload.playerId
            : actorId;
        if (!publicState.playerOrder.includes(submitterId)) return current;

        let entry: TelestrationsEntry;
        if (publicState.stepKind === "draw") {
          const strokes = sanitizeStrokes(action.payload?.strokes, submitterId);
          entry = {
            kind: "drawing",
            authorId: submitterId,
            strokes,
          };
        } else {
          const rawText =
            typeof action.payload?.guess === "string"
              ? action.payload.guess.trim().slice(0, 64)
              : "";
          if (!rawText) return current;
          entry = {
            kind: "guess",
            authorId: submitterId,
            text: rawText,
          };
        }

        const nextPending = {
          ...serverSecrets.pendingSubmissions,
          [submitterId]: entry,
        };
        const submittedPlayerIds = Object.keys(nextPending);
        const nextSecrets: TelestrationsServerSecrets = {
          ...serverSecrets,
          pendingSubmissions: nextPending,
        };

        if (submittedPlayerIds.length >= publicState.playerOrder.length) {
          return commitStepAndAdvance(publicState, nextSecrets, ctx);
        }

        return {
          ...current,
          publicState: {
            ...publicState,
            submittedPlayerIds,
          },
          privateStates: buildPrivateMap(
            publicState.playerOrder,
            serverSecrets.books,
            publicState.step,
            new Set(submittedPlayerIds)
          ),
          serverSecrets: nextSecrets,
        };
      }

      case "GALLERY_STEP": {
        if (phase !== "gallery" || !publicState.revealedBooks) return current;
        const currentBook = publicState.revealedBooks[publicState.galleryBookIndex];
        if (!currentBook) return current;

        if (publicState.galleryRevealCount < currentBook.entries.length) {
          return {
            ...current,
            publicState: {
              ...publicState,
              galleryRevealCount: publicState.galleryRevealCount + 1,
            },
          };
        }

        const nextBookIdx =
          (publicState.galleryBookIndex + 1) % publicState.revealedBooks.length;
        return {
          ...current,
          publicState: {
            ...publicState,
            galleryBookIndex: nextBookIdx,
            galleryRevealCount: 2,
          },
        };
      }

      case "GALLERY_SELECT_BOOK": {
        if (phase !== "gallery" || !publicState.revealedBooks) return current;
        const idx = Math.floor(Number(action.payload?.bookIndex ?? 0));
        if (idx < 0 || idx >= publicState.revealedBooks.length) return current;
        return {
          ...current,
          publicState: {
            ...publicState,
            galleryBookIndex: idx,
            galleryRevealCount: 2,
          },
        };
      }

      case "VOTE_FAVORITE": {
        if (phase !== "gallery") return current;
        const ownerId =
          typeof action.payload?.ownerId === "string" ? action.payload.ownerId : "";
        if (!publicState.playerOrder.includes(ownerId)) return current;
        return {
          ...current,
          publicState: {
            ...publicState,
            favoriteVotes: {
              ...publicState.favoriteVotes,
              [actorId]: ownerId,
            },
          },
        };
      }

      case "FINISH_GALLERY": {
        if (phase !== "gallery") return current;
        const tallies: Record<string, number> = {};
        for (const ownerId of Object.values(publicState.favoriteVotes)) {
          tallies[ownerId] = (tallies[ownerId] ?? 0) + 1;
        }
        const topVotes = Math.max(0, ...Object.values(tallies));
        const winnerIds =
          topVotes > 0
            ? publicState.playerOrder.filter((id) => (tallies[id] ?? 0) === topVotes)
            : [...publicState.playerOrder];
        const scoreDeltas: Record<string, number> = {};
        for (const id of publicState.playerOrder) {
          scoreDeltas[id] = winnerIds.includes(id) ? 2 : 1;
        }
        const winnerNames =
          topVotes > 0
            ? winnerIds
                .map((id) => ctx.players.find((p) => p.id === id)?.nickname ?? "Artist")
                .join(" & ")
            : "Everyone";

        const outcome: GameOutcome = {
          headline:
            topVotes > 0
              ? `${winnerNames} Had the Funniest Sketchbook!`
              : "Sketchbook Gallery Complete!",
          subheadline: `Completed ${publicState.playerOrder.length} chaotic drawing-and-guessing chains.`,
          winnerIds,
          scoreDeltas,
          highlights: [
            { label: "Sketchbooks", value: String(publicState.playerOrder.length) },
            { label: "Chain Length", value: `${publicState.totalSteps + 1} pages` },
          ],
        };

        return {
          phase: "gameover",
          publicState: {
            ...publicState,
            turnEndsAt: null,
          },
          privateStates: {},
          serverSecrets,
          outcome,
        };
      }

      default:
        return current;
    }
  },
};
