"use client";

import { useState, type FormEvent, type PointerEvent } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Eye,
  Minus,
  Plus,
  Send,
  Sparkles,
} from "lucide-react";
import { PrivacyShield } from "@/components/session/privacy-shield";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { useTurnTimer } from "@/lib/engines/timer";
import { clamp, cn, formatClock } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import type { WavelengthPrivateState, WavelengthPublicState } from "./engine";

const CX = 180;
const CY = 188;
const RADIUS = 144;

function polarPoint(deg: number, r = RADIUS): { x: number; y: number } {
  const rad = ((180 - deg) * Math.PI) / 180;
  return {
    x: CX + r * Math.cos(rad),
    y: CY - r * Math.sin(rad),
  };
}

function wedgePath(startDeg: number, endDeg: number): string {
  const a = clamp(startDeg, 0, 180);
  const b = clamp(endDeg, 0, 180);
  const p1 = polarPoint(a);
  const p2 = polarPoint(b);
  const largeArc = b - a > 180 ? 1 : 0;
  return `M ${CX} ${CY} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`;
}

function SpectrumDial({
  dialAngle,
  targetAngle,
  showTarget,
  interactive,
  liteMode,
  onChangeAngle,
  onCommitAngle,
}: {
  dialAngle: number;
  targetAngle: number | null;
  showTarget: boolean;
  interactive: boolean;
  liteMode: boolean;
  onChangeAngle?: (angle: number) => void;
  onCommitAngle?: (angle: number) => void;
}) {
  const computeAngleFromEvent = (e: PointerEvent<SVGSVGElement>): number => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = 360 / Math.max(1, rect.width);
    const scaleY = 212 / Math.max(1, rect.height);
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    const dx = x - CX;
    const dy = Math.max(0, CY - y);
    const rawDeg = 180 - (Math.atan2(dy, dx) * 180) / Math.PI;
    return Math.round(clamp(rawDeg, 4, 176));
  };

  const handlePointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const deg = computeAngleFromEvent(e);
    onChangeAngle?.(deg);
  };

  const handlePointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!interactive || e.buttons === 0) return;
    e.preventDefault();
    const deg = computeAngleFromEvent(e);
    onChangeAngle?.(deg);
  };

  const handlePointerUp = (e: PointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    const deg = computeAngleFromEvent(e);
    onCommitAngle?.(deg);
  };

  return (
    <svg
      viewBox="0 0 360 212"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className={cn(
        "touch-surface w-full max-w-[440px] mx-auto block select-none",
        interactive ? "cursor-grab active:cursor-grabbing" : "cursor-default"
      )}
      aria-label="Wavelength spectrum dial"
    >
      {/* Outer Semi-Circle Shell */}
      <path
        d={wedgePath(0, 180)}
        fill="#19222D"
        stroke="rgba(245, 242, 235, 0.14)"
        strokeWidth="2.5"
      />

      {/* Subtle Tick Marks */}
      {[15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165].map((tick) => {
        const inner = polarPoint(tick, RADIUS - 10);
        const outer = polarPoint(tick, RADIUS);
        return (
          <line
            key={tick}
            x1={inner.x}
            y1={inner.y}
            x2={outer.x}
            y2={outer.y}
            stroke="rgba(245, 242, 235, 0.18)"
            strokeWidth={tick === 90 ? "2" : "1.2"}
          />
        );
      })}

      {/* Target Scoring Wedges (Mounted ONLY when revealed or Psychic peeking) */}
      {showTarget && targetAngle !== null && (
        <motion.g
          initial={liteMode ? { opacity: 0.7 } : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={liteMode ? { duration: 0.1 } : { duration: 0.35 }}
          style={{ transformOrigin: `${CX}px ${CY}px` }}
        >
          {/* 2-pt Outer Band (±22°) */}
          <path d={wedgePath(targetAngle - 22, targetAngle + 22)} fill="#4A90E2" opacity={0.85} />
          {/* 3-pt Inner Band (±13°) */}
          <path d={wedgePath(targetAngle - 13, targetAngle + 13)} fill="#38B27A" opacity={0.92} />
          {/* 4-pt Bullseye (±5°) */}
          <path d={wedgePath(targetAngle - 5, targetAngle + 5)} fill="#E5A93C" />
        </motion.g>
      )}

      {/* Closed Shutter Pattern when Hidden */}
      {!showTarget && (
        <g opacity={0.5}>
          <path
            d={wedgePath(0, 180)}
            fill="none"
            stroke="rgba(229, 169, 60, 0.25)"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
          <text
            x={CX}
            y={120}
            textAnchor="middle"
            fill="#6C7987"
            fontSize="11"
            fontFamily="monospace"
            letterSpacing="2"
          >
            TARGET HIDDEN
          </text>
        </g>
      )}

      {/* Brass Dial Needle */}
      <motion.g
        animate={{ rotate: dialAngle - 90 }}
        transition={
          liteMode
            ? { duration: 0.05 }
            : { type: "spring", stiffness: 300, damping: 28 }
        }
        style={{ transformOrigin: `${CX}px ${CY}px` }}
      >
        <line
          x1={CX}
          y1={CY}
          x2={CX}
          y2={CY - RADIUS + 8}
          stroke="#E05252"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle cx={CX} cy={CY - RADIUS + 12} r="7" fill="#F5F2EB" stroke="#E05252" strokeWidth="3" />
      </motion.g>

      {/* Center Hub */}
      <circle cx={CX} cy={CY} r="15" fill="#141A22" stroke="#E5A93C" strokeWidth="3" />
      <circle cx={CX} cy={CY} r="5" fill="#E5A93C" />
    </svg>
  );
}

