"use client";

import { useEffect, useMemo, useRef } from "react";
import { motion } from "motion/react";
import { Bot, Crown, Dices, Sparkles, Star } from "lucide-react";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { TactileDie } from "@/components/ui/tactile-die";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import {
  LUDO_HOME_COLUMNS,
  LUDO_OUTER_TRACK,
  LUDO_SAFE_TRACK_INDICES,
  LUDO_SEAT_COLORS,
  LUDO_SEAT_START_INDEX,
  ludoTokenToCoord,
  type LudoSeatIndex,
} from "@/lib/engines/board";
import { cn } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import type { LudoPublicState } from "./engine";

interface BoardCellMeta {
  bg: string;
  isStar: boolean;
  startSeat: LudoSeatIndex | null;
}

function buildLudoCellMap(): Map<string, BoardCellMeta> {
  const map = new Map<string, BoardCellMeta>();

  LUDO_OUTER_TRACK.forEach((coord, idx) => {
    let startSeat: LudoSeatIndex | null = null;
    for (const s of [0, 1, 2, 3] as LudoSeatIndex[]) {
      if (LUDO_SEAT_START_INDEX[s] === idx) startSeat = s;
    }
    map.set(`${coord.row}_${coord.col}`, {
      bg: startSeat !== null ? LUDO_SEAT_COLORS[startSeat].softBg : "#19222C",
      isStar: LUDO_SAFE_TRACK_INDICES.has(idx),
      startSeat,
    });
  });

  for (const s of [0, 1, 2, 3] as LudoSeatIndex[]) {
    for (const coord of LUDO_HOME_COLUMNS[s]) {
      map.set(`${coord.row}_${coord.col}`, {
        bg: LUDO_SEAT_COLORS[s].softBg,
        isStar: false,
        startSeat: s,
      });
    }
  }

  return map;
}

