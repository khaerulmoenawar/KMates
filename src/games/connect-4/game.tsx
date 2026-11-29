"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowDown, Bot, Clock } from "lucide-react";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { useTurnTimer } from "@/lib/engines/timer";
import { cn, formatClock } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import {
  CONNECT4_COLS,
  CONNECT4_ROWS,
  type Connect4PublicState,
} from "./engine";

const SLOT_COLORS = {
  1: { hex: "#E5A93C", rim: "#F5D084", label: "Brass" },
  2: { hex: "#E05252", rim: "#F48A8A", label: "Crimson" },
} as const;

export default function Connect4Game({ session }: GameComponentProps) {
  const { liteMode } = useSettings();
  const state = session.publicState as Connect4PublicState | null;
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);
  const lastSoundSeqRef = useRef(0);

  const { remainingSeconds, isUrgent } = useTurnTimer({
    endsAt: state?.turnEndsAt,
  });

  useEffect(() => {
    const seq = state?.lastMove?.seq ?? 0;
    if (seq > lastSoundSeqRef.current) {
      lastSoundSeqRef.current = seq;
      soundFx.play("tap");
    }
  }, [state?.lastMove?.seq]);

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const p1 = playerMap.get(state.playerOrder[0]);
  const p2 = playerMap.get(state.playerOrder[1]);
  const activeId = state.playerOrder[state.currentTurnIndex];
  const activePlayer = playerMap.get(activeId);
  const activeSlot: 1 | 2 = state.currentTurnIndex === 0 ? 1 : 2;

  const canDrop =
    session.phase === "playing" &&
    !activePlayer?.isBot &&
    !session.isBusy &&
    (session.mode === "local" || session.me?.id === activeId);

  const winSet = new Set(
    (state.winningCells ?? []).map(([r, c]) => `${r}_${c}`)
  );

  const dropInColumn = (col: number) => {
    if (!canDrop) return;
    if (state.board[0][col] !== 0) return;
    void session.dispatch({
      type: "DROP_DISC",
      payload: { col },
    });
  };

  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("connect-4")}
          onReturnToLobby={() => void session.returnToLobby()}
          extraContent={
            <div className="surface-card rounded-2xl p-4 space-y-2">
              <p className="text-xs font-mono uppercase text-ink-muted text-center">
                Final Board
              </p>
              <div className="max-w-[300px] mx-auto grid grid-cols-7 gap-1.5 bg-[#192434] p-2.5 rounded-xl border border-white/10">
                {state.board.flatMap((row, r) =>
                  row.map((cell, c) => {
                    const isWin = winSet.has(`${r}_${c}`);
                    return (
                      <div
                        key={`${r}_${c}`}
                        className={cn(
                          "aspect-square rounded-full border",
                          cell === 0 && "bg-[#0D1117] border-white/10",
                          isWin && "ring-2 ring-white"
                        )}
                        style={
                          cell !== 0
                            ? {
                                backgroundColor: SLOT_COLORS[cell].hex,
                                borderColor: SLOT_COLORS[cell].rim,
                              }
                            : undefined
                        }
                      />
                    );
                  })
                )}
              </div>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col max-w-2xl mx-auto w-full px-3 sm:px-4 py-3 gap-3 justify-between">
      {/* Top Matchup Bar */}
      <div className="surface-card rounded-2xl p-3 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {p1 && (
            <div
              className={cn(
                "flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-colors",
                state.currentTurnIndex === 0
                  ? "bg-brass/18 border-brass text-ink-primary"
                  : "bg-table-elevated/50 border-white/6 text-ink-secondary"
              )}
            >
              <AvatarBadge
                avatar={p1.avatar}
                color={SLOT_COLORS[1].hex}
                size="xs"
                isBot={p1.isBot}
              />
              <span className="text-xs font-semibold truncate max-w-[90px] sm:max-w-[130px]">
                {p1.nickname}
              </span>
            </div>
          )}

          <span className="font-mono text-xs text-ink-muted">VS</span>

          {p2 && (
            <div
              className={cn(
                "flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-colors",
                state.currentTurnIndex === 1
                  ? "bg-crimson/18 border-crimson text-ink-primary"
                  : "bg-table-elevated/50 border-white/6 text-ink-secondary"
              )}
            >
              <AvatarBadge
                avatar={p2.avatar}
                color={SLOT_COLORS[2].hex}
                size="xs"
                isBot={p2.isBot}
              />
              <span className="text-xs font-semibold truncate max-w-[90px] sm:max-w-[130px]">
                {p2.nickname}
              </span>
            </div>
          )}
        </div>

        {remainingSeconds !== null && (
          <div
            className={cn(
              "px-2.5 py-1.5 rounded-xl font-mono text-xs font-bold flex items-center gap-1 shrink-0",
              isUrgent ? "bg-crimson/20 text-crimson" : "bg-table-elevated text-ink-primary"
            )}
          >
            <Clock className="w-3.5 h-3.5" />
            {formatClock(remainingSeconds)}
          </div>
        )}
      </div>

      {/* Center 7x6 Gravity Cabinet */}
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-2">
        <div className="w-full max-w-[490px] space-y-2">
          {/* Column Drop Buttons (44px+ Thumb Targets) */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 px-2.5 sm:px-3.5">
            {Array.from({ length: CONNECT4_COLS }, (_, col) => {
              const colFull = state.board[0][col] !== 0;
              const activeHover = hoveredCol === col && canDrop && !colFull;
              return (
                <button
                  key={col}
                  type="button"
                  disabled={!canDrop || colFull}
                  onMouseEnter={() => setHoveredCol(col)}
                  onMouseLeave={() => setHoveredCol(null)}
                  onClick={() => dropInColumn(col)}
                  aria-label={`Drop disc in column ${col + 1}`}
                  className={cn(
                    "min-h-[44px] rounded-xl flex items-center justify-center border transition-colors cursor-pointer disabled:opacity-25 disabled:cursor-default",
                    activeHover
                      ? "bg-white/12 border-white/30"
                      : "bg-table-elevated/60 border-white/8 hover:bg-table-hover"
                  )}
                >
                  <ArrowDown
                    className="w-4 h-4"
                    style={{ color: SLOT_COLORS[activeSlot].hex }}
                  />
                </button>
              );
            })}
          </div>

          {/* 7x6 Tabletop Grid */}
          <div className="touch-surface w-full aspect-[7/6] rounded-3xl p-2.5 sm:p-3.5 bg-[#182332] border-2 border-white/14 shadow-2xl grid grid-cols-7 grid-rows-6 gap-1.5 sm:gap-2">
            {Array.from({ length: CONNECT4_ROWS * CONNECT4_COLS }, (_, idx) => {
              const r = Math.floor(idx / CONNECT4_COLS);
              const c = idx % CONNECT4_COLS;
              const cell = state.board[r][c];
              const colFull = state.board[0][c] !== 0;
              const isWinCell = winSet.has(`${r}_${c}`);
              const isLast =
                state.lastMove?.row === r && state.lastMove?.col === c;

              return (
                <button
                  key={`${r}_${c}`}
                  type="button"
                  disabled={!canDrop || colFull}
                  onMouseEnter={() => setHoveredCol(c)}
                  onMouseLeave={() => setHoveredCol(null)}
                  onClick={() => dropInColumn(c)}
                  aria-label={`Row ${r + 1} Column ${c + 1}`}
                  className={cn(
                    "relative rounded-full bg-[#0D1117] border border-white/10 shadow-inner flex items-center justify-center overflow-visible cursor-pointer disabled:cursor-default",
                    hoveredCol === c && canDrop && !colFull && "border-white/25"
                  )}
                >
                  {cell !== 0 && (
                    <motion.span
                      key={`${r}_${c}_${cell}`}
                      initial={
                        liteMode
                          ? { opacity: 0.7 }
                          : { y: -(r + 1) * 44, opacity: 0.9 }
                      }
                      animate={{ y: 0, opacity: 1 }}
                      transition={
                        liteMode
                          ? { duration: 0.08 }
                          : {
                              type: "spring",
                              stiffness: 310,
                              damping: 22,
                            }
                      }
                      style={{
                        backgroundColor: SLOT_COLORS[cell].hex,
                        borderColor: SLOT_COLORS[cell].rim,
                      }}
                      className={cn(
                        "w-[88%] h-[88%] rounded-full border-2 shadow-md block",
                        isWinCell && "ring-2 ring-white ring-offset-2 ring-offset-[#182332]",
                        isLast && !isWinCell && "ring-1 ring-white/60"
                      )}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Turn Status Strip */}
      <div className="shrink-0 surface-card rounded-2xl px-4 py-3 text-center">
        {activePlayer?.isBot ? (
          <p className="text-sm font-medium text-teal inline-flex items-center gap-2">
            <Bot className="w-4 h-4" />
            {activePlayer.nickname} is calculating the best column...
          </p>
        ) : (
          <p className="text-sm text-ink-secondary">
            <span
              className="font-semibold"
              style={{ color: SLOT_COLORS[activeSlot].hex }}
            >
              {activePlayer?.nickname}
            </span>
            {canDrop
              ? " — tap any column to drop your disc."
              : "'s turn — waiting for their drop..."}
          </p>
        )}
      </div>
    </div>
  );
}
