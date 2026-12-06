"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  HelpCircle,
  Keyboard,
  LayoutGrid,
  Lightbulb,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Split,
  Trophy,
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
import { fluidEase, layoutPositionTransition, tactileSpring } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { GameSessionView } from "@/types/game";
import type {
  QuizAnswerMode,
  QuizDeckOption,
  QuizPrivateState,
  QuizPublicQuestion,
  QuizPublicState,
} from "./types";

interface QuizStageProps {
  session: GameSessionView;
  accentHex: string;
  decks: readonly QuizDeckOption[];
  renderVisual: (params: {
    question: QuizPublicQuestion;
    revealed: boolean;
    locale: "en" | "id";
  }) => ReactNode;
  /** Compact visual framing for text-first trivia cards vs aspect-ratio artwork */
  visualLayout?: "flag" | "emblem" | "landmark" | "text-card";
  inputPlaceholderEn?: string;
  inputPlaceholderId?: string;
}

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;
const OPTION_BADGE_COLORS = [
  "bg-brass/18 text-brass border-brass/35",
  "bg-cobalt/18 text-cobalt border-cobalt/35",
  "bg-teal/18 text-teal border-teal/35",
  "bg-crimson/18 text-crimson border-crimson/35",
] as const;

const DIFFICULTY_META: Record<1 | 2 | 3, { en: string; id: string; cls: string }> = {
  1: { en: "Classic", id: "Klasik", cls: "bg-emerald/15 text-emerald border-emerald/30" },
  2: { en: "Medium", id: "Menengah", cls: "bg-brass/15 text-brass border-brass/30" },
  3: { en: "Expert", id: "Sulit", cls: "bg-crimson/15 text-crimson border-crimson/30" },
};

const QUICK_TIMERS = [
  { seconds: 0, labelEn: "Off", labelId: "Mati" },
  { seconds: 12, labelEn: "12s", labelId: "12d" },
  { seconds: 20, labelEn: "20s", labelId: "20d" },
  { seconds: 30, labelEn: "30s", labelId: "30d" },
];

function formatResponseSec(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return "";
  return `${(ms / 1000).toFixed(1)}s`;
}

