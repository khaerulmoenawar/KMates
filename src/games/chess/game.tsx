"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Bot, Flag, RotateCw } from "lucide-react";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { CountdownPill } from "@/components/ui/countdown-pill";
import { ShakeBox } from "@/components/ui/phase-stage";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { cn } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import {
  getLegalChessMoves,
  type ChessColor,
  type ChessCoord,
  type ChessPieceType,
  type ChessPublicState,
} from "./engine";

const PIECE_GLYPH: Record<ChessColor, Record<ChessPieceType, string>> = {
  w: { k: "♔", q: "♕", r: "♖", b: "♗", n: "♘", p: "♙" },
  b: { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" },
};

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

export default function ChessGame({ session }: GameComponentProps) {
  const { liteMode, locale } = useSettings();
  const state = session.publicState as ChessPublicState | null;
  const isId = locale === "id";

  const [selectedSq, setSelectedSq] = useState<ChessCoord | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{
    from: ChessCoord;
    to: ChessCoord;
  } | null>(null);
  const [manualFlip, setManualFlip] = useState(false);
  const lastMoveSeqRef = useRef(0);

  useEffect(() => {
    const seq = state?.lastMove?.seq ?? 0;
    if (seq > lastMoveSeqRef.current) {
      lastMoveSeqRef.current = seq;
      const isCapture = Boolean(state?.lastMove?.notation.includes("x"));
      soundFx.play(state?.inCheck || isCapture ? "capture" : "tap");
    }
  }, [state?.lastMove?.seq, state?.inCheck, state?.lastMove?.notation]);

  const legalMoves = useMemo(() => {
    if (!state) return [];
    return getLegalChessMoves(
      state.board,
      state.turn,
      state.castling,
      state.enPassantTarget
    );
  }, [state]);

  if (!state) return null;

  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("chess")}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const whitePlayer = playerMap.get(state.playerOrder[0]);
  const blackPlayer = playerMap.get(state.playerOrder[1]);
  const activeId =
    state.turn === "w" ? state.playerOrder[0] : state.playerOrder[1];
  const activePlayer = playerMap.get(activeId);

  const canMove =
    !activePlayer?.isBot &&
    !session.isBusy &&
    (session.mode === "local" || session.me?.id === activeId);

  const onlineAmBlack =
    session.mode === "online" && session.me?.id === state.playerOrder[1];
  const flipped = onlineAmBlack ? !manualFlip : manualFlip;

  const selectedMoves = selectedSq
    ? legalMoves.filter(
        (m) => m.from.r === selectedSq.r && m.from.c === selectedSq.c
      )
    : [];

  const handleSquareClick = (r: number, c: number) => {
    if (!canMove) return;

    // 1. If clicking a legal destination for the currently selected piece
    if (selectedSq) {
      const targetMove = selectedMoves.find(
        (m) => m.to.r === r && m.to.c === c
      );
      if (targetMove) {
        const piece = state.board[selectedSq.r][selectedSq.c];
        if (piece?.type === "p" && (r === 0 || r === 7)) {
          setPendingPromo({ from: selectedSq, to: { r, c } });
          return;
        }
        const isCaptureMove = Boolean(state.board[r][c]);
        session.broadcastAnimationCue({
          type: isCaptureMove ? "piece_capture" : "piece_move",
          actorId: activeId,
        });
        void session.dispatch({
          type: "MAKE_MOVE",
          payload: {
            fromRow: selectedSq.r,
            fromCol: selectedSq.c,
            toRow: r,
            toCol: c,
          },
        });
        setSelectedSq(null);
        return;
      }
    }

    // 2. Otherwise select own piece on this square
    const piece = state.board[r][c];
    if (piece && piece.color === state.turn) {
      soundFx.play("tap");
      setSelectedSq({ r, c });
    } else {
      setSelectedSq(null);
    }
  };

  const renderRows = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const renderCols = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const impactShakeKey =
    state.inCheck || state.lastMove?.notation.includes("x")
      ? state.lastMove?.seq ?? 0
      : 0;

  return (
    <div className="h-full flex flex-col lg:flex-row max-w-6xl mx-auto w-full px-2.5 sm:px-4 py-2.5 gap-3">
      {/* Main 8x8 Chessboard */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <ShakeBox
          triggerKey={impactShakeKey}
          className="touch-surface relative w-full max-w-[min(92vw,560px)] aspect-square rounded-2xl overflow-hidden border-2 border-white/15 shadow-2xl grid grid-cols-8 grid-rows-8"
        >
          {renderRows.map((r) =>
            renderCols.map((c) => {
              const piece = state.board[r][c];
              const isLight = (r + c) % 2 === 0;
              const isSelected = selectedSq?.r === r && selectedSq?.c === c;
              const isLegalDest = selectedMoves.some(
                (m) => m.to.r === r && m.to.c === c
              );
              const isLast =
                (state.lastMove?.from.r === r && state.lastMove?.from.c === c) ||
                (state.lastMove?.to.r === r && state.lastMove?.to.c === c);
              const isCheckedKing =
                state.inCheck &&
                piece?.type === "k" &&
                piece.color === state.turn;

              return (
                <button
                  key={`${r}_${c}`}
                  type="button"
                  onClick={() => handleSquareClick(r, c)}
                  aria-label={`${FILES[c]}${8 - r}`}
                  className={cn(
                    "relative flex items-center justify-center select-none cursor-pointer focus-visible:outline-none",
                    isLight ? "bg-[#2C3745]" : "bg-[#18202B]",
                    isLast && "bg-brass/25",
                    isSelected && "bg-emerald/35",
                    isCheckedKing && "bg-crimson/45"
                  )}
                >
                  {/* Coordinate labels on bottom/left edges */}
                  {c === renderCols[0] && (
                    <span className="absolute top-0.5 left-1 font-mono text-[9px] text-ink-muted pointer-events-none">
                      {8 - r}
                    </span>
                  )}
                  {r === renderRows[7] && (
                    <span className="absolute bottom-0.5 right-1 font-mono text-[9px] text-ink-muted pointer-events-none">
                      {FILES[c]}
                    </span>
                  )}

                  {/* Legal Move Indicator */}
                  {isLegalDest && !piece && (
                    <span className="w-[30%] h-[30%] rounded-full bg-emerald/75 pointer-events-none" />
                  )}
                  {isLegalDest && piece && (
                    <span className="absolute inset-1 rounded-full border-[3px] border-crimson/85 pointer-events-none" />
                  )}

                  {/* Spring-Animated Piece */}
                  {piece && (
                    <motion.span
                      layoutId={`chess_${piece.id}`}
                      transition={
                        liteMode
                          ? { duration: 0.08 }
                          : { type: "spring", stiffness: 320, damping: 26 }
                      }
                      className={cn(
                        "text-2xl sm:text-4xl leading-none drop-shadow-sm pointer-events-none will-change-transform",
                        piece.color === "w" ? "text-[#F8F5EE]" : "text-[#E5A93C]"
                      )}
                    >
                      {PIECE_GLYPH[piece.color][piece.type]}
                    </motion.span>
                  )}
                </button>
              );
            })
          )}
        </ShakeBox>
      </div>

      {/* Right / Bottom Match Panel */}
      <div className="shrink-0 lg:w-80 flex flex-col gap-2.5 justify-between">
        {/* Players & Captured Trays */}
        <div className="surface-card rounded-2xl p-3.5 space-y-2.5">
          {[
            { player: whitePlayer, color: "w" as const, captured: state.capturedByWhite },
            { player: blackPlayer, color: "b" as const, captured: state.capturedByBlack },
          ].map(({ player, color, captured }) => {
            if (!player) return null;
            const isTurn = state.turn === color;
            const oppColor: ChessColor = color === "w" ? "b" : "w";
            return (
              <div
                key={color}
                className={cn(
                  "rounded-xl px-3 py-2 border space-y-1",
                  isTurn
                    ? "bg-brass/15 border-brass text-ink-primary"
                    : "bg-table-elevated/50 border-white/6 text-ink-secondary"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <AvatarBadge
                      avatar={player.avatar}
                      color={color === "w" ? "#F5F2EB" : "#E5A93C"}
                      size="xs"
                      isBot={player.isBot}
                      isActiveTurn={isTurn}
                    />
                    <span className="text-xs font-semibold truncate">
                      {player.nickname} ({color === "w" ? (isId ? "Putih" : "White") : isId ? "Hitam" : "Black"})
                    </span>
                  </div>
                  {isTurn && state.inCheck && (
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-crimson text-white">
                      {isId ? "SKAK!" : "CHECK!"}
                    </span>
                  )}
                </div>
                {captured.length > 0 && (
                  <p className="text-sm leading-none tracking-tight text-ink-muted">
                    {captured.map((t, i) => (
                      <span key={i}>{PIECE_GLYPH[oppColor][t]}</span>
                    ))}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Pawn Promotion Picker (shown when pawn reaches back rank) */}
        {pendingPromo && (
          <div className="surface-card rounded-2xl p-3.5 border-2 border-brass space-y-2">
            <p className="text-xs font-mono uppercase text-brass text-center font-bold">
              {isId ? "Promosi Pion — Pilih Bidak:" : "Pawn Promotion — Choose Piece:"}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {(["q", "r", "b", "n"] as const).map((promo) => (
                <Button
                  key={promo}
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    void session.dispatch({
                      type: "MAKE_MOVE",
                      payload: {
                        fromRow: pendingPromo.from.r,
                        fromCol: pendingPromo.from.c,
                        toRow: pendingPromo.to.r,
                        toCol: pendingPromo.to.c,
                        promotion: promo,
                      },
                    });
                    setPendingPromo(null);
                    setSelectedSq(null);
                  }}
                >
                  <span className="text-xl">{PIECE_GLYPH[state.turn][promo]}</span>
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Turn Status, Clock & Controls */}
        <div className="surface-card rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs text-ink-secondary">
              {activePlayer?.isBot ? (
                <span className="inline-flex items-center gap-1.5 text-teal font-semibold">
                  <Bot className="w-4 h-4" />
                  {activePlayer.nickname} {isId ? "sedang berpikir..." : "thinking..."}
                </span>
              ) : (
                <span>
                  {state.lastMove
                    ? `${isId ? "Langkah:" : "Last:"} ${state.lastMove.notation}`
                    : isId
                      ? "Putih jalan duluan."
                      : "White moves first."}
                </span>
              )}
            </div>

            <CountdownPill endsAt={state.turnEndsAt} />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setManualFlip((v) => !v)}
            >
              <RotateCw className="w-4 h-4" />
              {isId ? "Putar Papan" : "Flip Board"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={!canMove}
              onClick={() => void session.dispatch({ type: "RESIGN" })}
              className="text-crimson hover:bg-crimson/10"
            >
              <Flag className="w-4 h-4" />
              {isId ? "Menyerah" : "Resign"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