export default function WavelengthGame({ session }: GameComponentProps) {
  const { liteMode } = useSettings();
  const state = session.publicState as WavelengthPublicState | null;
  const mySecret = session.myPrivateState as WavelengthPrivateState | null;

  const [clueInput, setClueInput] = useState("");
  const [localPsychicPeekOpen, setLocalPsychicPeekOpen] = useState(false);
  const [localDrag, setLocalDrag] = useState<{ round: number; angle: number } | null>(null);

  const { remainingSeconds, isUrgent } = useTurnTimer({
    endsAt: state?.turnEndsAt,
  });

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const psychic = playerMap.get(state.psychicId);
  const displayedAngle =
    localDrag && localDrag.round === state.round ? localDrag.angle : state.dialAngle;

  // ====================== GAME OVER ======================
  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("wavelength")}
          onReturnToLobby={() => void session.returnToLobby()}
          extraContent={
            state.roundResult ? (
              <div className="surface-card rounded-2xl p-4 space-y-2">
                <p className="text-xs font-mono uppercase text-ink-muted text-center">
                  Final Spectrum • {state.spectrum[0]} ↔ {state.spectrum[1]}
                </p>
                <SpectrumDial
                  dialAngle={state.roundResult.dialAngle}
                  targetAngle={state.roundResult.targetAngle}
                  showTarget
                  interactive={false}
                  liteMode={liteMode}
                />
              </div>
            ) : null
          }
        />
      </div>
    );
  }

  // ====================== LOCAL PSYCHIC HOLD-TO-PEEK PRIVACY SHIELD ======================
  if (
    session.mode === "local" &&
    session.phase === "psychic_clue" &&
    localPsychicPeekOpen &&
    psychic
  ) {
    const psychicSecret = session.getLocalPrivateState(
      psychic.id
    ) as WavelengthPrivateState | null;

    return (
      <div className="h-full overflow-y-auto flex items-center justify-center">
        <PrivacyShield
          player={psychic}
          subtitle={`Psychic only — hold to view the secret wavelength target between "${state.spectrum[0]}" and "${state.spectrum[1]}".`}
          confirmLabel="Hide Target & Enter Clue"
          onConfirm={() => setLocalPsychicPeekOpen(false)}
          renderSecret={() => (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold px-2">
                <span className="text-cobalt">{state.spectrum[0]}</span>
                <span className="text-brass">{state.spectrum[1]}</span>
              </div>
              <SpectrumDial
                dialAngle={90}
                targetAngle={psychicSecret?.targetAngle ?? 90}
                showTarget
                interactive={false}
                liteMode={liteMode}
              />
              <p className="text-[11px] text-ink-secondary">
                Brass = 4 pts • Emerald = 3 pts • Cobalt = 2 pts
              </p>
            </div>
          )}
        />
      </div>
    );
  }

  const isOnlinePsychic =
    session.mode === "online" && Boolean(mySecret?.isPsychic && mySecret.targetAngle !== null);

  const showTargetOnMainDial =
    session.phase === "reveal_result" ||
    (session.phase === "psychic_clue" && isOnlinePsychic);

  const visibleTargetAngle =
    session.phase === "reveal_result"
      ? state.roundResult?.targetAngle ?? null
      : isOnlinePsychic
        ? mySecret?.targetAngle ?? null
        : null;

  const canTuneDial =
    session.phase === "tune_dial" &&
    (session.mode === "local" || session.me?.id !== state.psychicId);

  const canGiveClue =
    session.phase === "psychic_clue" &&
    (session.mode === "local" || session.me?.id === state.psychicId || session.isHost);

  const handleClueSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!clueInput.trim()) return;
    soundFx.play("turnAlert");
    void session.dispatch({
      type: "SUBMIT_CLUE",
      payload: { clue: clueInput.trim() },
    });
    setClueInput("");
  };

  const nudgeDial = (delta: number) => {
    if (!canTuneDial) return;
    soundFx.play("tap");
    const next = Math.round(clamp(displayedAngle + delta, 4, 176));
    setLocalDrag({ round: state.round, angle: next });
    void session.dispatch({ type: "SET_DIAL", payload: { angle: next } });
  };

  return (
    <div className="h-full flex flex-col max-w-3xl mx-auto w-full px-3 sm:px-4 py-2.5 gap-2.5">
      {/* Top Score & Round Strip */}
      <div className="surface-card rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        {state.variant === "teams" ? (
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "px-3 py-1 rounded-xl font-mono text-xs sm:text-sm font-bold",
                state.activeTeam === "amber"
                  ? "bg-brass text-[#12161D]"
                  : "bg-brass/15 text-brass"
              )}
            >
              AMBER {state.teamScores.amber}/{state.targetScore}
            </span>
            <span
              className={cn(
                "px-3 py-1 rounded-xl font-mono text-xs sm:text-sm font-bold",
                state.activeTeam === "teal"
                  ? "bg-teal text-[#0b1717]"
                  : "bg-teal/15 text-teal"
              )}
            >
              TEAL {state.teamScores.teal}/{state.targetScore}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-xl bg-brass/18 text-brass font-mono text-xs sm:text-sm font-bold">
              CO-OP SCORE: {state.coopScore}
            </span>
            <span className="text-xs font-mono text-ink-muted">
              Card {state.round}/{state.maxRounds}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2">
          {psychic && (
            <div className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
              <AvatarBadge avatar={psychic.avatar} color={psychic.color} size="xs" />
              <span>
                Psychic: <strong className="text-ink-primary">{psychic.nickname}</strong>
              </span>
            </div>
          )}
          {remainingSeconds !== null && (
            <div
              className={cn(
                "px-2.5 py-1 rounded-xl font-mono text-xs font-bold flex items-center gap-1",
                isUrgent ? "bg-crimson/20 text-crimson" : "bg-table-elevated text-ink-primary"
              )}
            >
              <Clock className="w-3.5 h-3.5" />
              {formatClock(remainingSeconds)}
            </div>
          )}
        </div>
      </div>

      {/* Center Stage: Clue Banner + Tactile Spectrum Dial */}
      <div className="flex-1 min-h-0 surface-card rounded-3xl p-4 sm:p-5 flex flex-col items-center justify-between gap-3 overflow-y-auto">
        {state.clue ? (
          <div className="text-center space-y-0.5">
            <p className="text-[11px] font-mono uppercase tracking-widest text-ink-muted">
              Psychic&apos;s Clue
            </p>
            <p className="font-display text-2xl sm:text-3xl font-bold text-brass">
              &ldquo;{state.clue}&rdquo;
            </p>
          </div>
        ) : (
          <p className="text-xs sm:text-sm text-ink-secondary text-center">
            {state.notice}
          </p>
        )}

        <div className="w-full space-y-3">
          <SpectrumDial
            dialAngle={displayedAngle}
            targetAngle={visibleTargetAngle}
            showTarget={showTargetOnMainDial}
            interactive={canTuneDial}
            liteMode={liteMode}
            onChangeAngle={(deg) => setLocalDrag({ round: state.round, angle: deg })}
            onCommitAngle={(deg) => {
              setLocalDrag({ round: state.round, angle: deg });
              void session.dispatch({ type: "SET_DIAL", payload: { angle: deg } });
            }}
          />

          {/* Two-Sided Spectrum Cards */}
          <div className="grid grid-cols-2 gap-2.5 max-w-md mx-auto">
            <div className="surface-inset rounded-2xl px-3.5 py-3 text-left border-l-4 border-l-cobalt">
              <p className="text-[10px] font-mono uppercase text-cobalt">← Left Pole</p>
              <p className="font-display text-sm sm:text-base font-bold text-ink-primary mt-0.5">
                {state.spectrum[0]}
              </p>
            </div>
            <div className="surface-inset rounded-2xl px-3.5 py-3 text-right border-r-4 border-r-brass">
              <p className="text-[10px] font-mono uppercase text-brass">Right Pole →</p>
              <p className="font-display text-sm sm:text-base font-bold text-ink-primary mt-0.5">
                {state.spectrum[1]}
              </p>
            </div>
          </div>
        </div>

        {/* Reveal Result Banner */}
        {session.phase === "reveal_result" && state.roundResult && (
          <div className="surface-inset rounded-2xl px-4 py-3 text-center space-y-1 max-w-md w-full">
            <p className="font-display text-base sm:text-lg font-bold text-emerald flex items-center justify-center gap-2">
              <Sparkles className="w-4 h-4 text-brass" />
              {state.roundResult.summary}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Thumb-Friendly Action Dock */}
      <div className="shrink-0 surface-card rounded-2xl p-3">
        {session.phase === "psychic_clue" && (
          canGiveClue ? (
            <form onSubmit={handleClueSubmit} className="flex flex-wrap gap-2">
              {session.mode === "local" && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setLocalPsychicPeekOpen(true)}
                >
                  <Eye className="w-4 h-4 text-brass" />
                  Peek Target
                </Button>
              )}
              <input
                type="text"
                value={clueInput}
                onChange={(e) => setClueInput(e.target.value)}
                maxLength={48}
                placeholder="Type your Wavelength clue..."
                className="flex-1 min-w-[160px] min-h-[46px] px-3.5 rounded-xl bg-table-base border border-white/14 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brass"
              />
              <Button
                type="submit"
                variant="primary"
                disabled={!clueInput.trim() || session.isBusy}
              >
                <Send className="w-4 h-4" />
                Send Clue
              </Button>
            </form>
          ) : (
            <p className="text-center text-sm text-ink-secondary py-2">
              Waiting for Psychic{" "}
              <span className="font-semibold text-ink-primary">{psychic?.nickname}</span> to
              broadcast a clue...
            </p>
          )
        )}

        {session.phase === "tune_dial" && (
          canTuneDial ? (
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                aria-label="Nudge dial left"
                onClick={() => nudgeDial(-5)}
              >
                <Minus className="w-4 h-4" />
              </Button>
              <Button
                variant="primary"
                size="lg"
                disabled={session.isBusy}
                onClick={() => {
                  soundFx.play("voteLock");
                  void session.dispatch({
                    type: "LOCK_DIAL",
                    payload: { angle: displayedAngle },
                  });
                }}
                className="flex-1"
              >
                <Check className="w-4 h-4" />
                Lock Dial Here
              </Button>
              <Button
                variant="secondary"
                size="sm"
                aria-label="Nudge dial right"
                onClick={() => nudgeDial(5)}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <p className="text-center text-sm text-ink-secondary py-2">
              Keep a poker face while your teammates tune the dial!
            </p>
          )
        )}

        {session.phase === "left_right_bet" && (
          <div className="space-y-2">
            <p className="text-xs text-center text-ink-secondary">
              {state.activeTeam === "amber" ? "Teal" : "Amber"} Team bonus call: Is the true
              bullseye to the LEFT or RIGHT of the needle?
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <Button
                variant="secondary"
                size="lg"
                disabled={session.isBusy}
                onClick={() => {
                  soundFx.play("cardFlip");
                  void session.dispatch({
                    type: "CALL_LEFT_RIGHT",
                    payload: { side: "left" },
                  });
                }}
              >
                <ArrowLeft className="w-4 h-4 text-cobalt" />
                True Target is LEFT
              </Button>
              <Button
                variant="secondary"
                size="lg"
                disabled={session.isBusy}
                onClick={() => {
                  soundFx.play("cardFlip");
                  void session.dispatch({
                    type: "CALL_LEFT_RIGHT",
                    payload: { side: "right" },
                  });
                }}
              >
                True Target is RIGHT
                <ArrowRight className="w-4 h-4 text-brass" />
              </Button>
            </div>
          </div>
        )}

        {session.phase === "reveal_result" && (
          <Button
            variant="primary"
            size="lg"
            disabled={session.isBusy}
            onClick={() => {
              soundFx.play("cardDeal");
              void session.dispatch({ type: "NEXT_ROUND" });
            }}
            className="w-full"
          >
            Next Spectrum Card
          </Button>
        )}
      </div>
    </div>
  );
}
