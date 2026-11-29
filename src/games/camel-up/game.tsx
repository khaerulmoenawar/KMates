"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Bot,
  Check,
  Coins,
  Dices,
  Flag,
  Lock,
  Sparkles,
  Sun,
  Ticket,
  Trophy,
} from "lucide-react";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { CountdownPill } from "@/components/ui/countdown-pill";
import { CamelTokenSvg } from "@/components/ui/game-vector-glyph";
import { ShakeBox } from "@/components/ui/phase-stage";
import { TactileDie } from "@/components/ui/tactile-die";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { getSpring, SPRING_HOP, useTileByTileStep } from "@/lib/engines/motion";
import { cn } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import {
  CAMEL_COLORS,
  CAMEL_META,
  canPlaceDesertTile,
  rankCamels,
  type CamelColor,
  type CamelMoveLog,
  type CamelUpPrivateState,
  type CamelUpPublicState,
} from "./engine";

function buildCamelHopPath(move: CamelMoveLog | null): number[] | null {
  if (!move) return null;
  const steps: number[] = [];
  for (let s = move.fromSpace; s <= move.landedSpace; s++) {
    steps.push(s);
  }
  if (move.finalSpace !== move.landedSpace) {
    steps.push(move.finalSpace);
  }
  return steps.length > 1 ? steps : null;
}

/**
 * Maps spaces 1..16 (+ finish 17+) around a crisp 5x5 perimeter oval circuit.
 */
function spaceToPerimeterCoord(space: number): { row: number; col: number } {
  const clamped = Math.max(1, Math.min(16, space));
  // Clockwise loop on a 5x5 grid (16 perimeter spaces):
  // Top row (left->right): 1..5 -> (0,0)..(0,4)
  // Right col (top->bottom): 6..8 -> (1,4)..(3,4)
  // Bottom row (right->left): 9..13 -> (4,4)..(4,0)
  // Left col (bottom->top): 14..16 -> (3,0)..(1,0)
  if (clamped <= 5) return { row: 0, col: clamped - 1 };
  if (clamped <= 8) return { row: clamped - 5, col: 4 };
  if (clamped <= 13) return { row: 4, col: 13 - clamped };
  return { row: 17 - clamped, col: 0 };
}

