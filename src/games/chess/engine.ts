import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";

export type ChessColor = "w" | "b";
export type ChessPieceType = "p" | "n" | "b" | "r" | "q" | "k";

export interface ChessPiece {
  id: string;
  color: ChessColor;
  type: ChessPieceType;
}

export interface ChessCoord {
  r: number;
  c: number;
}

export interface ChessMove {
  from: ChessCoord;
  to: ChessCoord;
  promotion?: "q" | "r" | "b" | "n";
  isCastle?: "king" | "queen";
  isEnPassant?: boolean;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessPublicState {
  /** 8x8 grid: row 0 = Black's back rank (rank 8), row 7 = White's back rank (rank 1) */
  board: (ChessPiece | null)[][];
  playerOrder: [string, string]; // [White playerId, Black playerId]
  turn: ChessColor;
  castling: CastlingRights;
  enPassantTarget: ChessCoord | null;
  inCheck: boolean;
  capturedByWhite: ChessPieceType[];
  capturedByBlack: ChessPieceType[];
  lastMove: { from: ChessCoord; to: ChessCoord; notation: string; seq: number } | null;
  moveCount: number;
  turnEndsAt: number | null;
}

type ChessBundle = EngineStateBundle<
  ChessPublicState,
  Record<string, never>,
  Record<string, never>
>;

const PIECE_VALUES: Record<ChessPieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

function createInitialBoard(): (ChessPiece | null)[][] {
  const board: (ChessPiece | null)[][] = Array.from({ length: 8 }, () =>
    Array<ChessPiece | null>(8).fill(null)
  );
  const backRank: ChessPieceType[] = ["r", "n", "b", "q", "k", "b", "n", "r"];
  for (let c = 0; c < 8; c++) {
    board[0][c] = { id: `b_${backRank[c]}_${c}`, color: "b", type: backRank[c] };
    board[1][c] = { id: `b_p_${c}`, color: "b", type: "p" };
    board[6][c] = { id: `w_p_${c}`, color: "w", type: "p" };
    board[7][c] = { id: `w_${backRank[c]}_${c}`, color: "w", type: backRank[c] };
  }
  return board;
}

function cloneBoard(board: (ChessPiece | null)[][]): (ChessPiece | null)[][] {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function findKing(board: (ChessPiece | null)[][], color: ChessColor): ChessCoord | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === "k") return { r, c };
    }
  }
  return null;
}

export function isSquareAttacked(
  board: (ChessPiece | null)[][],
  r: number,
  c: number,
  byColor: ChessColor
): boolean {
  // Pawn attacks
  const pawnSourceRow = byColor === "w" ? r + 1 : r - 1;
  if (inBounds(pawnSourceRow, c - 1)) {
    const p = board[pawnSourceRow][c - 1];
    if (p && p.color === byColor && p.type === "p") return true;
  }
  if (inBounds(pawnSourceRow, c + 1)) {
    const p = board[pawnSourceRow][c + 1];
    if (p && p.color === byColor && p.type === "p") return true;
  }

  // Knight attacks
  const knightOffsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const nr = r + dr;
    const nc = c + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === "n") return true;
    }
  }

  // King adjacency
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p && p.color === byColor && p.type === "k") return true;
      }
    }
  }

  // Rook / Queen orthogonal rays
  const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of ortho) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === "r" || p.type === "q")) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  // Bishop / Queen diagonal rays
  const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diag) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === "b" || p.type === "q")) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

function isKingInCheck(board: (ChessPiece | null)[][], color: ChessColor): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king.r, king.c, color === "w" ? "b" : "w");
}