export default function LudoGame({ session }: GameComponentProps) {
  const { liteMode } = useSettings();
  const state = session.publicState as LudoPublicState | null;
  const lastSeqRef = useRef<number>(0);

  const cellMap = useMemo(() => buildLudoCellMap(), []);

  useEffect(() => {
    const seq = state?.lastEvent.seq ?? 0;
    if (seq > lastSeqRef.current && state?.lastEvent) {
      lastSeqRef.current = seq;
      if (state.lastEvent.type === "roll" || state.lastEvent.type === "no-move") {
        soundFx.play("diceRoll");
      } else if (state.lastEvent.type === "capture") {
        soundFx.play("capture");
      } else if (state.lastEvent.type === "home") {
        soundFx.play("ladderClimb");
      } else if (state.lastEvent.type === "move") {
        soundFx.play("tap");
      }
    }
  }, [state?.lastEvent]);

  if (!state) return null;

  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("ludo")}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const activeId = state.turnOrder[state.currentTurnIndex];
  const activePlayer = playerMap.get(activeId);
  const activeSeat = state.seats[activeId] ?? 0;
  const activeSeatTheme = LUDO_SEAT_COLORS[activeSeat];

  const isMyTurn =
    !activePlayer?.isBot &&
    !session.isBusy &&
    (session.mode === "local" || session.me?.id === activeId);

  const canRoll = isMyTurn && state.step === "roll";
  const canMove = isMyTurn && state.step === "move";

  // Build token occupancy map so stacked tokens fan slightly for clean tap targets
  const coordGroups = new Map<string, string[]>();
  const allTokens: Array<{
    key: string;
    playerId: string;
    seat: LudoSeatIndex;
    tokenIndex: number;
    progress: number;
    row: number;
    col: number;
  }> = [];

  for (const playerId of state.turnOrder) {
    const seat = state.seats[playerId];
    const positions = state.tokens[playerId] ?? [-1, -1, -1, -1];
    positions.forEach((progress, tokenIndex) => {
      const coord = ludoTokenToCoord(seat, tokenIndex, progress);
      const key = `${playerId}_${tokenIndex}`;
      const bucketKey = `${coord.row.toFixed(2)}_${coord.col.toFixed(2)}`;
      const list = coordGroups.get(bucketKey) ?? [];
      list.push(key);
      coordGroups.set(bucketKey, list);
      allTokens.push({
        key,
        playerId,
        seat,
        tokenIndex,
        progress,
        row: coord.row,
        col: coord.col,
      });
    });
  }

  return (
    <div className="h-full flex flex-col lg:flex-row max-w-6xl mx-auto w-full px-2.5 sm:px-4 py-2.5 gap-3">
      {/* Left/Main: 15x15 Cross-Track Ludo Board */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <div className="touch-surface relative w-full max-w-[min(92vw,560px)] aspect-square rounded-2xl overflow-hidden border-2 border-white/14 bg-[#121820] shadow-xl">
          {/* 15x15 Grid Layer */}
          <div className="grid grid-cols-[repeat(15,minmax(0,1fr))] grid-rows-[repeat(15,minmax(0,1fr))] w-full h-full">
            {Array.from({ length: 225 }, (_, i) => {
              const row = Math.floor(i / 15);
              const col = i % 15;
              const key = `${row}_${col}`;
              const meta = cellMap.get(key);

              // Skip individual cells inside 6x6 yards and 3x3 center — rendered as clean overlays below
              const inTopLeft = row < 6 && col < 6;
              const inTopRight = row < 6 && col >= 9;
              const inBottomRight = row >= 9 && col >= 9;
              const inBottomLeft = row >= 9 && col < 6;
              const inCenter = row >= 6 && row <= 8 && col >= 6 && col <= 8;

              if (inTopLeft || inTopRight || inBottomRight || inBottomLeft || inCenter) {
                return <div key={key} className="w-full h-full" />;
              }

              return (
                <div
                  key={key}
                  style={{ backgroundColor: meta?.bg ?? "#19222C" }}
                  className="border border-white/8 flex items-center justify-center relative"
                >
                  {meta?.isStar && (
                    <Star
                      className="w-[58%] h-[58%] text-brass/80"
                      fill="rgba(229, 169, 60, 0.2)"
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* 4 Corner Home Yards (each 40% x 40%) */}
          {(
            [
              { seat: 0 as LudoSeatIndex, pos: "top-0 left-0" },
              { seat: 1 as LudoSeatIndex, pos: "top-0 right-0" },
              { seat: 2 as LudoSeatIndex, pos: "bottom-0 right-0" },
              { seat: 3 as LudoSeatIndex, pos: "bottom-0 left-0" },
            ] as const
          ).map(({ seat, pos }) => {
            const theme = LUDO_SEAT_COLORS[seat];
            const occupantId = state.turnOrder.find((id) => state.seats[id] === seat);
            const occupant = occupantId ? playerMap.get(occupantId) : null;
            const isActiveYard = occupantId === activeId;

            return (
              <div
                key={seat}
                style={{
                  backgroundColor: `${theme.hex}24`,
                  borderColor: isActiveYard ? theme.hex : "rgba(255,255,255,0.1)",
                }}
                className={cn(
                  "absolute w-[40%] h-[40%] p-[4.5%] border-2 flex flex-col items-center justify-center pointer-events-none transition-colors",
                  pos
                )}
              >
                <div className="w-full h-full rounded-2xl bg-[#111720]/90 border border-white/10 grid grid-cols-2 grid-rows-2 place-items-center p-2 relative">
                  {[0, 1, 2, 3].map((slot) => (
                    <span
                      key={slot}
                      style={{ borderColor: `${theme.hex}88` }}
                      className="w-[54%] h-[54%] rounded-full border-2 bg-white/4"
                    />
                  ))}
                  {occupant && (
                    <span
                      style={{ backgroundColor: theme.hex }}
                      className="absolute -bottom-2.5 px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold text-[#0D1117] truncate max-w-[90%]"
                    >
                      {occupant.nickname}
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {/* Center 3x3 Home Crown */}
          <div className="absolute top-[40%] left-[40%] w-[20%] h-[20%] border border-white/15 pointer-events-none overflow-hidden">
            <svg viewBox="0 0 100 100" className="w-full h-full">
              <polygon points="0,0 50,50 0,100" fill={`${LUDO_SEAT_COLORS[0].hex}66`} />
              <polygon points="0,0 100,0 50,50" fill={`${LUDO_SEAT_COLORS[1].hex}66`} />
              <polygon points="100,0 100,100 50,50" fill={`${LUDO_SEAT_COLORS[2].hex}66`} />
              <polygon points="0,100 100,100 50,50" fill={`${LUDO_SEAT_COLORS[3].hex}66`} />
              <circle cx="50" cy="50" r="18" fill="#141A22" stroke="#E5A93C" strokeWidth="3" />
            </svg>
            <Crown className="w-4 h-4 text-brass absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>

          {/* Interactive Spring-Animated Ludo Tokens */}
          <div className="absolute inset-0">
            {allTokens.map((t) => {
              const theme = LUDO_SEAT_COLORS[t.seat];
              const isMovable =
                canMove &&
                t.playerId === activeId &&
                state.legalTokenIndices.includes(t.tokenIndex);

              const bucketKey = `${t.row.toFixed(2)}_${t.col.toFixed(2)}`;
              const siblings = coordGroups.get(bucketKey) ?? [t.key];
              const subIdx = siblings.indexOf(t.key);
              const spread = siblings.length > 1 ? 1.1 : 0;
              const angle = (subIdx / Math.max(1, siblings.length)) * Math.PI * 2;

              const leftPct = ((t.col + 0.5) / 15) * 100 + Math.cos(angle) * spread;
              const topPct = ((t.row + 0.5) / 15) * 100 + Math.sin(angle) * spread;

              return (
                <motion.button
                  key={t.key}
                  type="button"
                  layoutId={`ludo_tok_${t.key}`}
                  disabled={!isMovable}
                  onClick={() => {
                    if (!isMovable) return;
                    void session.dispatch({
                      type: "MOVE_TOKEN",
                      payload: { tokenIndex: t.tokenIndex },
                    });
                  }}
                  animate={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    scale: isMovable ? 1.2 : 1,
                  }}
                  transition={
                    liteMode
                      ? { duration: 0.12 }
                      : { type: "spring", stiffness: 280, damping: 24 }
                  }
                  style={{
                    zIndex: isMovable ? 30 : t.playerId === activeId ? 20 : 10,
                  }}
                  aria-label={`Token ${t.tokenIndex + 1}`}
                  className={cn(
                    "absolute -translate-x-1/2 -translate-y-1/2 w-[8.5%] h-[8.5%] min-w-[32px] min-h-[32px] flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-brass",
                    isMovable ? "cursor-pointer" : "pointer-events-none"
                  )}
                >
                  <span
                    style={{ backgroundColor: theme.hex }}
                    className={cn(
                      "w-[72%] h-[72%] rounded-full border-2 border-[#0D1117] shadow-md flex items-center justify-center text-[10px] font-mono font-extrabold text-[#0D1117]",
                      isMovable && "ring-2 ring-[#F5F2EB] ring-offset-2 ring-offset-[#0D1117]"
                    )}
                  >
                    {t.tokenIndex + 1}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right/Bottom: Seats, Move Picker & Dice Dock */}
      <div className="shrink-0 lg:w-80 flex flex-col gap-2.5 justify-between">
        {/* Player Token Progress */}
        <div className="surface-card rounded-2xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase text-ink-muted">
              Ludo Racers
            </span>
            <span className="text-[11px] font-mono text-brass">4 HOME TO WIN</span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
            {state.turnOrder.map((id) => {
              const p = playerMap.get(id);
              if (!p) return null;
              const seat = state.seats[id];
              const theme = LUDO_SEAT_COLORS[seat];
              const finishedCount = (state.tokens[id] ?? []).filter((v) => v === 56).length;
              const isTurn = id === activeId;

              return (
                <div
                  key={id}
                  className={cn(
                    "flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border",
                    isTurn
                      ? "bg-white/8 border-brass text-ink-primary"
                      : "bg-table-elevated/50 border-white/6 text-ink-secondary"
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <AvatarBadge
                      avatar={p.avatar}
                      color={theme.hex}
                      size="xs"
                      isBot={p.isBot}
                    />
                    <span className="text-xs font-semibold truncate">{p.nickname}</span>
                  </div>
                  <span
                    className="font-mono text-xs font-bold shrink-0"
                    style={{ color: theme.hex }}
                  >
                    {finishedCount}/4 ★
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Action Event */}
        <div className="surface-inset rounded-xl px-3.5 py-2.5 text-xs text-ink-secondary flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-brass shrink-0 mt-0.5" />
          <p className="leading-snug">{state.lastEvent.text}</p>
        </div>

        {/* Thumb-Friendly Controls: Roll or Tap Legal Token */}
        <div className="surface-card rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center gap-3">
            <TactileDie
              value={state.diceValue}
              rollKey={state.lastEvent.seq}
              accentColor={activeSeatTheme.hex}
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-ink-secondary truncate">
                {activePlayer?.isBot ? (
                  <span className="inline-flex items-center gap-1 text-teal font-medium">
                    <Bot className="w-3.5 h-3.5" />
                    {activePlayer.nickname} thinking...
                  </span>
                ) : (
                  <span style={{ color: activeSeatTheme.hex }} className="font-semibold">
                    {activePlayer?.nickname}&apos;s Turn
                  </span>
                )}
              </p>

              {canMove ? (
                <p className="text-xs text-ink-primary font-medium mt-1">
                  Tap a glowing token on the board or choose below:
                </p>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  disabled={!canRoll}
                  onClick={() => void session.dispatch({ type: "ROLL_DICE" })}
                  className="w-full mt-1.5"
                >
                  <Dices className="w-5 h-5" />
                  {canRoll ? "Roll Dice" : activePlayer?.isBot ? "Bot Turn..." : "Waiting..."}
                </Button>
              )}
            </div>
          </div>

          {/* Mobile Quick Token Selector (44px+ buttons when legal moves exist) */}
          {canMove && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              {state.legalTokenIndices.map((idx) => {
                const pos = state.tokens[activeId][idx];
                const label =
                  pos === -1
                    ? `Deploy #${idx + 1}`
                    : pos >= 51
                      ? `Home #${idx + 1}`
                      : `Move #${idx + 1}`;
                return (
                  <Button
                    key={idx}
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      void session.dispatch({
                        type: "MOVE_TOKEN",
                        payload: { tokenIndex: idx },
                      })
                    }
                    className="border-brass/50"
                  >
                    {label}
                  </Button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
