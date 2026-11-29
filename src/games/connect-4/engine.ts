import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";

export const CONNECT4_ROWS = 6;
export const CONNECT4_COLS = 7;

export type Connect4Cell = 0 | 1 | 2;

export interface Connect4PublicState {
  /** 6 rows (0 = top, 5 = bottom) x 7 columns */
  board: Connect4Cell[][];
  playerOrder: [string, string];
  currentTurnIndex: 0 | 1;
  lastMove: { row: number; col: number; slot: 1 | 2; seq: number } | null;
  winningCells: Array<[number, number]> | null;
  isDraw: boolean;
  winnerId: string | null;
  turnEndsAt: number | null;
}

type Connect4Bundle = EngineStateBundle<
  Connect4PublicState,
  Record<string, never>,
  Record<string, never>
>;

function createEmptyBoard(): Connect4Cell[][] {
  return Array.from({ length: CONNECT4_ROWS }, () =>
    Array<Connect4Cell>(CONNECT4_COLS).fill(0)
  );
}

function cloneBoard(board: Connect4Cell[][]): Connect4Cell[][] {
  return board.map((row) => [...row]);
}

function getDropRow(board: Connect4Cell[][], col: number): number {
  if (col < 0 || col >= CONNECT4_COLS) return -1;
  for (let r = CONNECT4_ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) return r;
  }
  return -1;
}

function findWinningFour(
  board: Connect4Cell[][],
  slot: 1 | 2
): Array<[number, number]> | null {
  const dirs: Array<[number, number]> = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  for (let r = 0; r < CONNECT4_ROWS; r++) {
    for (let c = 0; c < CONNECT4_COLS; c++) {
      if (board[r][c] !== slot) continue;
      for (const [dr, dc] of dirs) {
        const line: Array<[number, number]> = [[r, c]];
        for (let step = 1; step < 4; step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (
            nr >= 0 &&
            nr < CONNECT4_ROWS &&
            nc >= 0 &&
            nc < CONNECT4_COLS &&
            board[nr][nc] === slot
          ) {
            line.push([nr, nc]);
          } else {
            break;
          }
        }
        if (line.length === 4) return line;
      }
    }
  }
  return null;
}

function isBoardFull(board: Connect4Cell[][]): boolean {
  return board[0].every((cell) => cell !== 0);
}

// ============================================================================
// Tactical Minimax Alpha-Beta AI (Depth 5) for Solo / Local Bot Challenges
// ============================================================================

function scoreWindow(window: Connect4Cell[], botSlot: 1 | 2): number {
  const oppSlot: 1 | 2 = botSlot === 1 ? 2 : 1;
  let botCount = 0;
  let oppCount = 0;
  let emptyCount = 0;

  for (const v of window) {
    if (v === botSlot) botCount++;
    else if (v === oppSlot) oppCount++;
    else emptyCount++;
  }

  if (botCount === 4) return 10000;
  if (botCount === 3 && emptyCount === 1) return 14;
  if (botCount === 2 && emptyCount === 2) return 4;
  if (oppCount === 3 && emptyCount === 1) return -18;
  if (oppCount === 2 && emptyCount === 2) return -3;
  return 0;
}

function evaluateBoard(board: Connect4Cell[][], botSlot: 1 | 2): number {
  let score = 0;
  // Center column dominance bonus
  const centerCol = Math.floor(CONNECT4_COLS / 2);
  let centerCount = 0;
  for (let r = 0; r < CONNECT4_ROWS; r++) {
    if (board[r][centerCol] === botSlot) centerCount++;
  }
  score += centerCount * 6;

  // Horizontal
  for (let r = 0; r < CONNECT4_ROWS; r++) {
    for (let c = 0; c <= CONNECT4_COLS - 4; c++) {
      score += scoreWindow(
        [board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]],
        botSlot
      );
    }
  }
  // Vertical
  for (let c = 0; c < CONNECT4_COLS; c++) {
    for (let r = 0; r <= CONNECT4_ROWS - 4; r++) {
      score += scoreWindow(
        [board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]],
        botSlot
      );
    }
  }
  // Diagonals
  for (let r = 0; r <= CONNECT4_ROWS - 4; r++) {
    for (let c = 0; c <= CONNECT4_COLS - 4; c++) {
      score += scoreWindow(
        [board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]],
        botSlot
      );
      score += scoreWindow(
        [board[r + 3][c], board[r + 2][c + 1], board[r + 1][c + 2], board[r][c + 3]],
        botSlot
      );
    }
  }
  return score;
}

const COL_SEARCH_ORDER = [3, 2, 4, 1, 5, 0, 6];