export function QuizStage({
  session,
  accentHex,
  decks,
  renderVisual,
  visualLayout = "emblem",
  inputPlaceholderEn = "Type your answer...",
  inputPlaceholderId = "Ketik jawabanmu...",
}: QuizStageProps) {
  const { liteMode, locale } = useSettings();
  const isId = locale === "id";
  const state = session.publicState as QuizPublicState | null;

  const [typedDraft, setTypedDraft] = useState<{ key: string; value: string }>({
    key: "",
    value: "",
  });
  const [localUnlock, setLocalUnlock] = useState<{ key: string; playerId: string }>({
    key: "",
    playerId: "",
  });
  const [configOpen, setConfigOpen] = useState(false);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [optimisticPick, setOptimisticPick] = useState<{
    key: string;
    optionId: string;
  } | null>(null);

  const lastSoundStepRef = useRef<string>("");
  const expiredSentRef = useRef<string>("");

  const roundKey = state?.question.roundKey ?? "";
  const isQuestion = state?.step === "question";
  const isReveal = state?.step === "reveal";
  const isOnline = session.mode === "online";

  // Smooth clock ticker for progress bar + synchronized tile reveal shutter
  useEffect(() => {
    if (!state || state.step !== "question") return;
    const needsLiveTick =
      Boolean(state.turnEndsAt) || state.answerMode === "tile_reveal";
    if (!needsLiveTick) return;

    const intervalMs = liteMode ? 220 : 90;
    const id = window.setInterval(() => {
      setNowTick(Date.now());
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [state, liteMode]);

  // Automatic round expiry trigger (host fires first, fallback peer fires 1.2s later)
  const triggerTimerExpired = useCallback(() => {
    if (!state || state.step !== "question" || !state.turnEndsAt) return;
    const expKey = `${state.question.roundKey}_${state.turnEndsAt}`;
    if (expiredSentRef.current === expKey) return;
    expiredSentRef.current = expKey;
    void session.dispatch({ type: "TIMER_EXPIRED" });
  }, [session, state]);

  useEffect(() => {
    if (!state || state.step !== "question" || !state.turnEndsAt) return;
    const graceMs = isOnline && !session.isHost ? 1200 : 120;
    const waitMs = Math.max(0, state.turnEndsAt - Date.now() + graceMs);
    const id = window.setTimeout(triggerTimerExpired, waitMs);
    return () => window.clearTimeout(id);
  }, [state, isOnline, session.isHost, triggerTimerExpired]);

  // Play crisp audio feedback once per question deal / reveal
  const soundEventKey = state ? `${state.question.roundKey}_${state.step}` : "";
  const myRevealSub = useMemo(() => {
    if (!state?.reveal) return null;
    if (isOnline && session.me) {
      return state.reveal.submissions.find((s) => s.playerId === session.me?.id) ?? null;
    }
    const humans = session.players.filter((p) => !p.isBot);
    if (humans.length === 1) {
      return state.reveal.submissions.find((s) => s.playerId === humans[0].id) ?? null;
    }
    return null;
  }, [state, isOnline, session.me, session.players]);

  useEffect(() => {
    if (!state || !soundEventKey || lastSoundStepRef.current === soundEventKey) return;
    lastSoundStepRef.current = soundEventKey;

    if (state.step === "question") {
      if (state.round > 1) soundFx.play("cardDeal");
      return;
    }
    if (state.step === "reveal") {
      if (myRevealSub) {
        if (myRevealSub.isCorrect) {
          soundFx.play(myRevealSub.newStreak >= 3 ? "streakUp" : "correctChime");
        } else {
          soundFx.play("error");
        }
      } else {
        soundFx.play("roundReveal");
      }
    }
  }, [soundEventKey, state, myRevealSub]);

  // Active player resolution (supports Online, Solo Human + Bots, and Multi-Human Pass & Play!)
  const humanPlayers = useMemo(
    () => session.players.filter((p) => !p.isBot),
    [session.players]
  );
  const isSoloLocalWithBots = !isOnline && humanPlayers.length === 1;

  const activePlayer = useMemo(() => {
    if (!state) return null;
    if (isOnline) return session.me;
    if (isSoloLocalWithBots) return humanPlayers[0] ?? null;
    const nextHumanId = state.playerOrder.find((pid) => {
      const p = session.players.find((pl) => pl.id === pid);
      return p && !p.isBot && !state.submittedPlayerIds.includes(pid);
    });
    return nextHumanId
      ? session.players.find((p) => p.id === nextHumanId) ?? null
      : null;
  }, [state, isOnline, session.me, session.players, isSoloLocalWithBots, humanPlayers]);

  const activePrivate = useMemo((): QuizPrivateState | null => {
    if (!state || !activePlayer) return null;
    const raw = isOnline
      ? (session.myPrivateState as QuizPrivateState | null)
      : (session.getLocalPrivateState(activePlayer.id) as QuizPrivateState | null);
    if (!raw || raw.roundKey !== state.question.roundKey) return null;
    return raw;
  }, [state, activePlayer, isOnline, session]);

  const needsPassShield = Boolean(
    state &&
      isQuestion &&
      !isOnline &&
      !isSoloLocalWithBots &&
      activePlayer &&
      !(localUnlock.key === roundKey && localUnlock.playerId === activePlayer.id)
  );

  const hasSubmittedCurrent = Boolean(
    state &&
      activePlayer &&
      (state.submittedPlayerIds.includes(activePlayer.id) ||
        activePrivate?.submitted ||
        (optimisticPick?.key === `${roundKey}_${activePlayer.id}`))
  );

  const selectedOptionId =
    activePrivate?.selectedOptionId ??
    (activePlayer && optimisticPick?.key === `${roundKey}_${activePlayer.id}`
      ? optimisticPick.optionId
      : null);

  const eliminatedSet = useMemo(
    () => new Set(activePrivate?.eliminatedOptionIds ?? []),
    [activePrivate]
  );

  const handlePickOption = useCallback(
    (optionId: string) => {
      if (!state || !isQuestion || !activePlayer || hasSubmittedCurrent) return;
      if (eliminatedSet.has(optionId)) return;
      soundFx.play("voteLock");
      setOptimisticPick({ key: `${roundKey}_${activePlayer.id}`, optionId });
      setConfigOpen(false);
      void session.dispatch({
        type: "SUBMIT_ANSWER",
        payload: { optionId, playerId: activePlayer.id },
      });
      if (!isOnline && !isSoloLocalWithBots) {
        setLocalUnlock({ key: "", playerId: "" });
      }
    },
    [
      state,
      isQuestion,
      activePlayer,
      hasSubmittedCurrent,
      eliminatedSet,
      roundKey,
      session,
      isOnline,
      isSoloLocalWithBots,
    ]
  );

  const handleSubmitTyped = useCallback(
    (e?: FormEvent) => {
      e?.preventDefault();
      if (!state || !isQuestion || !activePlayer || hasSubmittedCurrent) return;
      const text = (typedDraft.key === `${roundKey}_${activePlayer.id}` ? typedDraft.value : "").trim();
      if (!text) return;
      soundFx.play("voteLock");
      setConfigOpen(false);
      void session.dispatch({
        type: "SUBMIT_ANSWER",
        payload: { typedText: text, playerId: activePlayer.id },
      });
      setTypedDraft({ key: "", value: "" });
      if (!isOnline && !isSoloLocalWithBots) {
        setLocalUnlock({ key: "", playerId: "" });
      }
    },
    [
      state,
      isQuestion,
      activePlayer,
      hasSubmittedCurrent,
      typedDraft,
      roundKey,
      session,
      isOnline,
      isSoloLocalWithBots,
    ]
  );

  const handleNextRound = useCallback(() => {
    if (!state || !isReveal) return;
    if (isOnline && !session.isHost) return;
    soundFx.play("tap");
    void session.dispatch({ type: "NEXT_ROUND" });
  }, [state, isReveal, isOnline, session]);

  // Desktop keyboard shortcuts (1-4 / A-D to answer, Enter to advance on reveal)
  useEffect(() => {
    if (!state || session.phase === "gameover") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (
        state.step === "question" &&
        state.answerMode !== "type" &&
        !needsPassShield &&
        !hasSubmittedCurrent
      ) {
        const keyMap: Record<string, number> = {
          "1": 0,
          "2": 1,
          "3": 2,
          "4": 3,
          a: 0,
          b: 1,
          c: 2,
          d: 3,
        };
        const idx = keyMap[e.key.toLowerCase()];
        if (idx !== undefined && state.question.options[idx]) {
          e.preventDefault();
          handlePickOption(state.question.options[idx].id);
        }
      } else if (
        state.step === "reveal" &&
        e.key === "Enter" &&
        (!isOnline || session.isHost) &&
        !session.isBusy
      ) {
        e.preventDefault();
        handleNextRound();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    state,
    session.phase,
    session.isHost,
    session.isBusy,
    needsPassShield,
    hasSubmittedCurrent,
    isOnline,
    handlePickOption,
    handleNextRound,
  ]);

  const playerMap = useMemo(
    () => new Map(session.players.map((p) => [p.id, p])),
    [session.players]
  );

  const rankedPlayers = useMemo(() => {
    if (!state) return session.players;
    return [...session.players].sort((a, b) => {
      const sd = (state.scores[b.id] ?? 0) - (state.scores[a.id] ?? 0);
      if (sd !== 0) return sd;
      const cd = (state.correctCounts[b.id] ?? 0) - (state.correctCounts[a.id] ?? 0);
      if (cd !== 0) return cd;
      return a.seatOrder - b.seatOrder;
    });
  }, [session.players, state]);

  if (!state) return null;

  // ====================== GAME OVER ======================
  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame(state.gameId)}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  // Compute GPU timer ratio (0..1)
  const totalWindowMs = state.timerSeconds > 0 ? state.timerSeconds * 1000 : 1;
  const remainingMs = state.turnEndsAt ? Math.max(0, state.turnEndsAt - nowTick) : 0;
  const timerRatio = state.turnEndsAt
    ? Math.max(0, Math.min(1, remainingMs / totalWindowMs))
    : 1;
  const isTimerUrgent = Boolean(state.turnEndsAt && remainingMs <= 6000);

  // Compute opened shutter tiles for `tile_reveal` mode (0..4)
  const openedTileSet = new Set<number>();
  if (state.answerMode === "tile_reveal") {
    if (isReveal) {
      [0, 1, 2, 3].forEach((t) => openedTileSet.add(t));
    } else {
      const elapsed = Math.max(0, nowTick - state.roundStartedAt);
      const fullMs =
        state.timerSeconds > 0 ? Math.max(4000, state.timerSeconds * 1000 * 0.72) : 12000;
      const count = Math.min(4, Math.floor(elapsed / (fullMs / 4)));
      for (let i = 0; i < count; i++) {
        openedTileSet.add(state.question.tileRevealOrder[i] ?? i);
      }
    }
  }
  const closedTilesCount = state.answerMode === "tile_reveal" ? 4 - openedTileSet.size : 0;

  const canHostConfigure =
    state.canConfigure && isQuestion && (!isOnline || session.isHost);
  const diffMeta = DIFFICULTY_META[state.question.difficulty] ?? DIFFICULTY_META[1];
  const promptText = isId ? state.question.promptId : state.question.promptEn;
  const badgeText = isId ? state.question.badgeId : state.question.badgeEn;
  const activeLifelines = activePlayer
    ? state.lifelinesLeft[activePlayer.id] ?? { fifty: 0, hint: 0 }
    : { fifty: 0, hint: 0 };
  const activeHintText = isId ? activePrivate?.hintTextId : activePrivate?.hintTextEn;

  const currentTypedValue =
    activePlayer && typedDraft.key === `${roundKey}_${activePlayer.id}`
      ? typedDraft.value
      : "";

  const willFinishAfterReveal =
    isReveal &&
    (state.round >= state.maxRounds ||
      (state.winCondition === "target_score" &&
        Math.max(0, ...Object.values(state.scores)) >= state.targetScore));

  const wrongShakeKey =
    isReveal && myRevealSub && !myRevealSub.isCorrect ? state.round * 10 + 1 : 0;

  const totalAnsweredCount = state.submittedPlayerIds.length;
  const totalPlayersCount = state.playerOrder.length;
  const activeDeckMeta = decks.find((d) => d.id === state.deckId);

  const visualContainerClass =
    visualLayout === "flag"
      ? isReveal
        ? "w-full max-w-[200px] sm:max-w-[250px] aspect-[3/2]"
        : "w-full max-w-[228px] sm:max-w-[350px] aspect-[3/2]"
      : visualLayout === "landmark"
        ? isReveal
          ? "w-full max-w-[215px] sm:max-w-[270px] aspect-[16/10]"
          : "w-full max-w-[255px] sm:max-w-[400px] aspect-[16/10]"
        : visualLayout === "text-card"
          ? "w-full"
          : isReveal
            ? "w-[116px] h-[116px] sm:w-[138px] sm:h-[138px]"
            : "w-[152px] h-[152px] sm:w-[200px] sm:h-[200px]";

  // Group reveal picks by optionId for distribution bars & avatar stacks
  const picksByOption = new Map<string, string[]>();
  if (state.reveal) {
    for (const sub of state.reveal.submissions) {
      if (sub.optionId) {
        const list = picksByOption.get(sub.optionId) ?? [];
        list.push(sub.playerId);
        picksByOption.set(sub.optionId, list);
      }
    }
  }

  // ====================== PASS & PLAY PRIVACY SHIELD ======================
  if (needsPassShield && activePlayer) {
    const humanDoneCount = humanPlayers.filter((h) =>
      state.submittedPlayerIds.includes(h.id)
    ).length;

    return (
      <div className="h-full overflow-y-auto">
        <div className="min-h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-table-elevated border border-white/10 text-xs font-medium text-ink-secondary">
            <ShieldCheck className="w-3.5 h-3.5 text-brass" />
            <span>
              {isId
                ? `Ronde ${state.round} • Pemain ${humanDoneCount + 1} / ${humanPlayers.length}`
                : `Round ${state.round} • Player ${humanDoneCount + 1} of ${humanPlayers.length}`}
            </span>
          </div>

          <motion.div
            key={`shield_${roundKey}_${activePlayer.id}`}
            initial={liteMode ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={liteMode ? { duration: 0.08 } : tactileSpring}
            className="surface-card rounded-3xl p-6 sm:p-8 w-full flex flex-col items-center gap-4"
          >
            <AvatarBadge
              avatar={activePlayer.avatar}
              color={activePlayer.color}
              size="lg"
            />
            <div className="space-y-1">
              <p className="text-[11px] font-mono uppercase tracking-widest text-ink-muted">
                {isId ? "Layar Privasi Estafet" : "Pass & Play Shield"}
              </p>
              <h2 className="font-display text-2xl font-bold text-ink-primary">
                {isId ? "Berikan ke" : "Pass to"}{" "}
                <span style={{ color: activePlayer.color }}>
                  {activePlayer.nickname}
                </span>
              </h2>
              <p className="text-xs text-ink-secondary pt-1">
                {isId
                  ? "Pastikan pemain lain tidak mengintip layar sebelum menebak."
                  : "Make sure no one else is peeking before viewing the options."}
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono text-ink-secondary bg-table-base/70 border border-white/8 rounded-xl px-3.5 py-2">
              <span className="text-brass font-bold">
                {state.scores[activePlayer.id] ?? 0} {isId ? "poin" : "pts"}
              </span>
              {(state.streaks[activePlayer.id] ?? 0) >= 2 && (
                <>
                  <span className="text-white/15">•</span>
                  <span className="inline-flex items-center gap-1 text-brass-bright font-bold">
                    <Flame className="w-3.5 h-3.5" />
                    {state.streaks[activePlayer.id]}×
                  </span>
                </>
              )}
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full mt-1"
              onClick={() => {
                soundFx.play("tap");
                setLocalUnlock({ key: roundKey, playerId: activePlayer.id });
              }}
            >
              <Eye className="w-4 h-4" />
              {isId
                ? `Saya ${activePlayer.nickname} — Mulai Tebak`
                : `I'm ${activePlayer.nickname} — Ready`}
            </Button>
          </motion.div>

          {canHostConfigure && (
            <button
              type="button"
              onClick={() => {
                soundFx.play("tap");
                setLocalUnlock({ key: roundKey, playerId: activePlayer.id });
                setConfigOpen(true);
              }}
              className="inline-flex items-center gap-1.5 text-xs text-ink-secondary hover:text-brass transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {isId ? "Ubah Deck / Mode Kuis" : "Change Quiz Deck / Mode"}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Fluid GPU-composited top timer progress strip */}
      {isQuestion && state.turnEndsAt && (
        <div className="shrink-0 h-1 w-full bg-white/8 overflow-hidden">
          <div
            className={cn(
              "h-full w-full origin-left will-change-transform transition-colors duration-300",
              isTimerUrgent ? "bg-crimson" : "bg-brass"
            )}
            style={{
              transform: `scaleX(${timerRatio})`,
              backgroundColor: isTimerUrgent ? undefined : accentHex,
            }}
          />
        </div>
      )}

      {/* Main scrollable game stage */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        <div className="hud-safe-x py-3 sm:py-4 max-w-3xl mx-auto w-full space-y-3 sm:space-y-4">
          {/* Live Standings & Lock-In Strip */}
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {rankedPlayers.map((player, rankIdx) => {
                const locked = state.submittedPlayerIds.includes(player.id);
                const score = state.scores[player.id] ?? 0;
                const streak = state.streaks[player.id] ?? 0;
                const isMe = activePlayer?.id === player.id;
                const revSub = state.reveal?.submissions.find(
                  (s) => s.playerId === player.id
                );

                return (
                  <motion.div
                    key={player.id}
                    layout="position"
                    transition={layoutPositionTransition(liteMode)}
                    className={cn(
                      "shrink-0 flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-xl border text-xs transition-colors",
                      isReveal && revSub?.isCorrect
                        ? "bg-emerald/14 border-emerald/40"
                        : isReveal && revSub && !revSub.isCorrect
                          ? "bg-crimson/10 border-crimson/25"
                          : isMe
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
                      {rankIdx === 0 && score > 0 && (
                        <span className="absolute -top-1 -left-1 w-3.5 h-3.5 rounded-full bg-brass text-[#0D0F14] flex items-center justify-center ring-1 ring-[#0D0F14]">
                          <Trophy className="w-2 h-2" />
                        </span>
                      )}
                    </div>
                    <span className="max-w-[68px] truncate font-medium text-ink-primary">
                      {player.nickname}
                    </span>
                    <span className="font-mono font-bold text-brass">{score}</span>
                    {isReveal && revSub && revSub.pointsEarned > 0 && (
                      <motion.span
                        initial={liteMode ? { opacity: 0 } : { opacity: 0, y: 5, scale: 0.8 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        className="font-mono text-[10px] font-bold text-emerald"
                      >
                        +{revSub.pointsEarned}
                      </motion.span>
                    )}
                    {streak >= 2 && (
                      <span
                        className="inline-flex items-center gap-0.5 text-[10px] font-mono font-bold text-brass-bright"
                        title={`${streak}× streak`}
                      >
                        <Flame className="w-3 h-3" />
                        {streak}
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </div>

            {/* Desktop inline timer pill (mobile already shows timer in TopBar HUD!) */}
            {isQuestion && state.turnEndsAt && (
              <div className="hidden sm:block shrink-0">
                <CountdownPill endsAt={state.turnEndsAt} />
              </div>
            )}

            {/* Host Round-1 Quick Deck / Mode Switcher button */}
            {canHostConfigure && (
              <button
                type="button"
                onClick={() => {
                  soundFx.play("tap");
                  setConfigOpen((v) => !v);
                }}
                aria-expanded={configOpen}
                className={cn(
                  "shrink-0 min-h-[36px] px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  configOpen
                    ? "bg-brass text-[#0D0F14] border-brass"
                    : "bg-table-elevated border-white/12 text-ink-secondary hover:text-ink-primary"
                )}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {isId ? "Mode & Deck" : "Mode & Deck"}
                </span>
              </button>
            )}
          </div>

          {/* Expandable Host Quick-Config Panel (Round 1 only, zero friction!) */}
          <AnimatePresence initial={false}>
            {configOpen && canHostConfigure && (
              <motion.div
                key="quiz-config-drawer"
                initial={liteMode ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={liteMode ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }}
                transition={liteMode ? { duration: 0.08 } : { duration: 0.2, ease: fluidEase }}
                className="surface-card rounded-2xl p-3.5 sm:p-4 space-y-3 border-brass/30"
              >
                {/* Deck / Region Filter */}
                {decks.length > 1 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                      {isId ? "Pilih Deck / Kategori" : "Choose Deck / Filter"}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {decks.map((d) => {
                        const active = state.deckId === d.id;
                        return (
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
                              "min-h-[34px] px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer",
                              active
                                ? "bg-brass text-[#0D0F14] border-brass"
                                : "bg-table-base text-ink-secondary border-white/10 hover:text-ink-primary"
                            )}
                          >
                            {isId ? d.labelId : d.labelEn}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Answer Mode */}
                  {(state.supportsTileReveal || state.supportsTypeMode) && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                        {isId ? "Mode Tebakan" : "Answer Mode"}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            {
                              id: "choice" as QuizAnswerMode,
                              en: "4-Choice",
                              idLabel: "4 Pilihan",
                              icon: LayoutGrid,
                              enabled: true,
                            },
                            {
                              id: "tile_reveal" as QuizAnswerMode,
                              en: "Tile Reveal",
                              idLabel: "Buka Ubin",
                              icon: Sparkles,
                              enabled: state.supportsTileReveal,
                            },
                            {
                              id: "type" as QuizAnswerMode,
                              en: "Type It (+3)",
                              idLabel: "Ketik (+3)",
                              icon: Keyboard,
                              enabled: state.supportsTypeMode,
                            },
                          ] as const
                        )
                          .filter((m) => m.enabled)
                          .map((m) => {
                            const Icon = m.icon;
                            const active = state.answerMode === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  soundFx.play("tap");
                                  void session.dispatch({
                                    type: "CONFIGURE_QUIZ",
                                    payload: { answerMode: m.id },
                                  });
                                }}
                                className={cn(
                                  "min-h-[34px] px-2.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer",
                                  active
                                    ? "bg-brass text-[#0D0F14] border-brass"
                                    : "bg-table-base text-ink-secondary border-white/10 hover:text-ink-primary"
                                )}
                              >
                                <Icon className="w-3.5 h-3.5" />
                                {isId ? m.idLabel : m.en}
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* Per-Question Pace */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                      {isId ? "Waktu per Soal" : "Question Timer"}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_TIMERS.map((qt) => {
                        const active = state.timerSeconds === qt.seconds;
                        return (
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
                              "min-h-[34px] px-2.5 rounded-lg text-xs font-mono font-bold border transition-colors cursor-pointer",
                              active
                                ? "bg-brass text-[#0D0F14] border-brass"
                                : "bg-table-base text-ink-secondary border-white/10 hover:text-ink-primary"
                            )}
                          >
                            {isId ? qt.labelId : qt.labelEn}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ================= CENTER HERO QUESTION CARD ================= */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={roundKey}
              initial={liteMode ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={liteMode ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.98 }}
              transition={liteMode ? { duration: 0.08 } : { duration: 0.28, ease: fluidEase }}
              className="surface-card rounded-3xl p-4 sm:p-6 relative overflow-hidden"
            >
              {/* Soft tabletop accent spotlight */}
              {!liteMode && (
                <div
                  className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[420px] h-[220px] rounded-full opacity-18 blur-3xl"
                  style={{ backgroundColor: accentHex }}
                  aria-hidden="true"
                />
              )}

              {/* Meta header pills */}
              <div className="relative flex flex-wrap items-center justify-between gap-2 mb-3 sm:mb-4">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="px-2.5 py-0.5 rounded-lg bg-white/8 border border-white/10 font-mono text-[11px] font-bold text-ink-primary">
                    {state.winCondition === "target_score"
                      ? `R${state.round} • ${isId ? "Target" : "Goal"} ${state.targetScore}`
                      : `${state.round} / ${state.maxRounds}`}
                  </span>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-lg border text-[11px] font-semibold",
                      diffMeta.cls
                    )}
                  >
                    {isId ? diffMeta.id : diffMeta.en}
                  </span>
                  {badgeText && (
                    <span className="px-2 py-0.5 rounded-lg bg-white/6 border border-white/10 text-[11px] font-medium text-ink-secondary truncate max-w-[140px]">
                      {badgeText}
                    </span>
                  )}
                  {!badgeText && activeDeckMeta && activeDeckMeta.id !== "all" && (
                    <span className="px-2 py-0.5 rounded-lg bg-white/6 border border-white/10 text-[11px] font-medium text-ink-secondary truncate max-w-[120px]">
                      {isId ? activeDeckMeta.labelId : activeDeckMeta.labelEn}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-[11px] font-mono text-ink-secondary">
                  {state.answerMode === "tile_reveal" &&
                    isQuestion &&
                    closedTilesCount >= 2 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-brass/18 border border-brass/35 text-brass font-bold">
                        <Zap className="w-3 h-3" />
                        +1
                      </span>
                    )}
                  {!isOnline && !isSoloLocalWithBots && activePlayer && isQuestion ? (
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-table-base border border-white/10 font-sans font-semibold"
                      style={{ color: activePlayer.color }}
                    >
                      {activePlayer.nickname}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-table-base/80 border border-white/8">
                      <Check className="w-3 h-3 text-emerald" />
                      {totalAnsweredCount}/{totalPlayersCount}
                    </span>
                  )}
                </div>
              </div>

              {/* Visual Artwork Stage */}
              <div className="relative flex flex-col items-center gap-3 sm:gap-4">
                {visualLayout !== "text-card" && (
                  <p className="text-xs sm:text-sm font-medium text-ink-secondary text-center">
                    {promptText}
                  </p>
                )}

                <div
                  className={cn(
                    "relative mx-auto flex items-center justify-center",
                    visualContainerClass
                  )}
                >
                  <motion.div
                    key={`art_${roundKey}`}
                    initial={liteMode ? { opacity: 1 } : { scale: 0.94, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={liteMode ? { duration: 0.08 } : tactileSpring}
                    className="w-full h-full flex items-center justify-center relative"
                  >
                    {renderVisual({
                      question: state.question,
                      revealed: isReveal,
                      locale,
                    })}

                    {/* Progressive 2x2 Shutter Tiles for `tile_reveal` mode */}
                    {state.answerMode === "tile_reveal" && visualLayout !== "text-card" && (
                      <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 gap-1 p-0.5 pointer-events-none rounded-2xl overflow-hidden">
                        {[0, 1, 2, 3].map((tileIdx) => {
                          const isOpen = openedTileSet.has(tileIdx);
                          return (
                            <motion.div
                              key={tileIdx}
                              initial={false}
                              animate={
                                isOpen
                                  ? { opacity: 0, scale: liteMode ? 1 : 0.72 }
                                  : { opacity: 1, scale: 1 }
                              }
                              transition={
                                liteMode
                                  ? { duration: 0.1 }
                                  : { duration: 0.36, ease: fluidEase }
                              }
                              className="rounded-xl bg-[#131722]/96 border border-white/14 flex items-center justify-center shadow-inner will-change-transform"
                            >
                              <HelpCircle className="w-6 h-6 text-brass/45" />
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                </div>

                {/* Private Hint Banner (RLS-isolated per player!) */}
                <AnimatePresence>
                  {isQuestion && activeHintText && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="w-full max-w-md rounded-xl bg-brass/12 border border-brass/35 px-3.5 py-2 flex items-center gap-2 text-xs text-brass-bright"
                    >
                      <Lightbulb className="w-4 h-4 shrink-0 text-brass" />
                      <span>
                        <strong className="font-semibold">
                          {isId ? "Petunjuk:" : "Hint:"}
                        </strong>{" "}
                        {activeHintText}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Dramatic Reveal Banner inside the hero card */}
                <AnimatePresence>
                  {isReveal && state.reveal && (
                    <motion.div
                      key={`rev_${roundKey}`}
                      initial={liteMode ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={liteMode ? { duration: 0.08 } : tactileSpring}
                      className="w-full rounded-2xl bg-[#0F131C] border border-emerald/35 px-4 py-3 text-center space-y-1.5"
                    >
                      <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-emerald font-bold">
                        {isId ? "Jawaban Benar" : "Correct Answer"}
                      </p>
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-ink-primary leading-tight">
                        {isId ? state.reveal.answerId : state.reveal.answerEn}
                      </h2>
                      <p className="text-xs text-brass font-medium">
                        {isId ? state.reveal.subtitleId : state.reveal.subtitleEn}
                      </p>
                      <p className="text-xs text-ink-secondary leading-relaxed max-w-xl mx-auto pt-0.5">
                        {isId ? state.reveal.factId : state.reveal.factEn}
                      </p>

                      {/* Personal result pill for online & solo+bots */}
                      {myRevealSub && (
                        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1.5">
                          {myRevealSub.isCorrect ? (
                            <>
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald/18 border border-emerald/40 text-emerald text-xs font-mono font-bold">
                                <CheckCircle2 className="w-3.5 h-3.5" />+
                                {myRevealSub.pointsEarned} {isId ? "poin" : "pts"}
                              </span>
                              {!myRevealSub.isExactMatch && (
                                <span className="px-2 py-0.5 rounded-lg bg-white/8 text-ink-secondary text-[11px]">
                                  {isId ? "Typo dimaklumi" : "Close match"}
                                </span>
                              )}
                              {myRevealSub.speedPts > 0 && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-brass/18 text-brass text-[11px] font-mono font-bold">
                                  <Zap className="w-3 h-3" />+{myRevealSub.speedPts}{" "}
                                  {isId ? "Cepat" : "Fast"}
                                </span>
                              )}
                              {myRevealSub.eaglePts > 0 && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cobalt/18 text-cobalt text-[11px] font-mono font-bold">
                                  <Eye className="w-3 h-3" />+{myRevealSub.eaglePts}{" "}
                                  {isId ? "Kilat" : "Eagle"}
                                </span>
                              )}
                              {myRevealSub.streakPts > 0 && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-brass-bright/18 text-brass-bright text-[11px] font-mono font-bold">
                                  <Flame className="w-3 h-3" />+{myRevealSub.streakPts} (
                                  {myRevealSub.newStreak}×)
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-crimson/18 border border-crimson/35 text-crimson text-xs font-semibold">
                              <XCircle className="w-3.5 h-3.5" />
                              {myRevealSub.timedOut
                                ? isId
                                  ? "Waktu habis!"
                                  : "Time's up!"
                                : isId
                                  ? "Belum tepat — 0 poin"
                                  : "Not quite — 0 pts"}
                            </span>
                          )}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* ================= LIFELINES BAR (Question Phase) ================= */}
          {isQuestion && activePlayer && !hasSubmittedCurrent && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {state.answerMode !== "type" && (
                  <button
                    type="button"
                    disabled={
                      activeLifelines.fifty <= 0 ||
                      eliminatedSet.size > 0 ||
                      session.isBusy
                    }
                    onClick={() => {
                      soundFx.play("cardFlip");
                      void session.dispatch({
                        type: "USE_FIFTY_FIFTY",
                        payload: { playerId: activePlayer.id },
                      });
                    }}
                    className="min-h-[38px] px-3 rounded-xl bg-table-elevated border border-white/10 hover:border-brass/40 text-xs font-semibold text-ink-primary inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    <Split className="w-3.5 h-3.5 text-brass" />
                    <span>50 / 50</span>
                    <span className="px-1.5 py-0.2 rounded bg-white/8 font-mono text-[10px] text-brass">
                      {activeLifelines.fifty}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={
                    activeLifelines.hint <= 0 ||
                    Boolean(activeHintText) ||
                    session.isBusy
                  }
                  onClick={() => {
                    soundFx.play("tap");
                    void session.dispatch({
                      type: "USE_HINT",
                      payload: { playerId: activePlayer.id },
                    });
                  }}
                  className="min-h-[38px] px-3 rounded-xl bg-table-elevated border border-white/10 hover:border-brass/40 text-xs font-semibold text-ink-primary inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-brass" />
                  <span>{isId ? "Petunjuk" : "Hint"}</span>
                  <span className="px-1.5 py-0.2 rounded bg-white/8 font-mono text-[10px] text-brass">
                    {activeLifelines.hint}
                  </span>
                </button>
              </div>

              {state.answerMode !== "type" && (
                <span className="hidden sm:inline text-[11px] font-mono text-ink-muted">
                  {isId ? "Tombol 1–4 / A–D" : "Keys 1–4 / A–D"}
                </span>
              )}
            </div>
          )}

          {/* ================= ANSWER INPUT AREA ================= */}
          <ShakeBox triggerKey={wrongShakeKey}>
            {state.answerMode === "type" ? (
              isQuestion ? (
                hasSubmittedCurrent ? (
                  <div className="surface-inset rounded-2xl p-4 text-center space-y-1.5">
                    <div className="inline-flex items-center gap-2 text-emerald text-sm font-semibold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {isId ? "Jawaban terkunci!" : "Answer locked in!"}
                      </span>
                    </div>
                    {activePrivate?.typedText && (
                      <p className="font-display text-lg font-bold text-ink-primary">
                        &ldquo;{activePrivate.typedText}&rdquo;
                      </p>
                    )}
                    <p className="text-xs text-ink-secondary">
                      {isId
                        ? `Menunggu pemain lain (${totalAnsweredCount}/${totalPlayersCount})...`
                        : `Waiting for other players (${totalAnsweredCount}/${totalPlayersCount})...`}
                    </p>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmitTyped}
                    className="flex flex-col sm:flex-row gap-2.5"
                  >
                    <input
                      type="text"
                      autoFocus
                      autoComplete="off"
                      spellCheck={false}
                      maxLength={64}
                      value={currentTypedValue}
                      onChange={(e) => {
                        if (!activePlayer) return;
                        setTypedDraft({
                          key: `${roundKey}_${activePlayer.id}`,
                          value: e.target.value,
                        });
                      }}
                      placeholder={isId ? inputPlaceholderId : inputPlaceholderEn}
                      className="flex-1 min-h-[52px] px-4 rounded-2xl bg-table-surface border border-white/15 text-base font-semibold text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brass transition-colors"
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      disabled={!currentTypedValue.trim() || session.isBusy}
                      className="min-h-[52px] sm:px-6 shrink-0"
                    >
                      <Send className="w-4 h-4" />
                      {isId ? "Kunci" : "Lock In"}
                    </Button>
                  </form>
                )
              ) : null
            ) : (
              /* 2x2 Tactile Multiple Choice Grid (morphs smoothly in place on Reveal!) */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                {state.question.options.map((opt, idx) => {
                  const isEliminated = isQuestion && eliminatedSet.has(opt.id);
                  const isSelected = selectedOptionId === opt.id;
                  const isCorrectOpt =
                    isReveal && state.reveal?.correctOptionId === opt.id;
                  const isMyWrongOpt =
                    isReveal &&
                    myRevealSub?.optionId === opt.id &&
                    !myRevealSub.isCorrect;

                  const pickers = picksByOption.get(opt.id) ?? [];
                  const pickRatio =
                    isReveal && totalPlayersCount > 0
                      ? pickers.length / totalPlayersCount
                      : 0;

                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      disabled={
                        !isQuestion ||
                        !activePlayer ||
                        hasSubmittedCurrent ||
                        isEliminated
                      }
                      whileTap={
                        !liteMode &&
                        isQuestion &&
                        !hasSubmittedCurrent &&
                        !isEliminated
                          ? { scale: 0.975 }
                          : undefined
                      }
                      animate={
                        isCorrectOpt && !liteMode
                          ? { scale: [1, 1.02, 1] }
                          : { scale: 1 }
                      }
                      transition={
                        liteMode ? { duration: 0.08 } : tactileSpring
                      }
                      onClick={() => handlePickOption(opt.id)}
                      className={cn(
                        "relative overflow-hidden min-h-[48px] sm:min-h-[62px] px-3 sm:px-3.5 py-2 sm:py-3 rounded-2xl border text-left flex items-center gap-2.5 sm:gap-3 transition-colors will-change-transform",
                        isQuestion &&
                          !hasSubmittedCurrent &&
                          !isEliminated &&
                          "bg-table-surface border-white/12 hover:border-brass/50 hover:bg-table-elevated cursor-pointer",
                        isQuestion &&
                          isSelected &&
                          "bg-brass/16 border-brass ring-1 ring-brass/60",
                        isQuestion &&
                          hasSubmittedCurrent &&
                          !isSelected &&
                          "bg-table-surface/55 border-white/6 opacity-55",
                        isEliminated &&
                          "bg-table-base/40 border-white/5 opacity-25 line-through cursor-not-allowed",
                        isCorrectOpt &&
                          "bg-emerald/16 border-emerald ring-1 ring-emerald/60",
                        isMyWrongOpt &&
                          "bg-crimson/16 border-crimson ring-1 ring-crimson/50",
                        isReveal &&
                          !isCorrectOpt &&
                          !isMyWrongOpt &&
                          "bg-table-surface/50 border-white/8 opacity-65"
                      )}
                    >
                      {/* GPU scaleX distribution fill bar shown on Reveal */}
                      {isReveal && pickRatio > 0 && (
                        <motion.span
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: pickRatio }}
                          transition={
                            liteMode
                              ? { duration: 0.1 }
                              : { duration: 0.45, ease: fluidEase }
                          }
                          className={cn(
                            "pointer-events-none absolute inset-0 origin-left",
                            isCorrectOpt ? "bg-emerald/16" : "bg-white/6"
                          )}
                          aria-hidden="true"
                        />
                      )}

                      {/* Letter Badge */}
                      <span
                        className={cn(
                          "relative shrink-0 w-8 h-8 rounded-xl border font-mono text-xs font-bold inline-flex items-center justify-center",
                          isCorrectOpt
                            ? "bg-emerald text-[#0D0F14] border-emerald"
                            : isMyWrongOpt
                              ? "bg-crimson text-white border-crimson"
                              : isSelected && isQuestion
                                ? "bg-brass text-[#0D0F14] border-brass"
                                : OPTION_BADGE_COLORS[idx % 4]
                        )}
                      >
                        {isCorrectOpt ? (
                          <Check className="w-4 h-4 stroke-[3]" />
                        ) : isMyWrongOpt ? (
                          <XCircle className="w-4 h-4" />
                        ) : (
                          OPTION_LETTERS[idx] ?? idx + 1
                        )}
                      </span>

                      {/* Option Label */}
                      <span className="relative flex-1 min-w-0 font-display text-sm sm:text-base font-semibold text-ink-primary leading-snug break-words">
                        {isId ? opt.labelId : opt.labelEn}
                      </span>

                      {/* Selected waiting dot OR Reveal picker avatars */}
                      {isQuestion && isSelected && (
                        <span className="relative shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-brass/25 text-brass font-mono text-[10px] font-bold">
                          <Check className="w-3 h-3" />
                          {isId ? "Terkunci" : "Locked"}
                        </span>
                      )}

                      {isReveal && pickers.length > 0 && (
                        <div className="relative shrink-0 flex items-center -space-x-1.5">
                          {pickers.slice(0, 4).map((pid) => {
                            const pl = playerMap.get(pid);
                            if (!pl) return null;
                            return (
                              <div
                                key={pid}
                                className="rounded-full ring-2 ring-[#151821]"
                                title={pl.nickname}
                              >
                                <AvatarBadge
                                  avatar={pl.avatar}
                                  color={pl.color}
                                  size="xs"
                                />
                              </div>
                            );
                          })}
                          {pickers.length > 4 && (
                            <span className="w-6 h-6 rounded-full bg-table-elevated border border-white/15 text-[10px] font-mono font-bold text-ink-secondary inline-flex items-center justify-center">
                              +{pickers.length - 4}
                            </span>
                          )}
                        </div>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            )}
          </ShakeBox>

          {/* Waiting hint + Host Force Reveal control */}
          {isQuestion && (hasSubmittedCurrent || (isOnline && session.isHost)) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <p className="text-xs text-ink-secondary inline-flex items-center gap-1.5">
                {hasSubmittedCurrent ? (
                  <>
                    <Clock className="w-3.5 h-3.5 text-brass" />
                    {isId
                      ? `Menunggu pemain lain (${totalAnsweredCount}/${totalPlayersCount})...`
                      : `Waiting for everyone to lock in (${totalAnsweredCount}/${totalPlayersCount})...`}
                  </>
                ) : (
                  <span>
                    {isId
                      ? `${totalAnsweredCount} dari ${totalPlayersCount} sudah menjawab`
                      : `${totalAnsweredCount} of ${totalPlayersCount} locked in`}
                  </span>
                )}
              </p>

              {(!isOnline || session.isHost) && totalAnsweredCount > 0 && (
                <button
                  type="button"
                  disabled={session.isBusy}
                  onClick={() => {
                    soundFx.play("tap");
                    void session.dispatch({ type: "FORCE_REVEAL" });
                  }}
                  className="min-h-[34px] px-3 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors cursor-pointer"
                >
                  {isId ? "Buka Jawaban Sekarang" : "Reveal Now"}
                </button>
              )}
            </div>
          )}

          {/* ================= REVEAL ROUND BREAKDOWN TABLE ================= */}
          {isReveal && state.reveal && (
            <motion.div
              initial={liteMode ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={liteMode ? { duration: 0.08 } : { duration: 0.25, ease: fluidEase }}
              className="surface-inset rounded-2xl p-3 space-y-2"
            >
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-ink-muted px-1">
                <span>{isId ? "Hasil Ronde Ini" : "Round Results"}</span>
                <span>
                  {state.reveal.submissions.filter((s) => s.isCorrect).length}/
                  {state.reveal.submissions.length}{" "}
                  {isId ? "benar" : "correct"}
                </span>
              </div>
              <div className="space-y-1.5">
                {state.reveal.submissions.map((sub) => {
                  const player = playerMap.get(sub.playerId);
                  if (!player) return null;
                  const chosenOpt = sub.optionId
                    ? state.question.options.find((o) => o.id === sub.optionId)
                    : null;
                  const answerLabel = sub.timedOut
                    ? isId
                      ? "Waktu habis"
                      : "Timed out"
                    : state.answerMode === "type"
                      ? sub.typedText ?? "—"
                      : chosenOpt
                        ? isId
                          ? chosenOpt.labelId
                          : chosenOpt.labelEn
                        : "—";

                  return (
                    <div
                      key={sub.playerId}
                      className={cn(
                        "flex items-center gap-2.5 px-2.5 py-2 rounded-xl border text-xs",
                        sub.isCorrect
                          ? "bg-emerald/10 border-emerald/25"
                          : "bg-table-surface/60 border-white/6"
                      )}
                    >
                      <AvatarBadge
                        avatar={player.avatar}
                        color={player.color}
                        size="xs"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-semibold text-ink-primary truncate">
                            {player.nickname}
                          </span>
                          {state.reveal?.fastestPlayerId === sub.playerId && (
                            <span className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-brass/20 text-brass text-[10px] font-mono font-bold">
                              <Zap className="w-2.5 h-2.5" />
                              {isId ? "Tercepat" : "Fastest"}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-ink-secondary truncate">
                          {answerLabel}
                          {sub.responseMs !== null && (
                            <span className="ml-1.5 font-mono text-ink-muted">
                              • {formatResponseSec(sub.responseMs)}
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        {sub.newStreak >= 2 && (
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-mono font-bold text-brass-bright">
                            <Flame className="w-3 h-3" />
                            {sub.newStreak}×
                          </span>
                        )}
                        <span
                          className={cn(
                            "font-mono font-bold px-2 py-0.5 rounded-lg",
                            sub.pointsEarned > 0
                              ? "bg-emerald/20 text-emerald"
                              : "bg-white/6 text-ink-muted"
                          )}
                        >
                          +{sub.pointsEarned}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* ================= BOTTOM STICKY ACTION DOCK (Reveal Phase) ================= */}
      {isReveal && (
        <div className="shrink-0 border-t border-white/10 bg-[#0D0F14]/95 py-3">
          <div className="hud-safe-x max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <ReactionBar onSend={session.broadcastReaction} />

            {!isOnline || session.isHost ? (
              <Button
                variant="primary"
                size="lg"
                disabled={session.isBusy}
                onClick={handleNextRound}
                className="w-full sm:w-auto sm:min-w-[210px]"
              >
                {willFinishAfterReveal ? (
                  <>
                    <Trophy className="w-4 h-4" />
                    {isId ? "Lihat Podium Akhir" : "See Final Podium"}
                  </>
                ) : (
                  <>
                    <span>{isId ? "Soal Berikutnya" : "Next Question"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            ) : (
              <p className="text-xs text-ink-secondary font-medium py-2">
                {isId
                  ? "Menunggu Host lanjut ke soal berikutnya..."
                  : "Waiting for host to advance..."}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