function applyRawMove(
  board: (ChessPiece | null)[][],
  move: ChessMove
): {
  nextBoard: (ChessPiece | null)[][];
  captured: ChessPieceType | null;
} {
  const nextBoard = cloneBoard(board);
  const piece = nextBoard[move.from.r][move.from.c];
  if (!piece) return { nextBoard, captured: null };

  let captured: ChessPieceType | null = nextBoard[move.to.r][move.to.c]?.type ?? null;
  nextBoard[move.from.r][move.from.c] = null;

  if (move.isEnPassant) {
    const capRow = move.from.r;
    captured = nextBoard[capRow][move.to.c]?.type ?? "p";
    nextBoard[capRow][move.to.c] = null;
  }

  if (move.isCastle === "king") {
    const rook = nextBoard[move.from.r][7];
    nextBoard[move.from.r][7] = null;
    nextBoard[move.from.r][5] = rook;
  } else if (move.isCastle === "queen") {
    const rook = nextBoard[move.from.r][0];
    nextBoard[move.from.r][0] = null;
    nextBoard[move.from.r][3] = rook;
  }

  const finalPiece: ChessPiece =
    piece.type === "p" && (move.to.r === 0 || move.to.r === 7)
      ? { ...piece, type: move.promotion ?? "q" }
      : piece;

  nextBoard[move.to.r][move.to.c] = finalPiece;
  return { nextBoard, captured };
}

function generatePseudoMoves(
  board: (ChessPiece | null)[][],
  color: ChessColor,
  castling: CastlingRights,
  enPassant: ChessCoord | null
): ChessMove[] {
  const moves: ChessMove[] = [];
  const opp: ChessColor = color === "w" ? "b" : "w";

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.color !== color) continue;

      if (p.type === "p") {
        const dir = color === "w" ? -1 : 1;
        const startRow = color === "w" ? 6 : 1;
        const r1 = r + dir;
        if (inBounds(r1, c) && !board[r1][c]) {
          moves.push({ from: { r, c }, to: { r: r1, c } });
          const r2 = r + dir * 2;
          if (r === startRow && !board[r2][c]) {
            moves.push({ from: { r, c }, to: { r: r2, c } });
          }
        }
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (!inBounds(r1, nc)) continue;
          const target = board[r1][nc];
          if (target && target.color === opp) {
            moves.push({ from: { r, c }, to: { r: r1, c: nc } });
          } else if (enPassant && enPassant.r === r1 && enPassant.c === nc) {
            moves.push({ from: { r, c }, to: { r: r1, c: nc }, isEnPassant: true });
          }
        }
      } else if (p.type === "n") {
        const jumps = [
          [-2, -1], [-2, 1], [-1, -2], [-1, 2],
          [1, -2], [1, 2], [2, -1], [2, 1],
        ];
        for (const [dr, dc] of jumps) {
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(nr, nc) && board[nr][nc]?.color !== color) {
            moves.push({ from: { r, c }, to: { r: nr, c: nc } });
          }
        }
      } else if (p.type === "k") {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (inBounds(nr, nc) && board[nr][nc]?.color !== color) {
              moves.push({ from: { r, c }, to: { r: nr, c: nc } });
            }
          }
        }
        // Castling checks
        const homeRow = color === "w" ? 7 : 0;
        if (r === homeRow && c === 4 && !isSquareAttacked(board, homeRow, 4, opp)) {
          const canK = color === "w" ? castling.wK : castling.bK;
          if (
            canK &&
            !board[homeRow][5] &&
            !board[homeRow][6] &&
            board[homeRow][7]?.type === "r" &&
            board[homeRow][7]?.color === color &&
            !isSquareAttacked(board, homeRow, 5, opp) &&
            !isSquareAttacked(board, homeRow, 6, opp)
          ) {
            moves.push({ from: { r, c }, to: { r: homeRow, c: 6 }, isCastle: "king" });
          }
          const canQ = color === "w" ? castling.wQ : castling.bQ;
          if (
            canQ &&
            !board[homeRow][1] &&
            !board[homeRow][2] &&
            !board[homeRow][3] &&
            board[homeRow][0]?.type === "r" &&
            board[homeRow][0]?.color === color &&
            !isSquareAttacked(board, homeRow, 3, opp) &&
            !isSquareAttacked(board, homeRow, 2, opp)
          ) {
            moves.push({ from: { r, c }, to: { r: homeRow, c: 2 }, isCastle: "queen" });
          }
        }
      } else {
        const dirs =
          p.type === "r"
            ? [[-1, 0], [1, 0], [0, -1], [0, 1]]
            : p.type === "b"
              ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
              : [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];
        for (const [dr, dc] of dirs) {
          let nr = r + dr;
          let nc = c + dc;
          while (inBounds(nr, nc)) {
            const target = board[nr][nc];
            if (!target) {
              moves.push({ from: { r, c }, to: { r: nr, c: nc } });
            } else {
              if (target.color === opp) {
                moves.push({ from: { r, c }, to: { r: nr, c: nc } });
              }
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
      }
    }
  }

  return moves;
}