function minimax(
  board: Connect4Cell[][],
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  botSlot: 1 | 2
): { col: number; score: number } {
  const oppSlot: 1 | 2 = botSlot === 1 ? 2 : 1;

  if (findWinningFour(board, botSlot)) return { col: -1, score: 100000 + depth };
  if (findWinningFour(board, oppSlot)) return { col: -1, score: -100000 - depth };

  const validCols = COL_SEARCH_ORDER.filter((c) => getDropRow(board, c) !== -1);
  if (validCols.length === 0) return { col: -1, score: 0 };
  if (depth === 0) return { col: validCols[0], score: evaluateBoard(board, botSlot) };

  let bestCol = validCols[0];

  if (maximizing) {
    let value = -Infinity;
    for (const col of validCols) {
      const row = getDropRow(board, col);
      board[row][col] = botSlot;
      const candidate = minimax(board, depth - 1, alpha, beta, false, botSlot).score;
      board[row][col] = 0;
      if (candidate > value) {
        value = candidate;
        bestCol = col;
      }
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return { col: bestCol, score: value };
  }

  let value = Infinity;
  for (const col of validCols) {
    const row = getDropRow(board, col);
    board[row][col] = oppSlot;
    const candidate = minimax(board, depth - 1, alpha, beta, true, botSlot).score;
    board[row][col] = 0;
    if (candidate < value) {
      value = candidate;
      bestCol = col;
    }
    beta = Math.min(beta, value);
    if (alpha >= beta) break;
  }
  return { col: bestCol, score: value };
}

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

export const connect4Engine: GameEngine<
  Connect4PublicState,
  Record<string, never>,
  Record<string, never>
> = {
  id: "connect-4",

  init(ctx) {
    const p1 = ctx.players[0]?.id ?? "p1";
    const p2 = ctx.players[1]?.id ?? p1;
    return {
      phase: "playing",
      publicState: {
        board: createEmptyBoard(),
        playerOrder: [p1, p2],
        currentTurnIndex: 0,
        lastMove: null,
        winningCells: null,
        isDraw: false,
        winnerId: null,
        turnEndsAt: computeDeadline(ctx),
      },
      privateStates: {},
      serverSecrets: {},
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx): Connect4Bundle {
    if (current.phase !== "playing" || action.type !== "DROP_DISC") {
      return current;
    }

    const { publicState } = current;
    const activeId = publicState.playerOrder[publicState.currentTurnIndex];
    const activePlayer = ctx.players.find((p) => p.id === activeId);
    const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;

    if (
      actorId !== activeId &&
      ctx.mode !== "local" &&
      !(activePlayer?.isBot && isHost)
    ) {
      return current;
    }

    const col = typeof action.payload?.col === "number" ? Math.floor(action.payload.col) : -1;
    const row = getDropRow(publicState.board, col);
    if (row === -1) return current;

    const slot: 1 | 2 = publicState.currentTurnIndex === 0 ? 1 : 2;
    const nextBoard = cloneBoard(publicState.board);
    nextBoard[row][col] = slot;

    const seq = (publicState.lastMove?.seq ?? 0) + 1;
    const lastMove = { row, col, slot, seq };
    const winLine = findWinningFour(nextBoard, slot);

    if (winLine) {
      const winnerName = activePlayer?.nickname ?? "Player";
      const outcome: GameOutcome = {
        headline: `${winnerName} Connected 4!`,
        subheadline: "A crisp four-in-a-row victory across the grid.",
        winnerIds: [activeId],
        scoreDeltas: { [activeId]: 2 },
        highlights: [
          { label: "Winning Column", value: `Col ${col + 1}` },
          { label: "Total Discs", value: String(seq) },
        ],
      };

      return {
        phase: "gameover",
        publicState: {
          ...publicState,
          board: nextBoard,
          lastMove,
          winningCells: winLine,
          winnerId: activeId,
          turnEndsAt: null,
        },
        privateStates: {},
        serverSecrets: {},
        outcome,
      };
    }

    if (isBoardFull(nextBoard)) {
      const outcome: GameOutcome = {
        headline: "Deadlocked Draw!",
        subheadline: "All 42 discs dropped with neither player giving an inch.",
        winnerIds: [...publicState.playerOrder],
        scoreDeltas: {
          [publicState.playerOrder[0]]: 1,
          [publicState.playerOrder[1]]: 1,
        },
        highlights: [{ label: "Discs Played", value: "42 / 42" }],
      };

      return {
        phase: "gameover",
        publicState: {
          ...publicState,
          board: nextBoard,
          lastMove,
          isDraw: true,
          turnEndsAt: null,
        },
        privateStates: {},
        serverSecrets: {},
        outcome,
      };
    }

    const nextTurnIndex: 0 | 1 = publicState.currentTurnIndex === 0 ? 1 : 0;

    return {
      ...current,
      publicState: {
        ...publicState,
        board: nextBoard,
        currentTurnIndex: nextTurnIndex,
        lastMove,
        turnEndsAt: computeDeadline(ctx),
      },
    };
  },

  getBotAction(current, botId) {
    if (current.phase !== "playing") return null;
    const { publicState } = current;
    const activeId = publicState.playerOrder[publicState.currentTurnIndex];
    if (activeId !== botId) return null;

    const botSlot: 1 | 2 = publicState.currentTurnIndex === 0 ? 1 : 2;
    const scratch = cloneBoard(publicState.board);
    const { col } = minimax(scratch, 5, -Infinity, Infinity, true, botSlot);
    if (col < 0) return null;

    return { type: "DROP_DISC", payload: { col } };
  },
};