export default function CamelUpGame({ session }: GameComponentProps) {
  const { liteMode, locale } = useSettings();
  const isId = locale === "id";
  const state = session.publicState as CamelUpPublicState | null;
  const myOnlineSecret = session.myPrivateState as CamelUpPrivateState | null;
  const lastMoveSeqRef = useRef(0);

  const [actionTab, setActionTab] = useState<"roll" | "leg" | "tile" | "overall">("roll");
  const [tileEffect, setTileEffect] = useState<1 | -1>(1);
  const [overallKind, setOverallKind] = useState<"winner" | "loser">("winner");

  const lastMove = state?.lastMove ?? null;
  const hopPath = useMemo(() => buildCamelHopPath(lastMove), [lastMove]);

  const {
    displayValue: animatedSpace,
    isAnimating: isHopping,
    stepIndex,
  } = useTileByTileStep<number>(
    lastMove ? lastMove.finalSpace : 1,
    hopPath,
    lastMove?.seq ?? 0,
    liteMode,
    (idx) => {
      if (!lastMove) return;
      if (idx > 0) soundFx.play("tap");
    }
  );

  useEffect(() => {
    const seq = lastMove?.seq ?? 0;
    if (seq > lastMoveSeqRef.current && lastMove) {
      lastMoveSeqRef.current = seq;
      soundFx.play("diceRoll");
      if (lastMove.tileTriggered === "oasis") {
        window.setTimeout(() => soundFx.play("ladderClimb"), 240);
      } else if (lastMove.tileTriggered === "mirage") {
        window.setTimeout(() => soundFx.play("snakeSlide"), 240);
      }
    }
  }, [lastMove]);

  if (!state) return null;

  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("camel-up")}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const activeId = state.turnOrder[state.currentTurnIndex];
  const activePlayer = playerMap.get(activeId);

  const mySecret: CamelUpPrivateState | null =
    session.mode === "local"
      ? ((activeId ? session.getLocalPrivateState(activeId) : null) as CamelUpPrivateState | null)
      : myOnlineSecret;

  const isMyTurn =
    session.phase === "playing" &&
    !activePlayer?.isBot &&
    !session.isBusy &&
    (session.mode === "local" || session.me?.id === activeId);

  // Build visual camel positions (applying tile-by-tile hopping to the carried stack!)
  const visualTrack: Record<number, CamelColor[]> = {};
  for (const [spStr, stack] of Object.entries(state.track)) {
    const sp = Number(spStr);
    visualTrack[sp] = [...stack];
  }

  if (lastMove && isHopping) {
    const finalSp = lastMove.finalSpace;
    const carriedSet = new Set(lastMove.carried);
    if (visualTrack[finalSp]) {
      visualTrack[finalSp] = visualTrack[finalSp].filter((c) => !carriedSet.has(c));
    }
    visualTrack[animatedSpace] = [
      ...(visualTrack[animatedSpace] ?? []),
      ...lastMove.carried,
    ];
  }

  const rankings = rankCamels(state.track);
  const mirageShakeKey =
    lastMove?.tileTriggered === "mirage" && !isHopping ? lastMove.seq : 0;

  // ====================== LEG PAYOUT RECAP ======================
  if (session.phase === "leg_summary" && state.legSummary) {
    const sum = state.legSummary;
    return (
      <div className="h-full overflow-y-auto flex items-center justify-center px-4 py-6">
        <div className="surface-card max-w-md w-full rounded-3xl p-6 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-brass/20 text-brass flex items-center justify-center">
            <Trophy className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <p className="font-mono text-xs uppercase text-brass font-bold">
              {isId ? `Babak ${sum.leg} Selesai` : `Leg ${sum.leg} Complete`}
            </p>
            <h2 className="font-display text-2xl font-bold text-ink-primary">
              1st: {isId ? CAMEL_META[sum.firstPlace].nameId : CAMEL_META[sum.firstPlace].name} •
              2nd: {isId ? CAMEL_META[sum.secondPlace].nameId : CAMEL_META[sum.secondPlace].name}
            </h2>
          </div>

          <div className="space-y-1.5 text-left">
            {state.turnOrder.map((pid) => {
              const p = playerMap.get(pid);
              if (!p) return null;
              const delta = sum.coinDeltas[pid] ?? 0;
              return (
                <div
                  key={pid}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-table-elevated/70 border border-white/8 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <AvatarBadge avatar={p.avatar} color={p.color} size="xs" isBot={p.isBot} />
                    <span className="font-semibold truncate">{p.nickname}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono">
                    <span
                      className={cn(
                        "font-bold",
                        delta > 0
                          ? "text-emerald"
                          : delta < 0
                            ? "text-crimson"
                            : "text-ink-muted"
                      )}
                    >
                      {delta > 0 ? `+${delta}` : delta}
                    </span>
                    <span className="text-brass font-bold inline-flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5" />
                      {state.coins[pid] ?? 0}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <Button
            variant="primary"
            size="lg"
            disabled={session.isBusy}
            onClick={() => {
              soundFx.play("turnAlert");
              void session.dispatch({ type: "NEXT_LEG" });
            }}
            className="w-full"
          >
            {isId ? `Mulai Babak ${sum.leg + 1}` : `Start Leg ${sum.leg + 1}`}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col lg:flex-row max-w-6xl mx-auto w-full px-2.5 sm:px-4 py-2.5 gap-3">
      {/* Left/Main: 16-Space Desert Circuit Board */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <ShakeBox
          triggerKey={mirageShakeKey}
          className="touch-surface relative w-full max-w-[min(92vw,540px)] aspect-square rounded-3xl overflow-hidden border-2 border-brass/30 bg-[#181612] shadow-2xl p-2"
        >
          {/* 5x5 Perimeter Circuit */}
          <div className="relative w-full h-full grid grid-cols-5 grid-rows-5 gap-1.5">
            {Array.from({ length: 16 }, (_, i) => {
              const space = i + 1;
              const { row, col } = spaceToPerimeterCoord(space);
              const tile = state.desertTiles.find((t) => t.space === space);
              const canPlaceHere =
                isMyTurn &&
                actionTab === "tile" &&
                canPlaceDesertTile(space, activeId, state.track, state.desertTiles);
              const isFinishLine = space === 16;

              return (
                <button
                  key={space}
                  type="button"
                  disabled={!canPlaceHere}
                  onClick={() => {
                    if (!canPlaceHere) return;
                    soundFx.play("tap");
                    void session.dispatch({
                      type: "PLACE_TILE",
                      payload: { space, effect: tileEffect },
                    });
                    setActionTab("roll");
                  }}
                  style={{ gridRow: row + 1, gridColumn: col + 1 }}
                  className={cn(
                    "relative rounded-xl border flex flex-col items-start justify-between p-1.5 select-none transition-colors",
                    isFinishLine
                      ? "bg-brass/20 border-brass/60"
                      : space <= 3
                        ? "bg-emerald/12 border-emerald/30"
                        : "bg-[#231F18] border-white/10",
                    canPlaceHere &&
                      "ring-2 ring-brass cursor-pointer bg-brass/15 hover:bg-brass/25"
                  )}
                >
                  <span className="font-mono text-[10px] font-bold text-ink-muted flex items-center gap-0.5">
                    #{space}
                    {isFinishLine && <Flag className="w-3 h-3 text-brass" />}
                  </span>

                  {tile && (
                    <span
                      className={cn(
                        "self-end px-1.5 py-0.5 rounded text-[9px] font-mono font-extrabold",
                        tile.effect === 1
                          ? "bg-emerald/25 text-emerald border border-emerald/40"
                          : "bg-crimson/25 text-crimson border border-crimson/40"
                      )}
                    >
                      {tile.effect === 1 ? "+1" : "-1"}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Center 3x3 Pyramid Arena */}
            <div
              style={{ gridRow: "2 / span 3", gridColumn: "2 / span 3" }}
              className="rounded-2xl bg-[#12161E]/95 border border-brass/25 p-3 flex flex-col items-center justify-between text-center"
            >
              <div className="flex items-center justify-between w-full text-[10px] font-mono text-ink-muted">
                <span className="text-brass font-bold">
                  {isId ? `BABAK ${state.leg}` : `LEG ${state.leg}`}
                </span>
                <span>
                  {state.pyramidRemaining.length}/5 {isId ? "DADU" : "DICE"}
                </span>
              </div>

              <div className="flex flex-col items-center gap-2">
                <TactileDie
                  value={lastMove?.roll ?? null}
                  rollKey={lastMove?.seq ?? 0}
                  optimisticRolling={session.pendingActionType === "ROLL_PYRAMID"}
                  size="md"
                  accentColor={
                    lastMove ? CAMEL_META[lastMove.camel].hex : "#F59E0B"
                  }
                />
                <div className="flex items-center gap-1">
                  {CAMEL_COLORS.map((c) => {
                    const rolled = state.rolledThisLeg.find((r) => r.camel === c);
                    return (
                      <span
                        key={c}
                        style={{
                          backgroundColor: rolled
                            ? CAMEL_META[c].hex
                            : "rgba(255,255,255,0.08)",
                          color: rolled ? "#0D1117" : "#7D8794",
                        }}
                        className="w-6 h-6 rounded-md font-mono text-[11px] font-extrabold flex items-center justify-center border border-white/10"
                        title={CAMEL_META[c].name}
                      >
                        {rolled ? rolled.roll : "?"}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-1 text-[10px] font-mono text-ink-secondary">
                <span>1st:</span>
                <span
                  className="font-bold"
                  style={{ color: CAMEL_META[rankings[0]].hex }}
                >
                  {isId ? CAMEL_META[rankings[0]].nameId : CAMEL_META[rankings[0]].name}
                </span>
                <span>•</span>
                <span>2nd:</span>
                <span
                  className="font-bold"
                  style={{ color: CAMEL_META[rankings[1]].hex }}
                >
                  {isId ? CAMEL_META[rankings[1]].nameId : CAMEL_META[rankings[1]].name}
                </span>
              </div>
            </div>
          </div>

          {/* GPU-Composited Stacking Camels Layer (tile-by-tile stack hopping!) */}
          <div className="absolute inset-2 pointer-events-none">
            {CAMEL_COLORS.map((camel) => {
              let space = 1;
              let stackIdx = 0;
              for (const [spStr, stack] of Object.entries(visualTrack)) {
                const idx = stack.indexOf(camel);
                if (idx !== -1) {
                  space = Number(spStr);
                  stackIdx = idx;
                  break;
                }
              }

              const { row, col } = spaceToPerimeterCoord(space);
              const isCarriedNow = Boolean(
                isHopping && lastMove?.carried.includes(camel)
              );

              return (
                <motion.div
                  key={camel}
                  animate={{
                    x: `${col * 100}%`,
                    y: `${row * 100}%`,
                  }}
                  transition={getSpring(liteMode, SPRING_HOP)}
                  style={{ zIndex: 10 + stackIdx * 4 + (isCarriedNow ? 20 : 0) }}
                  className="absolute top-0 left-0 w-[20%] h-[20%] flex items-center justify-center will-change-transform"
                >
                  <motion.div
                    key={isCarriedNow ? `hop_${lastMove?.seq}_${stepIndex}` : "rest"}
                    animate={
                      isCarriedNow && !liteMode
                        ? {
                            y: [-stackIdx * 9, -stackIdx * 9 - 10, -stackIdx * 9],
                            scale: [1, 1.15, 1],
                          }
                        : { y: -stackIdx * 9, scale: 1 }
                    }
                    transition={
                      isCarriedNow && !liteMode
                        ? { duration: 0.13, ease: "easeOut" }
                        : getSpring(liteMode)
                    }
                    style={{ backgroundColor: CAMEL_META[camel].hex }}
                    className="w-8 h-6 sm:w-10 sm:h-7 rounded-lg border-2 border-[#0D0F14] shadow-md flex items-center justify-center"
                    title={`${CAMEL_META[camel].name} (#${space})`}
                  >
                    <CamelTokenSvg color="#0D0F14" className="w-4 h-4 sm:w-5 sm:h-5" />
                  </motion.div>
                </motion.div>
              );
            })}
          </div>
        </ShakeBox>
      </div>

      {/* Right/Bottom: Standings & 4-Tab Action Dock */}
      <div className="shrink-0 lg:w-88 flex flex-col gap-2.5 justify-between">
        {/* Purse Standings */}
        <div className="surface-card rounded-2xl p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase text-ink-muted">
              {isId ? "Koin & Tiket" : "Purses & Leg Tickets"}
            </span>
            <CountdownPill endsAt={state.turnEndsAt} />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5 max-h-36 lg:max-h-48 overflow-y-auto">
            {state.turnOrder.map((pid) => {
              const p = playerMap.get(pid);
              if (!p) return null;
              const isTurn = pid === activeId;
              const tickets = state.playerLegTickets[pid] ?? [];
              return (
                <div
                  key={pid}
                  className={cn(
                    "flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border",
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
                  <div className="flex items-center gap-1.5 shrink-0">
                    {tickets.slice(0, 3).map((t, i) => (
                      <span
                        key={i}
                        style={{ backgroundColor: CAMEL_META[t.camel].hex }}
                        className="w-4 h-4 rounded text-[9px] font-mono font-extrabold text-[#0D1117] flex items-center justify-center"
                      >
                        {t.value}
                      </span>
                    ))}
                    <span className="font-mono text-xs font-bold text-brass inline-flex items-center gap-0.5">
                      <Coins className="w-3 h-3" />
                      {state.coins[pid] ?? 0}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Ticker */}
        <div className="surface-inset rounded-xl px-3 py-2 text-xs text-ink-secondary flex items-start gap-2">
          <Sparkles className="w-3.5 h-3.5 text-brass shrink-0 mt-0.5" />
          <p className="leading-snug">{state.notice}</p>
        </div>

        {/* Turn Controls */}
        <div className="surface-card rounded-2xl p-3 space-y-2.5">
          {activePlayer?.isBot ? (
            <div className="py-3 text-center text-xs text-teal font-semibold inline-flex items-center justify-center gap-1.5 w-full">
              <Bot className="w-4 h-4" />
              {activePlayer.nickname} {isId ? "sedang bertaruh..." : "is making a wager..."}
            </div>
          ) : (
            <>
              {/* Action Tabs */}
              <div className="grid grid-cols-4 gap-1 bg-table-inset p-1 rounded-xl border border-white/8">
                {(
                  [
                    { id: "roll", label: isId ? "Dadu" : "Roll", icon: Dices },
                    { id: "leg", label: isId ? "Tiket" : "Bet", icon: Ticket },
                    { id: "tile", label: isId ? "Jebakan" : "Tile", icon: Sun },
                    { id: "overall", label: isId ? "Juara" : "Final", icon: Lock },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActionTab(tab.id)}
                    className={cn(
                      "min-h-[38px] rounded-lg text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors",
                      actionTab === tab.id
                        ? "bg-brass text-[#12161D]"
                        : "text-ink-secondary hover:text-ink-primary"
                    )}
                  >
                    <tab.icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              {actionTab === "roll" && (
                <Button
                  variant="primary"
                  size="lg"
                  disabled={!isMyTurn}
                  onClick={() => {
                    session.broadcastAnimationCue({
                      type: "dice_roll",
                      actorId: activeId,
                    });
                    void session.dispatch({ type: "ROLL_PYRAMID" });
                  }}
                  className="w-full"
                >
                  <Dices className="w-5 h-5" />
                  {isMyTurn
                    ? isId
                      ? "Kocok Piramida (+1 Koin)"
                      : "Shake Pyramid (+1 Coin)"
                    : isId
                      ? `Menunggu ${activePlayer?.nickname}...`
                      : `Waiting for ${activePlayer?.nickname}...`}
                </Button>
              )}

              {actionTab === "leg" && (
                <div className="grid grid-cols-5 gap-1.5">
                  {CAMEL_COLORS.map((c) => {
                    const topVal = state.legTicketStacks[c]?.[0];
                    return (
                      <button
                        key={c}
                        type="button"
                        disabled={!isMyTurn || !topVal}
                        onClick={() => {
                          soundFx.play("voteLock");
                          void session.dispatch({
                            type: "BET_LEG",
                            payload: { camel: c },
                          });
                        }}
                        style={{
                          borderColor: topVal ? CAMEL_META[c].hex : "rgba(255,255,255,0.08)",
                          backgroundColor: topVal ? `${CAMEL_META[c].hex}22` : undefined,
                        }}
                        className="min-h-[54px] rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer disabled:opacity-30"
                      >
                        <CamelTokenSvg color={CAMEL_META[c].hex} className="w-4 h-4" />
                        <span
                          className="inline-flex items-center gap-0.5 font-mono text-xs font-extrabold"
                          style={{ color: CAMEL_META[c].hex }}
                        >
                          {topVal ? (
                            <>
                              {topVal}
                              <Coins className="w-3 h-3" />
                            </>
                          ) : (
                            "—"
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {actionTab === "tile" && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    <Button
                      variant={tileEffect === 1 ? "emerald" : "secondary"}
                      size="sm"
                      onClick={() => setTileEffect(1)}
                    >
                      Oasis (+1)
                    </Button>
                    <Button
                      variant={tileEffect === -1 ? "danger" : "secondary"}
                      size="sm"
                      onClick={() => setTileEffect(-1)}
                    >
                      Mirage (-1)
                    </Button>
                  </div>
                  <p className="text-[11px] text-ink-secondary text-center">
                    {isId
                      ? "Ketuk petak kosong bercahaya (#2–#15) di papan untuk menaruh petakmu."
                      : "Tap any highlighted empty tile (#2–#15) on the track to place your tile."}
                  </p>
                </div>
              )}

              {actionTab === "overall" && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    <Button
                      variant={overallKind === "winner" ? "primary" : "secondary"}
                      size="sm"
                      onClick={() => setOverallKind("winner")}
                    >
                      {isId
                        ? `Juara 1 (${state.overallWinnerBetCount})`
                        : `Overall Winner (${state.overallWinnerBetCount})`}
                    </Button>
                    <Button
                      variant={overallKind === "loser" ? "danger" : "secondary"}
                      size="sm"
                      onClick={() => setOverallKind("loser")}
                    >
                      {isId
                        ? `Posisi Terakhir (${state.overallLoserBetCount})`
                        : `Overall Loser (${state.overallLoserBetCount})`}
                    </Button>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {CAMEL_COLORS.map((c) => {
                      const used = mySecret?.usedOverallCamels.includes(c) ?? false;
                      return (
                        <button
                          key={c}
                          type="button"
                          disabled={!isMyTurn || used}
                          onClick={() => {
                            soundFx.play("voteLock");
                            void session.dispatch({
                              type: "BET_OVERALL",
                              payload: { kind: overallKind, camel: c },
                            });
                          }}
                          style={{ borderColor: CAMEL_META[c].hex }}
                          className="min-h-[46px] rounded-xl border-2 bg-table-elevated flex flex-col items-center justify-center gap-0.5 cursor-pointer disabled:opacity-25"
                        >
                          <CamelTokenSvg color={CAMEL_META[c].hex} className="w-4 h-4" />
                          <span className="inline-flex items-center justify-center text-[9px] font-mono text-ink-secondary">
                            {used ? (
                              <Check className="w-3 h-3 text-emerald" />
                            ) : isId ? (
                              CAMEL_META[c].nameId.slice(0, 3)
                            ) : (
                              CAMEL_META[c].name.slice(0, 3)
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
