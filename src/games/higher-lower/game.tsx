"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  Gauge,
  Mountain,
  ShieldCheck,
  SlidersHorizontal,
  Trophy,
  Users,
  XCircle,
  Zap,
} from "lucide-react";
import { ReactionBar } from "@/components/session/floating-reactions";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { CountdownPill } from "@/components/ui/countdown-pill";
import { ShakeBox } from "@/components/ui/phase-stage";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { useAnimatedCounter } from "@/lib/engines/motion";
import {
  cardFlipTransition,
  fluidEase,
  layoutPositionTransition,
  tactileSpring,
} from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import type {
  HigherLowerChoice,
  HLPrivateState,
  HLPublicState,
} from "./engine";
import {
  formatStatValue,
  STAT_CATEGORIES,
  STAT_DECKS,
  type StatCategoryId,
} from "./stats-data";

const CATEGORY_ICON: Record<StatCategoryId, typeof Users> = {
  pop: Users,
  height: Building2,
  mountain: Mountain,
  speed: Gauge,
  stadium: Trophy,
  founded: Calendar,
};

const QUICK_TIMERS = [
  { seconds: 0, en: "Off", id: "Mati" },
  { seconds: 10, en: "10s", id: "10d" },
  { seconds: 15, en: "15s", id: "15d" },
  { seconds: 25, en: "25s", id: "25d" },
];

function RollingStatNumber({
  target,
  category,
  locale,
  liteMode,
}: {
  target: number;
  category: StatCategoryId;
  locale: "en" | "id";
  liteMode: boolean;
}) {
  const startFrom = category === "founded" ? Math.max(1800, target - 90) : 0;
  const shown = useAnimatedCounter(startFrom, target, liteMode);
  return <>{formatStatValue(shown, category, locale)}</>;
}

