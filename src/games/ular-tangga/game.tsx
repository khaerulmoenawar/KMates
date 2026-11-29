"use client";

import { useEffect, useMemo, useRef } from "react";
import { motion } from "motion/react";
import { Bot, Crown, Dices, Sparkles } from "lucide-react";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { AvatarSvg } from "@/components/ui/avatar-svg";
import { Button } from "@/components/ui/button";
import { CountdownPill } from "@/components/ui/countdown-pill";
import { ShakeBox } from "@/components/ui/phase-stage";
import { TactileDie } from "@/components/ui/tactile-die";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import {
  getUlarTanggaGridSquares,
  squareToGridCoord,
  squareToSvgPoint,
  ULAR_TANGGA_LADDERS,
  ULAR_TANGGA_SNAKES,
} from "@/lib/engines/board";
import { getSpring, SPRING_HOP, useTileByTileStep } from "@/lib/engines/motion";
import { cn } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import type { UlarTanggaPublicState, UlarTanggaRollLog } from "./engine";

function buildUlarHopPath(roll: UlarTanggaRollLog | null): number[] | null {
  if (!roll) return null;
  const steps: number[] = [];
  let cursor = roll.from;
  if (cursor > 0) steps.push(cursor);

  // Step forward tile-by-tile matching dice roll (bouncing off 100 if overshooting)
  let dir = 1;
  for (let i = 0; i < roll.dice; i++) {
    cursor += dir;
    if (cursor > 100) {
      cursor = 99;
      dir = -1;
    }
    steps.push(cursor);
  }

  // Smooth glide along ladder or snake after landing
  if (roll.final !== roll.landed) {
    steps.push(roll.final);
  }
  return steps.length > 1 ? steps : null;
}