export function getLegalChessMoves(
  board: (ChessPiece | null)[][],
  color: ChessColor,
  castling: CastlingRights,
  enPassant: ChessCoord | null
): ChessMove[] {
  const pseudo = generatePseudoMoves(board, color, castling, enPassant);
  return pseudo.filter((move) => {
    const { nextBoard } = applyRawMove(board, move);
    return !isKingInCheck(nextBoard, color);
  });
}

function updateCastlingRights(
  prev: CastlingRights,
  board: (ChessPiece | null)[][],
  move: ChessMove
): CastlingRights {
  const next = { ...prev };
  const piece = board[move.from.r][move.from.c];
  if (piece?.type === "k") {
    if (piece.color === "w") {
      next.wK = false;
      next.wQ = false;
    } else {
      next.bK = false;
      next.bQ = false;
    }
  }
  const touches = (r: number, c: number) =>
    (move.from.r === r && move.from.c === c) || (move.to.r === r && move.to.c === c);
  if (touches(7, 0)) next.wQ = false;
  if (touches(7, 7)) next.wK = false;
  if (touches(0, 0)) next.bQ = false;
  if (touches(0, 7)) next.bK = false;
  return next;
}

function formatAlgebraic(piece: ChessPiece, move: ChessMove, captured: boolean): string {
  const files = "abcdefgh";
  const dest = `${files[move.to.c]}${8 - move.to.r}`;
  if (move.isCastle === "king") return "O-O";
  if (move.isCastle === "queen") return "O-O-O";
  const prefix = piece.type === "p" ? (captured ? files[move.from.c] : "") : piece.type.toUpperCase();
  const cap = captured ? "×" : "";
  const promo = move.promotion ? `=${move.promotion.toUpperCase()}` : "";
  return `${prefix}${cap}${dest}${promo}`;
}

function hasInsufficientMaterial(board: (ChessPiece | null)[][]): boolean {
  const nonKings: ChessPieceType[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type !== "k") nonKings.push(p.type);
    }
  }
  if (nonKings.length === 0) return true;
  if (nonKings.length === 1 && (nonKings[0] === "b" || nonKings[0] === "n")) return true;
  return false;
}

// ============================================================================
// Fast Tactical Chess AI (Depth-3 Alpha-Beta + Center & Development Heuristics)
// ============================================================================

function evaluateChessBoard(board: (ChessPiece | null)[][], botColor: ChessColor): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      let val = PIECE_VALUES[p.type];
      // Encourage center control & forward pawn advancement
      const centerBonus = (3.5 - Math.abs(3.5 - r)) * 4 + (3.5 - Math.abs(3.5 - c)) * 5;
      if (p.type === "p") {
        const advance = p.color === "w" ? 6 - r : r - 1;
        val += advance * 12 + (c >= 2 && c <= 5 ? 8 : 0);
      } else if (p.type === "n" || p.type === "b") {
        val += centerBonus;
      }
      score += p.color === botColor ? val : -val;
    }
  }
  return score;
}