export default function HigherLowerGame({ session }: GameComponentProps) {
  const { liteMode, locale } = useSettings();
  const isId = locale === "id";
  const state = session.publicState as HLPublicState | null;

  const [configOpen, setConfigOpen] = useState(false);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [localUnlock, setLocalUnlock] = useState<{ key: string; playerId: string }>({
    key: "",
    playerId: "",
  });
  const [optimisticChoice, setOptimisticChoice] = useState<{
    key: string;
    choice: HigherLowerChoice;
  } | null>(null);

  const lastSoundKeyRef = useRef("");
  const expiredKeyRef = useRef("");

  const isOnline = session.mode === "online";
  const isQuestion = state?.step === "question";
  const isReveal = state?.step === "reveal";
  const roundKey = state?.roundKey ?? "";

  useEffect(() => {
    if (!state || state.step !== "question" || !state.turnEndsAt) return;
    const id = window.setInterval(
      () => setNowTick(Date.now()),
      liteMode ? 220 : 90
    );
    return () => window.clearInterval(id);
  }, [state, liteMode]);

  const fireExpire = useCallback(() => {
    if (!state || state.step !== "question" || !state.turnEndsAt) return;
    const k = `${state.roundKey}_${state.turnEndsAt}`;
    if (expiredKeyRef.current === k) return;
    expiredKeyRef.current = k;
    void session.dispatch({ type: "TIMER_EXPIRED" });
  }, [session, state]);

  useEffect(() => {
    if (!state || state.step !== "question" || !state.turnEndsAt) return;
    const grace = isOnline && !session.isHost ? 1200 : 120;
    const wait = Math.max(0, state.turnEndsAt - Date.now() + grace);
    const id = window.setTimeout(fireExpire, wait);
    return () => window.clearTimeout(id);
  }, [state, isOnline, session.isHost, fireExpire]);

  const humanPlayers = useMemo(
    () => session.players.filter((p) => !p.isBot),
    [session.players]
  );
  const isSoloLocal = !isOnline && humanPlayers.length === 1;

  const activePlayer = useMemo(() => {
    if (!state) return null;
    if (isOnline) return session.me;
    if (isSoloLocal) return humanPlayers[0] ?? null;
    const nextId = state.playerOrder.find((pid) => {
      const pl = session.players.find((p) => p.id === pid);
      return pl && !pl.isBot && !state.submittedPlayerIds.includes(pid);
    });
    return nextId ? session.players.find((p) => p.id === nextId) ?? null : null;
  }, [state, isOnline, session.me, session.players, isSoloLocal, humanPlayers]);

  const myRevealSub = useMemo(() => {
    if (!state?.reveal) return null;
    if (isOnline && session.me) {
      return state.reveal.submissions.find((s) => s.playerId === session.me?.id) ?? null;
    }
    if (isSoloLocal && humanPlayers[0]) {
      return state.reveal.submissions.find((s) => s.playerId === humanPlayers[0].id) ?? null;
    }
    return null;
  }, [state, isOnline, session.me, isSoloLocal, humanPlayers]);

  const soundKey = state ? `${state.roundKey}_${state.step}` : "";
  useEffect(() => {
    if (!state || !soundKey || lastSoundKeyRef.current === soundKey) return;
    lastSoundKeyRef.current = soundKey;
    if (state.step === "question") {
      if (state.round > 1) soundFx.play("cardDeal");
      return;
    }
    soundFx.play("cardFlip");
    if (myRevealSub) {
      window.setTimeout(() => {
        if (myRevealSub.isCorrect) {
          soundFx.play(myRevealSub.newStreak >= 3 ? "streakUp" : "correctChime");
        } else {
          soundFx.play("error");
        }
      }, liteMode ? 60 : 260);
    }
  }, [soundKey, state, myRevealSub, liteMode]);

  const activePrivate = useMemo((): HLPrivateState | null => {
    if (!state || !activePlayer) return null;
    const raw = isOnline
      ? (session.myPrivateState as HLPrivateState | null)
      : (session.getLocalPrivateState(activePlayer.id) as HLPrivateState | null);
    if (!raw || raw.roundKey !== state.roundKey) return null;
    return raw;
  }, [state, activePlayer, isOnline, session]);

  const needsPassShield = Boolean(
    state &&
      isQuestion &&
      !isOnline &&
      !isSoloLocal &&
      activePlayer &&
      !(localUnlock.key === roundKey && localUnlock.playerId === activePlayer.id)
  );

  const hasSubmitted = Boolean(
    state &&
      activePlayer &&
      (state.submittedPlayerIds.includes(activePlayer.id) ||
        activePrivate?.submitted ||
        optimisticChoice?.key === `${roundKey}_${activePlayer.id}`)
  );

  const chosenDirection =
    activePrivate?.choice ??
    (activePlayer && optimisticChoice?.key === `${roundKey}_${activePlayer.id}`
      ? optimisticChoice.choice
      : null);

  const handleGuess = useCallback(
    (choice: HigherLowerChoice) => {
      if (!state || !isQuestion || !activePlayer || hasSubmitted) return;
      soundFx.play("voteLock");
      setConfigOpen(false);
      setOptimisticChoice({ key: `${roundKey}_${activePlayer.id}`, choice });
      void session.dispatch({
        type: "SUBMIT_GUESS",
        payload: { choice, playerId: activePlayer.id },
      });
      if (!isOnline && !isSoloLocal) {
        setLocalUnlock({ key: "", playerId: "" });
      }
    },
    [state, isQuestion, activePlayer, hasSubmitted, roundKey, session, isOnline, isSoloLocal]
  );

  const handleNext = useCallback(() => {
    if (!state || !isReveal) return;
    if (isOnline && !session.isHost) return;
    soundFx.play("tap");
    void session.dispatch({ type: "NEXT_ROUND" });
  }, [state, isReveal, isOnline, session]);

  // Keyboard shortcuts: ArrowUp/H = Higher, ArrowDown/L = Lower, Enter = Next
  useEffect(() => {
    if (!state || session.phase === "gameover") return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (state.step === "question" && !needsPassShield && !hasSubmitted) {
        if (e.key === "ArrowUp" || e.key.toLowerCase() === "h") {
          e.preventDefault();
          handleGuess("higher");
        } else if (e.key === "ArrowDown" || e.key.toLowerCase() === "l") {
          e.preventDefault();
          handleGuess("lower");
        }
      } else if (
        state.step === "reveal" &&
        e.key === "Enter" &&
        (!isOnline || session.isHost) &&
        !session.isBusy
      ) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    state,
    session.phase,
    session.isHost,
    session.isBusy,
    needsPassShield,
    hasSubmitted,
    isOnline,
    handleGuess,
    handleNext,
  ]);

  const rankedPlayers = useMemo(() => {
    if (!state) return session.players;
    return [...session.players].sort((a, b) => {
      const sd = (state.scores[b.id] ?? 0) - (state.scores[a.id] ?? 0);
      if (sd !== 0) return sd;
      return a.seatOrder - b.seatOrder;
    });
  }, [session.players, state]);

  const playerMap = useMemo(
    () => new Map(session.players.map((p) => [p.id, p])),
    [session.players]
  );

  if (!state) return null;

  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("higher-lower")}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  const catMeta = STAT_CATEGORIES[state.category];
  const CatIcon = CATEGORY_ICON[state.category];
  const canHostConfigure =
    state.canConfigure && isQuestion && (!isOnline || session.isHost);

  const totalWindowMs = state.timerSeconds > 0 ? state.timerSeconds * 1000 : 1;
  const remainingMs = state.turnEndsAt ? Math.max(0, state.turnEndsAt - nowTick) : 0;
  const timerRatio = state.turnEndsAt
    ? Math.max(0, Math.min(1, remainingMs / totalWindowMs))
    : 1;
  const isUrgent = Boolean(state.turnEndsAt && remainingMs <= 5000);

  const willFinish =
    isReveal &&
    (state.round >= state.maxRounds ||
      (state.winCondition === "target_score" &&
        Math.max(0, ...Object.values(state.scores)) >= state.targetScore));

  const wrongShakeKey =
    isReveal && myRevealSub && !myRevealSub.isCorrect ? state.round * 10 + 2 : 0;

  if (needsPassShield && activePlayer) {
    const done = humanPlayers.filter((h) =>
      state.submittedPlayerIds.includes(h.id)
    ).length;

    return (
      <div className="h-full overflow-y-auto">
        <div className="min-h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-table-elevated border border-white/10 text-xs text-ink-secondary">
            <ShieldCheck className="w-3.5 h-3.5 text-brass" />
            <span>
              {isId
                ? `Duel ${state.round} • Pemain ${done + 1} / ${humanPlayers.length}`
                : `Duel ${state.round} • Player ${done + 1} of ${humanPlayers.length}`}
            </span>
          </div>
          <motion.div
            key={`hl_shield_${roundKey}_${activePlayer.id}`}
            initial={liteMode ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={liteMode ? { duration: 0.08 } : tactileSpring}
            className="surface-card rounded-3xl p-6 sm:p-8 w-full flex flex-col items-center gap-4"
          >
            <AvatarBadge avatar={activePlayer.avatar} color={activePlayer.color} size="lg" />
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-ink-muted">
                {isId ? "Layar Privasi Estafet" : "Pass & Play Shield"}
              </p>
              <h2 className="font-display text-2xl font-bold mt-1">
                {isId ? "Berikan ke" : "Pass to"}{" "}
                <span style={{ color: activePlayer.color }}>
                  {activePlayer.nickname}
                </span>
              </h2>
            </div>
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => {
                soundFx.play("tap");
                setLocalUnlock({ key: roundKey, playerId: activePlayer.id });
              }}
            >
              <Eye className="w-4 h-4" />
              {isId
                ? `Saya ${activePlayer.nickname} — Tebak!`
                : `I'm ${activePlayer.nickname} — Ready`}
            </Button>
          </motion.div>
        </div>
      </div>
    );
  }

  const higherPickers =
    state.reveal?.submissions.filter((s) => s.choice === "higher") ?? [];
  const lowerPickers =
    state.reveal?.submissions.filter((s) => s.choice === "lower") ?? [];

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {isQuestion && state.turnEndsAt && (
        <div className="shrink-0 h-1 w-full bg-white/8 overflow-hidden">
          <div
            className={cn(
              "h-full w-full origin-left will-change-transform transition-colors duration-300",
              isUrgent ? "bg-crimson" : "bg-brass"
            )}
            style={{
              transform: `scaleX(${timerRatio})`,
              backgroundColor: isUrgent ? undefined : catMeta.accentHex,
            }}
          />
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        <div className="hud-safe-x py-3 sm:py-5 max-w-4xl mx-auto w-full space-y-3.5 sm:space-y-4">
          {/* Live Standings & Lock-In Strip */}
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {rankedPlayers.map((player, rIdx) => {
                const locked = state.submittedPlayerIds.includes(player.id);
                const score = state.scores[player.id] ?? 0;
                const streak = state.streaks[player.id] ?? 0;
                const rev = state.reveal?.submissions.find(
                  (s) => s.playerId === player.id
                );
                return (
                  <motion.div
                    key={player.id}
                    layout="position"
                    transition={layoutPositionTransition(liteMode)}
                    className={cn(
                      "shrink-0 flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-xl border text-xs transition-colors",
                      isReveal && rev?.isCorrect
                        ? "bg-emerald/14 border-emerald/40"
                        : isReveal && rev && !rev.isCorrect
                          ? "bg-crimson/10 border-crimson/25"
                          : activePlayer?.id === player.id
                            ? "bg-table-elevated border-brass/45"
                            : "bg-table-surface/90 border-white/8"
                    )}
                  >
                    <div className="relative shrink-0">
                      <AvatarBadge
                        avatar={player.avatar}
                        color={player.color}
                        size="xs"
                      />
                      {isQuestion && locked && (
                        <motion.span
                          initial={liteMode ? { opacity: 0 } : { scale: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={tactileSpring}
                          className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald text-[#0D0F14] flex items-center justify-center ring-2 ring-[#0D0F14]"
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </motion.span>
                      )}
                      {rIdx === 0 && score > 0 && (
                        <span className="absolute -top-1 -left-1 w-3.5 h-3.5 rounded-full bg-brass text-[#0D0F14] flex items-center justify-center">
                          <Trophy className="w-2 h-2" />
                        </span>
                      )}
                    </div>
                    <span className="max-w-[68px] truncate font-medium text-ink-primary">
                      {player.nickname}
                    </span>
                    <span className="font-mono font-bold text-brass">{score}</span>
                    {isReveal && rev && rev.pointsEarned > 0 && (
                      <span className="font-mono text-[10px] font-bold text-emerald">
                        +{rev.pointsEarned}
                      </span>
                    )}
                    {streak >= 2 && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-mono font-bold text-brass-bright">
                        <Flame className="w-3 h-3" />
                        {streak}
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </div>

            {isQuestion && state.turnEndsAt && (
              <div className="hidden sm:block shrink-0">
                <CountdownPill endsAt={state.turnEndsAt} />
              </div>
            )}

            {canHostConfigure && (
              <button
                type="button"
                onClick={() => {
                  soundFx.play("tap");
                  setConfigOpen((v) => !v);
                }}
                className={cn(
                  "shrink-0 min-h-[36px] px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors",
                  configOpen
                    ? "bg-brass text-[#0D0F14] border-brass"
                    : "bg-table-elevated border-white/12 text-ink-secondary hover:text-ink-primary"
                )}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {isId ? "Topik & Timer" : "Deck & Timer"}
                </span>
              </button>
            )}
          </div>

          {/* Host Quick-Config Panel */}
          <AnimatePresence initial={false}>
            {configOpen && canHostConfigure && (
              <motion.div
                initial={liteMode ? { opacity: 0 } : { opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={liteMode ? { opacity: 0 } : { opacity: 0, y: -8 }}
                className="surface-card rounded-2xl p-3.5 space-y-3 border-brass/30"
              >
                <div className="space-y-1.5">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                    {isId ? "Kategori Statistik" : "Stat Category"}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {STAT_DECKS.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          soundFx.play("tap");
                          void session.dispatch({
                            type: "CONFIGURE_QUIZ",
                            payload: { deckId: d.id },
                          });
                        }}
                        className={cn(
                          "min-h-[34px] px-3 rounded-lg text-xs font-semibold border cursor-pointer transition-colors",
                          state.deckId === d.id
                            ? "bg-brass text-[#0D0F14] border-brass"
                            : "bg-table-base text-ink-secondary border-white/10 hover:text-ink-primary"
                        )}
                      >
                        {isId ? d.labelId : d.labelEn}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                    {isId ? "Waktu per Duel" : "Duel Timer"}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_TIMERS.map((qt) => (
                      <button
                        key={qt.seconds}
                        type="button"
                        onClick={() => {
                          soundFx.play("tap");
                          void session.dispatch({
                            type: "CONFIGURE_QUIZ",
                            payload: { timerSeconds: qt.seconds },
                          });
                        }}
                        className={cn(
                          "min-h-[34px] px-3 rounded-lg text-xs font-mono font-bold border cursor-pointer transition-colors",
                          state.timerSeconds === qt.seconds
                            ? "bg-brass text-[#0D0F14] border-brass"
                            : "bg-table-base text-ink-secondary border-white/10 hover:text-ink-primary"
                        )}
                      >
                        {isId ? qt.id : qt.en}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Category Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-white/10 text-xs font-semibold"
              style={{
                backgroundColor: `${catMeta.accentHex}1c`,
                color: catMeta.accentHex,
              }}
            >
              <CatIcon className="w-4 h-4" />
              <span>{isId ? catMeta.metricId : catMeta.metricEn}</span>
            </div>
            <span className="font-mono text-xs text-ink-secondary px-2.5 py-1 rounded-xl bg-table-surface border border-white/8">
              {state.winCondition === "target_score"
                ? `R${state.round} • ${isId ? "Target" : "Goal"} ${state.targetScore}`
                : `${state.round} / ${state.maxRounds}`}{" "}
              • {state.submittedPlayerIds.length}/{state.playerOrder.length}
            </span>
          </div>

          {/* ================= VS DUAL CARD STAGE ================= */}
          <ShakeBox triggerKey={wrongShakeKey}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={roundKey}
                initial={liteMode ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={liteMode ? { opacity: 0 } : { opacity: 0, y: -10 }}
                transition={liteMode ? { duration: 0.08 } : { duration: 0.25, ease: fluidEase }}
                className="relative grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 items-stretch"
              >
                {/* CARD A: Known Anchor */}
                <div className="surface-card rounded-3xl p-5 sm:p-7 flex flex-col items-center justify-center text-center gap-3 relative overflow-hidden min-h-[188px] sm:min-h-[240px]">
                  {!liteMode && (
                    <div
                      className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-44 rounded-full opacity-16 blur-3xl"
                      style={{ backgroundColor: catMeta.accentHex }}
                    />
                  )}
                  <span className="relative text-[10px] font-mono uppercase tracking-[0.2em] text-ink-muted px-2.5 py-0.5 rounded-full bg-white/5 border border-white/8">
                    {isId ? "Patokan" : "Known Stat"}
                  </span>
                  <div className="relative space-y-1">
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-primary leading-tight">
                      {isId ? state.anchor.nameId : state.anchor.nameEn}
                    </h2>
                    <p className="text-xs text-ink-secondary">
                      {isId ? state.anchor.subId : state.anchor.subEn}
                    </p>
                  </div>
                  <div
                    className="relative mt-1 px-4 py-2 rounded-2xl bg-[#0D1017] border border-white/10 font-mono text-2xl sm:text-3xl font-bold tracking-tight"
                    style={{ color: catMeta.accentHex }}
                  >
                    {formatStatValue(state.anchor.value, state.category, locale)}
                  </div>
                </div>

                {/* CENTER VS MEDALLION */}
                <div className="pointer-events-none flex items-center justify-center -my-5 md:my-0 md:absolute md:inset-0 z-10">
                  <motion.div
                    key={`vs_${roundKey}_${state.step}`}
                    initial={liteMode ? undefined : { scale: 0.8 }}
                    animate={{ scale: 1 }}
                    transition={tactileSpring}
                    className={cn(
                      "w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 flex items-center justify-center font-display text-sm font-black shadow-xl",
                      isReveal && myRevealSub?.isCorrect
                        ? "bg-emerald border-white text-[#0D0F14]"
                        : isReveal && myRevealSub && !myRevealSub.isCorrect
                          ? "bg-crimson border-white text-white"
                          : "bg-brass border-[#0D0F14] text-[#0D0F14]"
                    )}
                  >
                    {isReveal && myRevealSub?.isCorrect ? (
                      <Check className="w-6 h-6 stroke-[3]" />
                    ) : isReveal && myRevealSub && !myRevealSub.isCorrect ? (
                      <XCircle className="w-6 h-6" />
                    ) : (
                      "VS"
                    )}
                  </motion.div>
                </div>

                {/* CARD B: Mystery Challenger (3D rotateY flip reveal!) */}
                <div className="perspective-1000 min-h-[188px] sm:min-h-[240px]">
                  <motion.div
                    initial={false}
                    animate={{ rotateY: isReveal ? 180 : 0 }}
                    transition={cardFlipTransition(liteMode)}
                    className="relative w-full h-full preserve-3d will-change-transform min-h-[188px] sm:min-h-[240px]"
                  >
                    {/* FRONT FACE (Hidden Stat) */}
                    <div className="backface-hidden surface-card rounded-3xl p-5 sm:p-7 flex flex-col items-center justify-center text-center gap-3 absolute inset-0 border-brass/25">
                      <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brass px-2.5 py-0.5 rounded-full bg-brass/12 border border-brass/30">
                        {isId ? "Tebak Angkanya" : "Challenger"}
                      </span>
                      <div className="space-y-1">
                        <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-primary leading-tight">
                          {isId ? state.challenger.nameId : state.challenger.nameEn}
                        </h2>
                        <p className="text-xs text-ink-secondary">
                          {isId ? state.challenger.subId : state.challenger.subEn}
                        </p>
                      </div>
                      <div className="mt-1 px-6 py-2 rounded-2xl bg-[#0D1017] border border-dashed border-brass/40 font-mono text-2xl sm:text-3xl font-bold text-brass">
                        ? ? ?
                      </div>
                    </div>

                    {/* BACK FACE (Flipped Revealed Stat with Rolling Counter!) */}
                    <div
                      className={cn(
                        "backface-hidden rotate-y-180 surface-card rounded-3xl p-5 sm:p-7 flex flex-col items-center justify-center text-center gap-2.5 absolute inset-0",
                        state.reveal?.correctChoice === "higher"
                          ? "border-emerald/55"
                          : "border-cobalt/55"
                      )}
                    >
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-[0.18em] px-2.5 py-0.5 rounded-full font-bold border",
                          state.reveal?.correctChoice === "higher"
                            ? "bg-emerald/15 text-emerald border-emerald/40"
                            : "bg-cobalt/15 text-cobalt border-cobalt/40"
                        )}
                      >
                        {state.reveal?.correctChoice === "higher" ? (
                          <>
                            <ArrowUp className="w-3 h-3" />
                            {isId ? catMeta.higherWordId : catMeta.higherWordEn}
                          </>
                        ) : (
                          <>
                            <ArrowDown className="w-3 h-3" />
                            {isId ? catMeta.lowerWordId : catMeta.lowerWordEn}
                          </>
                        )}
                      </span>
                      <div className="space-y-0.5">
                        <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-primary leading-tight">
                          {isId ? state.challenger.nameId : state.challenger.nameEn}
                        </h2>
                      </div>
                      <div className="px-4 py-2 rounded-2xl bg-[#0D1017] border border-emerald/35 font-mono text-2xl sm:text-3xl font-bold text-ink-primary">
                        {isReveal && state.reveal ? (
                          <RollingStatNumber
                            target={state.reveal.challengerValue}
                            category={state.category}
                            locale={locale}
                            liteMode={liteMode}
                          />
                        ) : (
                          "—"
                        )}
                      </div>
                      {state.reveal && (state.reveal.noteEn || state.reveal.noteId) && (
                        <p className="text-[11px] sm:text-xs text-ink-secondary max-w-xs leading-snug">
                          {isId ? state.reveal.noteId : state.reveal.noteEn}
                        </p>
                      )}
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            </AnimatePresence>
          </ShakeBox>

          {/* ================= HIGHER / LOWER TACTILE BUTTONS ================= */}
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                {
                  dir: "higher" as HigherLowerChoice,
                  label: isId ? catMeta.higherWordId : catMeta.higherWordEn,
                  sub: isId ? "dari patokan" : "than anchor",
                  icon: ArrowUp,
                  keyHint: "↑ / H",
                  pickers: higherPickers,
                },
                {
                  dir: "lower" as HigherLowerChoice,
                  label: isId ? catMeta.lowerWordId : catMeta.lowerWordEn,
                  sub: isId ? "dari patokan" : "than anchor",
                  icon: ArrowDown,
                  keyHint: "↓ / L",
                  pickers: lowerPickers,
                },
              ] as const
            ).map((btn) => {
              const Icon = btn.icon;
              const isSelected = chosenDirection === btn.dir;
              const isCorrectDir = isReveal && state.reveal?.correctChoice === btn.dir;
              const isMyWrong =
                isReveal &&
                myRevealSub?.choice === btn.dir &&
                !myRevealSub.isCorrect;

              return (
                <motion.button
                  key={btn.dir}
                  type="button"
                  disabled={!isQuestion || !activePlayer || hasSubmitted}
                  whileTap={
                    !liteMode && isQuestion && !hasSubmitted
                      ? { scale: 0.96 }
                      : undefined
                  }
                  transition={tactileSpring}
                  onClick={() => handleGuess(btn.dir)}
                  className={cn(
                    "min-h-[76px] sm:min-h-[86px] px-4 py-3 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-colors will-change-transform",
                    isQuestion &&
                      !hasSubmitted &&
                      (btn.dir === "higher"
                        ? "bg-emerald/12 border-emerald/35 hover:bg-emerald/20 text-emerald cursor-pointer"
                        : "bg-crimson/12 border-crimson/35 hover:bg-crimson/20 text-crimson cursor-pointer"),
                    isQuestion &&
                      isSelected &&
                      "bg-brass/20 border-brass ring-2 ring-brass/60 text-brass",
                    isQuestion &&
                      hasSubmitted &&
                      !isSelected &&
                      "bg-table-surface/50 border-white/8 text-ink-muted opacity-45",
                    isCorrectDir &&
                      "bg-emerald/20 border-emerald ring-2 ring-emerald/60 text-emerald",
                    isMyWrong &&
                      "bg-crimson/20 border-crimson ring-1 ring-crimson/60 text-crimson",
                    isReveal &&
                      !isCorrectDir &&
                      !isMyWrong &&
                      "bg-table-surface/50 border-white/8 text-ink-muted opacity-60"
                  )}
                >
                  <div className="flex items-center gap-2 font-display text-base sm:text-xl font-bold">
                    <Icon className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.6]" />
                    <span>{btn.label}</span>
                  </div>
                  {isQuestion ? (
                    <span
                      className={cn(
                        "text-[11px] font-mono opacity-75",
                        !isSelected && "hidden sm:inline"
                      )}
                    >
                      {isSelected
                        ? isId
                          ? "Terkunci!"
                          : "Locked in!"
                        : btn.keyHint}
                    </span>
                  ) : (
                    <div className="flex items-center gap-1 pt-0.5">
                      {btn.pickers.slice(0, 5).map((sub) => {
                        const pl = playerMap.get(sub.playerId);
                        if (!pl) return null;
                        return (
                          <div key={sub.playerId} title={pl.nickname}>
                            <AvatarBadge
                              avatar={pl.avatar}
                              color={pl.color}
                              size="xs"
                            />
                          </div>
                        );
                      })}
                      {btn.pickers.length === 0 && (
                        <span className="text-[10px] font-mono opacity-60">0</span>
                      )}
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>

          {/* Waiting hint + Force Reveal */}
          {isQuestion && (hasSubmitted || (isOnline && session.isHost)) && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-ink-secondary inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-brass" />
                {isId
                  ? `${state.submittedPlayerIds.length}/${state.playerOrder.length} pemain sudah mengunci pilihan...`
                  : `${state.submittedPlayerIds.length}/${state.playerOrder.length} players locked in...`}
              </p>
              {(!isOnline || session.isHost) && state.submittedPlayerIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => void session.dispatch({ type: "FORCE_REVEAL" })}
                  className="min-h-[34px] px-3 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-semibold text-ink-secondary hover:text-ink-primary cursor-pointer"
                >
                  {isId ? "Buka Sekarang" : "Reveal Now"}
                </button>
              )}
            </div>
          )}

          {/* Reveal Feedback Pill */}
          {isReveal && myRevealSub && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {myRevealSub.isCorrect ? (
                <>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald/18 border border-emerald/40 text-emerald text-xs font-mono font-bold">
                    <CheckCircle2 className="w-4 h-4" />+{myRevealSub.pointsEarned}{" "}
                    {isId ? "poin" : "pts"}
                  </span>
                  {myRevealSub.speedPts > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-brass/18 text-brass text-xs font-mono font-bold">
                      <Zap className="w-3.5 h-3.5" />+1 {isId ? "Cepat" : "Fast"}
                    </span>
                  )}
                  {myRevealSub.streakPts > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-brass-bright/18 text-brass-bright text-xs font-mono font-bold">
                      <Flame className="w-3.5 h-3.5" />+1 ({myRevealSub.newStreak}×)
                    </span>
                  )}
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-crimson/18 border border-crimson/35 text-crimson text-xs font-semibold">
                  <XCircle className="w-4 h-4" />
                  {myRevealSub.timedOut
                    ? isId
                      ? "Waktu habis — streak tereset!"
                      : "Time's up — streak reset!"
                    : isId
                      ? "Meleset — streak tereset!"
                      : "Wrong call — streak reset!"}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sticky Action Dock on Reveal */}
      {isReveal && (
        <div className="shrink-0 border-t border-white/10 bg-[#0D0F14]/95 py-3">
          <div className="hud-safe-x max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <ReactionBar onSend={session.broadcastReaction} />
            {!isOnline || session.isHost ? (
              <Button
                variant="primary"
                size="lg"
                disabled={session.isBusy}
                onClick={handleNext}
                className="w-full sm:w-auto sm:min-w-[210px]"
              >
                {willFinish ? (
                  <>
                    <Trophy className="w-4 h-4" />
                    {isId ? "Lihat Podium Akhir" : "See Final Podium"}
                  </>
                ) : (
                  <>
                    <span>{isId ? "Duel Berikutnya" : "Next Duel"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            ) : (
              <p className="text-xs text-ink-secondary font-medium py-2">
                {isId
                  ? "Menunggu Host lanjut ke duel berikutnya..."
                  : "Waiting for host to start the next duel..."}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