function LadderGraphic({ from, to }: { from: number; to: number }) {
  const start = squareToSvgPoint(from);
  const end = squareToSvgPoint(to);
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * 14;
  const ny = (dx / len) * 14;

  const rungCount = Math.max(3, Math.floor(len / 44));
  const rungs = Array.from({ length: rungCount }, (_, idx) => {
    const t = (idx + 1) / (rungCount + 1);
    const cx = start.x + dx * t;
    const cy = start.y + dy * t;
    return {
      x1: cx + nx,
      y1: cy + ny,
      x2: cx - nx,
      y2: cy - ny,
    };
  });

  return (
    <g opacity={0.86}>
      <line
        x1={start.x + nx}
        y1={start.y + ny}
        x2={end.x + nx}
        y2={end.y + ny}
        stroke="#E5A93C"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <line
        x1={start.x - nx}
        y1={start.y - ny}
        x2={end.x - nx}
        y2={end.y - ny}
        stroke="#C98A28"
        strokeWidth="7"
        strokeLinecap="round"
      />
      {rungs.map((r, i) => (
        <line
          key={i}
          x1={r.x1}
          y1={r.y1}
          x2={r.x2}
          y2={r.y2}
          stroke="#F5D084"
          strokeWidth="5"
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}

function SnakeGraphic({ from, to, index }: { from: number; to: number; index: number }) {
  const head = squareToSvgPoint(from);
  const tail = squareToSvgPoint(to);
  const dx = tail.x - head.x;
  const dy = tail.y - head.y;
  const len = Math.hypot(dx, dy) || 1;
  const perpX = -dy / len;
  const perpY = dx / len;
  const sway = (index % 2 === 0 ? 1 : -1) * Math.min(72, len * 0.28);

  const c1x = head.x + dx * 0.33 + perpX * sway;
  const c1y = head.y + dy * 0.33 + perpY * sway;
  const c2x = head.x + dx * 0.68 - perpX * sway;
  const c2y = head.y + dy * 0.68 - perpY * sway;

  const bodyColor = index % 2 === 0 ? "#E05252" : "#26B5B0";
  const stripeColor = index % 2 === 0 ? "#F5A38C" : "#9EE8DF";

  const pathD = `M ${head.x} ${head.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tail.x} ${tail.y}`;

  return (
    <g opacity={0.88}>
      <path
        d={pathD}
        fill="none"
        stroke="#0D1117"
        strokeWidth="18"
        strokeLinecap="round"
        opacity={0.45}
      />
      <path
        d={pathD}
        fill="none"
        stroke={bodyColor}
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d={pathD}
        fill="none"
        stroke={stripeColor}
        strokeWidth="4"
        strokeDasharray="6 14"
        strokeLinecap="round"
      />
      {/* Snake Head */}
      <circle cx={head.x} cy={head.y} r="13" fill={bodyColor} stroke="#0D1117" strokeWidth="3" />
      <circle cx={head.x - 4} cy={head.y - 3} r="2.5" fill="#F5F2EB" />
      <circle cx={head.x + 4} cy={head.y - 3} r="2.5" fill="#F5F2EB" />
    </g>
  );
}

export default function UlarTanggaGame({ session }: GameComponentProps) {
  const { liteMode, locale } = useSettings();
  const isId = locale === "id";
  const state = session.publicState as UlarTanggaPublicState | null;
  const lastSoundSeqRef = useRef<number>(0);

  const gridSquares = useMemo(() => getUlarTanggaGridSquares(), []);
  const lastRoll = state?.lastRoll ?? null;
  const hopPath = useMemo(() => buildUlarHopPath(lastRoll), [lastRoll]);

  const {
    displayValue: animatedSquare,
    isAnimating: isHopping,
    stepIndex,
  } = useTileByTileStep<number>(
    lastRoll ? lastRoll.final : 0,
    hopPath,
    lastRoll?.seq ?? 0,
    liteMode,
    (idx) => {
      if (!lastRoll || !hopPath) return;
      const isFinalSlide =
        lastRoll.final !== lastRoll.landed && idx === hopPath.length - 1;
      if (isFinalSlide) {
        soundFx.play(lastRoll.event === "ladder" ? "ladderClimb" : "snakeSlide");
      } else if (idx > 0) {
        soundFx.play("tap");
      }
    }
  );

  useEffect(() => {
    const seq = lastRoll?.seq ?? 0;
    if (seq > lastSoundSeqRef.current && lastRoll) {
      lastSoundSeqRef.current = seq;
      soundFx.play("diceRoll");
    }
  }, [lastRoll]);

  if (!state) return null;

  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("ular-tangga")}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const activeId = state.turnOrder[state.currentTurnIndex];
  const activePlayer = playerMap.get(activeId);

  const canRoll =
    !activePlayer?.isBot &&
    !session.isBusy &&
    (session.mode === "local" || session.me?.id === activeId);

  const displayPositions: Record<string, number> = { ...state.positions };
  if (lastRoll && animatedSquare > 0) {
    displayPositions[lastRoll.playerId] = animatedSquare;
  }

  // Group players sharing the same visual board square so tokens fan out neatly
  const squareOccupants = new Map<number, string[]>();
  for (const id of state.turnOrder) {
    const sq = displayPositions[id] ?? 0;
    if (sq > 0) {
      const list = squareOccupants.get(sq) ?? [];
      list.push(id);
      squareOccupants.set(sq, list);
    }
  }

  const snakeShakeKey =
    lastRoll?.event === "snake" && !isHopping ? lastRoll.seq : 0;
  const isGlidingSlide =
    Boolean(
      lastRoll &&
        hopPath &&
        lastRoll.final !== lastRoll.landed &&
        stepIndex === hopPath.length - 1
    );

  return (
    <div className="h-full flex flex-col lg:flex-row max-w-6xl mx-auto w-full px-2.5 sm:px-4 py-2.5 gap-3">
      {/* Left/Main: 10x10 Tabletop Snakes & Ladders Board */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <ShakeBox
          triggerKey={snakeShakeKey}
          className="touch-surface relative w-full max-w-[min(88vw,560px)] aspect-square rounded-2xl overflow-hidden border-2 border-white/14 bg-[#121820] shadow-xl"
        >
          {/* 10x10 Numbered Tile Grid */}
          <div className="grid grid-cols-10 grid-rows-10 w-full h-full">
            {gridSquares.map((sq) => {
              const { row, col } = squareToGridCoord(sq);
              const isWarmTile = (row + col) % 2 === 0;
              const isFinish = sq === 100;
              const isStart = sq === 1;
              return (
                <div
                  key={sq}
                  className={cn(
                    "relative border border-white/5 flex items-start justify-start p-0.5 sm:p-1 select-none",
                    isFinish
                      ? "bg-brass/25"
                      : isStart
                        ? "bg-emerald/20"
                        : isWarmTile
                          ? "bg-[#1A232E]"
                          : "bg-[#141B24]"
                  )}
                >
                  <span
                    className={cn(
                      "font-mono text-[8px] sm:text-[10px] leading-none font-semibold",
                      isFinish
                        ? "text-brass font-bold"
                        : isStart
                          ? "text-emerald font-bold"
                          : "text-ink-muted"
                    )}
                  >
                    {sq}
                  </span>
                  {isFinish && (
                    <Crown className="w-3.5 h-3.5 text-brass absolute bottom-1 right-1" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Custom Vector Snakes & Ladders Overlay */}
          <svg
            viewBox="0 0 1000 1000"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            {ULAR_TANGGA_LADDERS.map((l) => (
              <LadderGraphic key={`l_${l.from}`} from={l.from} to={l.to} />
            ))}
            {ULAR_TANGGA_SNAKES.map((s, idx) => (
              <SnakeGraphic key={`s_${s.from}`} from={s.from} to={s.to} index={idx} />
            ))}
          </svg>

          {/* GPU-Composited Tile-by-Tile Hopping Player Tokens */}
          <div className="absolute inset-0 pointer-events-none">
            {state.turnOrder.map((playerId) => {
              const player = playerMap.get(playerId);
              const sq = displayPositions[playerId] ?? 0;
              if (!player || sq <= 0) return null;

              const { row, col } = squareToGridCoord(sq);
              const siblings = squareOccupants.get(sq) ?? [playerId];
              const subIdx = siblings.indexOf(playerId);
              const offsetAngle = (subIdx / Math.max(1, siblings.length)) * Math.PI * 2;
              const spreadPct = siblings.length > 1 ? 16 : 0;
              const xPct = col * 100 + Math.cos(offsetAngle) * spreadPct;
              const yPct = row * 100 + Math.sin(offsetAngle) * spreadPct;

              const isMovingThis = lastRoll?.playerId === playerId && isHopping;
              const isActive = playerId === activeId;

              return (
                <motion.div
                  key={playerId}
                  animate={{
                    x: `${xPct}%`,
                    y: `${yPct}%`,
                  }}
                  transition={
                    isGlidingSlide && lastRoll?.playerId === playerId
                      ? liteMode
                        ? { duration: 0.16 }
                        : { type: "spring", stiffness: 140, damping: 18 }
                      : getSpring(liteMode, SPRING_HOP)
                  }
                  style={{
                    zIndex: isMovingThis ? 30 : isActive ? 20 : 10,
                  }}
                  className="absolute top-0 left-0 w-[10%] h-[10%] flex items-center justify-center will-change-transform"
                  title={`${player.nickname} (#${sq})`}
                >
                  <motion.div
                    key={isMovingThis ? `hop_${lastRoll?.seq}_${stepIndex}` : "rest"}
                    animate={
                      isMovingThis && !liteMode
                        ? { y: [0, -10, 0], scale: [1, 1.18, 1] }
                        : { y: 0, scale: isActive ? 1.08 : 0.96 }
                    }
                    transition={
                      isMovingThis && !liteMode
                        ? { duration: 0.13, ease: "easeOut" }
                        : getSpring(liteMode)
                    }
                    style={{ backgroundColor: player.color }}
                    className={cn(
                      "w-[74%] h-[74%] min-w-[22px] min-h-[22px] p-0.5 rounded-full border-2 border-[#0D0F14] shadow-md flex items-center justify-center",
                      isActive && "ring-2 ring-brass/80"
                    )}
                  >
                    <AvatarSvg
                      avatarId={player.isBot ? "bot" : player.avatar}
                      color="#0D0F14"
                      className="w-full h-full"
                    />
                  </motion.div>
                </motion.div>
              );
            })}
          </div>
        </ShakeBox>
      </div>

      {/* Right/Bottom: Standings & Thumb-Friendly Dice Dock */}
      <div className="shrink-0 lg:w-80 flex flex-col gap-2.5 justify-between">
        {/* Player Positions Strip */}
        <div className="surface-card rounded-2xl p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase text-ink-muted">
              {isId ? "Klasemen Balapan" : "Race Standings"}
            </span>
            <div className="flex items-center gap-1.5">
              <CountdownPill endsAt={state.turnEndsAt} />
              <span className="text-[11px] font-mono text-brass">GOAL: #100</span>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
            {state.turnOrder.map((id) => {
              const p = playerMap.get(id);
              if (!p) return null;
              const sq = displayPositions[id] ?? 0;
              const isTurn = id === activeId;
              return (
                <div
                  key={id}
                  className={cn(
                    "flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border transition-colors",
                    isTurn
                      ? "bg-brass/15 border-brass text-ink-primary"
                      : "bg-table-elevated/50 border-white/6 text-ink-secondary"
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <AvatarBadge
                      avatar={p.avatar}
                      color={p.color}
                      size="xs"
                      isBot={p.isBot}
                      isActiveTurn={isTurn}
                    />
                    <span className="text-xs font-semibold truncate">{p.nickname}</span>
                  </div>
                  <span className="font-mono text-xs font-bold shrink-0">
                    {sq === 0 ? "Start" : `#${sq}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Last Roll Event Ticker */}
        {state.lastRoll && (
          <div className="surface-inset rounded-xl px-3.5 py-2.5 text-xs text-ink-secondary flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-brass shrink-0 mt-0.5" />
            <p className="leading-snug">{state.lastRoll.summary}</p>
          </div>
        )}

        {/* Bottom Thumb-Reachable Dice Roll Bar */}
        <div className="surface-card rounded-2xl p-3.5 flex items-center gap-3">
          <TactileDie
            value={state.lastRoll?.dice ?? null}
            rollKey={state.lastRoll?.seq ?? 0}
            optimisticRolling={session.pendingActionType === "ROLL_DICE"}
            accentColor={activePlayer?.color ?? "#F59E0B"}
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-ink-secondary truncate">
              {activePlayer?.isBot ? (
                <span className="inline-flex items-center gap-1 text-teal font-medium">
                  <Bot className="w-3.5 h-3.5" />
                  {activePlayer.nickname} {isId ? "sedang melempar..." : "is rolling..."}
                </span>
              ) : (
                `${activePlayer?.nickname ?? "Player"}'s Turn`
              )}
            </p>
            <Button
              variant="primary"
              size="lg"
              disabled={!canRoll}
              onClick={() => {
                session.broadcastAnimationCue({
                  type: "dice_roll",
                  actorId: activeId,
                });
                void session.dispatch({ type: "ROLL_DICE" });
              }}
              className="w-full mt-1.5"
            >
              <Dices className="w-5 h-5" />
              {canRoll
                ? isId
                  ? "Lempar Dadu"
                  : "Roll Dice"
                : activePlayer?.isBot
                  ? isId
                    ? "Bot Berpikir..."
                    : "Bot Thinking..."
                  : isId
                    ? "Menunggu..."
                    : "Waiting..."}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