function alphaBetaChess(
  board: (ChessPiece | null)[][],
  turn: ChessColor,
  castling: CastlingRights,
  enPassant: ChessCoord | null,
  depth: number,
  alpha: number,
  beta: number,
  botColor: ChessColor
): { move: ChessMove | null; score: number } {
  const legal = getLegalChessMoves(board, turn, castling, enPassant);
  if (legal.length === 0) {
    if (isKingInCheck(board, turn)) {
      return {
        move: null,
        score: turn === botColor ? -99999 - depth : 99999 + depth,
      };
    }
    return { move: null, score: 0 };
  }

  if (depth === 0) {
    return { move: legal[0], score: evaluateChessBoard(board, botColor) };
  }

  // MVV capture ordering for sharp alpha-beta pruning
  legal.sort((a, b) => {
    const capA = board[a.to.r][a.to.c] ? PIECE_VALUES[board[a.to.r][a.to.c]!.type] : 0;
    const capB = board[b.to.r][b.to.c] ? PIECE_VALUES[board[b.to.r][b.to.c]!.type] : 0;
    return capB - capA;
  });

  const maximizing = turn === botColor;
  let bestMove = legal[0];
  let bestScore = maximizing ? -Infinity : Infinity;
  const nextTurn: ChessColor = turn === "w" ? "b" : "w";

  for (const move of legal) {
    const { nextBoard } = applyRawMove(board, move);
    const nextCastling = updateCastlingRights(castling, board, move);
    const res = alphaBetaChess(
      nextBoard,
      nextTurn,
      nextCastling,
      null,
      depth - 1,
      alpha,
      beta,
      botColor
    );
    if (maximizing) {
      if (res.score > bestScore) {
        bestScore = res.score;
        bestMove = move;
      }
      alpha = Math.max(alpha, bestScore);
      if (alpha >= beta) break;
    } else {
      if (res.score < bestScore) {
        bestScore = res.score;
        bestMove = move;
      }
      beta = Math.min(beta, bestScore);
      if (alpha >= beta) break;
    }
  }

  return { move: bestMove, score: bestScore };
}

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

export const chessEngine: GameEngine<
  ChessPublicState,
  Record<string, never>,
  Record<string, never>
> = {
  id: "chess",

  init(ctx) {
    const p1 = ctx.players[0]?.id ?? "w";
    const p2 = ctx.players[1]?.id ?? p1;
    return {
      phase: "playing",
      publicState: {
        board: createInitialBoard(),
        playerOrder: [p1, p2],
        turn: "w",
        castling: { wK: true, wQ: true, bK: true, bQ: true },
        enPassantTarget: null,
        inCheck: false,
        capturedByWhite: [],
        capturedByBlack: [],
        lastMove: null,
        moveCount: 0,
        turnEndsAt: computeDeadline(ctx),
      },
      privateStates: {},
      serverSecrets: {},
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx): ChessBundle {
    if (current.phase !== "playing") return current;
    const { publicState } = current;
    const activeId =
      publicState.turn === "w"
        ? publicState.playerOrder[0]
        : publicState.playerOrder[1];
    const activePlayer = ctx.players.find((p) => p.id === activeId);
    const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;

    if (action.type === "RESIGN") {
      if (actorId !== activeId && ctx.mode !== "local" && !isHost) return current;
      const winnerId =
        publicState.turn === "w"
          ? publicState.playerOrder[1]
          : publicState.playerOrder[0];
      const winnerName =
        ctx.players.find((p) => p.id === winnerId)?.nickname ?? "Opponent";
      const loserName = activePlayer?.nickname ?? "Player";
      return {
        phase: "gameover",
        publicState: { ...publicState, turnEndsAt: null },
        privateStates: {},
        serverSecrets: {},
        outcome: {
          headline: `${winnerName} Wins by Resignation!`,
          subheadline: `${loserName} tipped their King.`,
          winnerIds: [winnerId],
          scoreDeltas: { [winnerId]: 2 },
          highlights: [{ label: "Moves", value: String(publicState.moveCount) }],
        },
      };
    }

    if (action.type !== "MAKE_MOVE") return current;
    if (
      actorId !== activeId &&
      ctx.mode !== "local" &&
      !(activePlayer?.isBot && isHost)
    ) {
      return current;
    }

    const fr = Number(action.payload?.fromRow);
    const fc = Number(action.payload?.fromCol);
    const tr = Number(action.payload?.toRow);
    const tc = Number(action.payload?.toCol);
    const promo = action.payload?.promotion as "q" | "r" | "b" | "n" | undefined;

    const legalMoves = getLegalChessMoves(
      publicState.board,
      publicState.turn,
      publicState.castling,
      publicState.enPassantTarget
    );

    const matched = legalMoves.find(
      (m) => m.from.r === fr && m.from.c === fc && m.to.r === tr && m.to.c === tc
    );
    if (!matched) return current;

    const chosenMove: ChessMove = {
      ...matched,
      promotion: promo ?? "q",
    };

    const movingPiece = publicState.board[fr][fc]!;
    const { nextBoard, captured } = applyRawMove(publicState.board, chosenMove);
    const nextCastling = updateCastlingRights(
      publicState.castling,
      publicState.board,
      chosenMove
    );

    // En passant square if pawn advanced 2 ranks
    const nextEnPassant: ChessCoord | null =
      movingPiece.type === "p" && Math.abs(tr - fr) === 2
        ? { r: (fr + tr) / 2, c: fc }
        : null;

    const nextTurn: ChessColor = publicState.turn === "w" ? "b" : "w";
    const nextInCheck = isKingInCheck(nextBoard, nextTurn);
    const nextLegal = getLegalChessMoves(
      nextBoard,
      nextTurn,
      nextCastling,
      nextEnPassant
    );

    const capturedByWhite =
      captured && publicState.turn === "w"
        ? [...publicState.capturedByWhite, captured]
        : publicState.capturedByWhite;
    const capturedByBlack =
      captured && publicState.turn === "b"
        ? [...publicState.capturedByBlack, captured]
        : publicState.capturedByBlack;

    const notation =
      formatAlgebraic(movingPiece, chosenMove, Boolean(captured)) +
      (nextLegal.length === 0 && nextInCheck ? "#" : nextInCheck ? "+" : "");

    const seq = publicState.moveCount + 1;
    const updatedPublic: ChessPublicState = {
      ...publicState,
      board: nextBoard,
      turn: nextTurn,
      castling: nextCastling,
      enPassantTarget: nextEnPassant,
      inCheck: nextInCheck,
      capturedByWhite,
      capturedByBlack,
      lastMove: { from: chosenMove.from, to: chosenMove.to, notation, seq },
      moveCount: seq,
      turnEndsAt: computeDeadline(ctx),
    };

    // Checkmate
    if (nextLegal.length === 0 && nextInCheck) {
      const winnerName = activePlayer?.nickname ?? "Player";
      const outcome: GameOutcome = {
        headline: `Checkmate! ${winnerName} Wins!`,
        subheadline: `Delivered ${notation} on move ${Math.ceil(seq / 2)}.`,
        winnerIds: [activeId],
        scoreDeltas: { [activeId]: 3 },
        highlights: [
          { label: "Final Move", value: notation },
          { label: "Total Plies", value: String(seq) },
        ],
      };

      return {
        phase: "gameover",
        publicState: { ...updatedPublic, turnEndsAt: null },
        privateStates: {},
        serverSecrets: {},
        outcome,
      };
    }

    // Stalemate or Insufficient Material
    if (nextLegal.length === 0 || hasInsufficientMaterial(nextBoard) || seq >= 240) {
      const outcome: GameOutcome = {
        headline: "Drawn Match!",
        subheadline:
          nextLegal.length === 0
            ? "Stalemate — no legal moves available."
            : "Insufficient checkmating material.",
        winnerIds: [...publicState.playerOrder],
        scoreDeltas: {
          [publicState.playerOrder[0]]: 1,
          [publicState.playerOrder[1]]: 1,
        },
        highlights: [{ label: "Plies Played", value: String(seq) }],
      };

      return {
        phase: "gameover",
        publicState: { ...updatedPublic, turnEndsAt: null },
        privateStates: {},
        serverSecrets: {},
        outcome,
      };
    }

    return {
      ...current,
      publicState: updatedPublic,
    };
  },

  getBotAction(current, botId) {
    if (current.phase !== "playing") return null;
    const { publicState } = current;
    const activeId =
      publicState.turn === "w"
        ? publicState.playerOrder[0]
        : publicState.playerOrder[1];
    if (activeId !== botId) return null;

    const { move } = alphaBetaChess(
      publicState.board,
      publicState.turn,
      publicState.castling,
      publicState.enPassantTarget,
      3,
      -Infinity,
      Infinity,
      publicState.turn
    );
    if (!move) return null;

    return {
      type: "MAKE_MOVE",
      payload: {
        fromRow: move.from.r,
        fromCol: move.from.c,
        toRow: move.to.r,
        toCol: move.to.c,
        promotion: "q",
      },
    };
  },
};
