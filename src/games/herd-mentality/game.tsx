"use client";

import { useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { Check, Clock, Merge, Send, ShieldCheck, Sparkles, Users } from "lucide-react";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { useTurnTimer } from "@/lib/engines/timer";
import { cn, formatClock } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import type { HerdPublicState } from "./engine";

export default function HerdMentalityGame({ session }: GameComponentProps) {
  const { liteMode, locale } = useSettings();
  const state = session.publicState as HerdPublicState | null;
  const isId = locale === "id";

  const [answerInput, setAnswerInput] = useState("");
  const [localUnlockedId, setLocalUnlockedId] = useState<string | null>(null);
  const [mergeFirstId, setMergeFirstId] = useState<string | null>(null);

  const { remainingSeconds, isUrgent } = useTurnTimer({
    endsAt: state?.turnEndsAt,
  });

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const promptText = isId ? state.prompt.id : state.prompt.en;

  // ====================== GAME OVER ======================
  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("herd-mentality")}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  // ====================== PHASE 1: SECRET ANSWERS ======================
  if (session.phase === "answer") {
    if (session.mode === "local") {
      const nextId = state.playerOrder.find(
        (id) => !state.submittedPlayerIds.includes(id)
      );
      const nextPlayer = nextId ? playerMap.get(nextId) : null;

      if (nextPlayer && localUnlockedId !== nextPlayer.id) {
        return (
          <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-table-elevated border border-white/10 text-xs text-ink-secondary">
              <ShieldCheck className="w-3.5 h-3.5 text-brass" />
              <span>
                {isId
                  ? `Jawaban ${state.submittedPlayerIds.length + 1} / ${state.playerOrder.length}`
                  : `Answer ${state.submittedPlayerIds.length + 1} of ${state.playerOrder.length}`}
              </span>
            </div>
            <div className="surface-inset rounded-2xl px-4 py-3 w-full">
              <p className="text-[11px] font-mono uppercase text-brass">
                {isId ? `Pertanyaan Ronde ${state.round}` : `Round ${state.round} Prompt`}
              </p>
              <p className="font-display text-xl font-bold text-ink-primary mt-1">
                {promptText}
              </p>
            </div>
            <AvatarBadge avatar={nextPlayer.avatar} color={nextPlayer.color} size="lg" />
            <h2 className="font-display text-2xl font-bold">
              {isId ? "Berikan perangkat ke" : "Pass to"}{" "}
              <span style={{ color: nextPlayer.color }}>{nextPlayer.nickname}</span>
            </h2>
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => {
                soundFx.play("tap");
                setLocalUnlockedId(nextPlayer.id);
                setAnswerInput("");
              }}
            >
              {isId
                ? `Saya ${nextPlayer.nickname} — Tulis Jawaban`
                : `I'm ${nextPlayer.nickname} — Type My Answer`}
            </Button>
          </div>
        );
      }

      if (nextPlayer) {
        return (
          <div className="h-full flex items-center justify-center px-4 py-6">
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                if (!answerInput.trim()) return;
                soundFx.play("voteLock");
                void session.dispatch({
                  type: "SUBMIT_ANSWER",
                  payload: { playerId: nextPlayer.id, answer: answerInput.trim() },
                });
                setAnswerInput("");
                setLocalUnlockedId(null);
              }}
              className="surface-card max-w-md w-full rounded-3xl p-6 text-center space-y-4"
            >
              <p className="text-xs font-mono uppercase text-brass">
                {nextPlayer.nickname} • {isId ? `Ronde ${state.round}` : `Round ${state.round}`}
              </p>
              <h2 className="font-display text-2xl font-bold text-ink-primary">
                {promptText}
              </h2>
              <input
                type="text"
                autoFocus
                maxLength={36}
                value={answerInput}
                onChange={(e) => setAnswerInput(e.target.value)}
                placeholder={isId ? "Tulis jawaban paling umum..." : "Type the most popular answer..."}
                className="w-full min-h-[48px] px-4 rounded-xl bg-table-base border border-white/15 text-center text-base font-semibold text-ink-primary focus:outline-none focus:border-brass"
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={!answerInput.trim() || session.isBusy}
                className="w-full"
              >
                <Send className="w-4 h-4" />
                {isId ? "Kunci Jawaban & Oper" : "Lock Answer & Hide"}
              </Button>
            </form>
          </div>
        );
      }
    }

    // Online Simultaneous Answer Form
    const alreadySubmitted = Boolean(
      session.me && state.submittedPlayerIds.includes(session.me.id)
    );

    return (
      <div className="h-full flex flex-col max-w-xl mx-auto w-full px-4 py-5 justify-between gap-4">
        {/* Standings Mini-Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-xl bg-brass/18 text-brass font-mono text-xs font-bold">
            {isId
              ? `RONDE ${state.round}/${state.maxRounds} • TARGET ${state.targetScore} PTS`
              : `ROUND ${state.round}/${state.maxRounds} • GOAL ${state.targetScore} PTS`}
          </span>
          {remainingSeconds !== null && (
            <span
              className={cn(
                "px-2.5 py-1 rounded-xl font-mono text-xs font-bold inline-flex items-center gap-1",
                isUrgent ? "bg-crimson/20 text-crimson" : "bg-table-elevated text-ink-primary"
              )}
            >
              <Clock className="w-3.5 h-3.5" />
              {formatClock(remainingSeconds)}
            </span>
          )}
        </div>

        <div className="surface-card rounded-3xl p-6 text-center space-y-5 my-auto">
          <div className="space-y-1.5">
            <p className="text-xs font-mono uppercase text-emerald">
              {isId ? "Berpikir Seperti Mayoritas!" : "Think Like the Crowd!"}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-primary">
              {promptText}
            </h2>
          </div>

          {alreadySubmitted ? (
            <div className="surface-inset rounded-2xl p-5 space-y-1.5">
              <Check className="w-7 h-7 text-emerald mx-auto" />
              <p className="font-semibold text-sm text-ink-primary">
                {isId ? "Jawaban Terkunci!" : "Answer Locked!"}
              </p>
              <p className="text-xs text-ink-secondary">
                {state.submittedPlayerIds.length} / {state.playerOrder.length}{" "}
                {isId ? "sudah menjawab..." : "answered..."}
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!answerInput.trim()) return;
                soundFx.play("voteLock");
                void session.dispatch({
                  type: "SUBMIT_ANSWER",
                  payload: { answer: answerInput.trim() },
                });
                setAnswerInput("");
              }}
              className="space-y-3"
            >
              <input
                type="text"
                maxLength={36}
                value={answerInput}
                onChange={(e) => setAnswerInput(e.target.value)}
                placeholder={isId ? "Jawabanmu..." : "Your answer..."}
                className="w-full min-h-[48px] px-4 rounded-xl bg-table-base border border-white/15 text-center text-base font-semibold text-ink-primary focus:outline-none focus:border-brass"
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={!answerInput.trim() || session.isBusy}
                className="w-full"
              >
                <Send className="w-4 h-4" />
                {isId ? "Kirim Jawaban Rahasia" : "Submit Secret Answer"}
              </Button>
            </form>
          )}
        </div>

        {/* Score Chips */}
        <div className="flex flex-wrap gap-1.5 justify-center">
          {state.playerOrder.map((pid) => {
            const p = playerMap.get(pid);
            if (!p) return null;
            const hasCow = state.pinkCowHolderId === pid;
            return (
              <span
                key={pid}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs border",
                  hasCow
                    ? "bg-crimson/15 border-crimson/40 text-ink-primary"
                    : "bg-table-elevated/60 border-white/6 text-ink-secondary"
                )}
              >
                <span>{p.nickname}</span>
                <span className="font-mono font-bold text-brass">{state.scores[pid] ?? 0}</span>
                {hasCow && <span title="Pink Cow">🐄</span>}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  // ====================== PHASE 2: REVEAL CLUSTERS & MERGE SYNONYMS ======================
  const canManage = session.mode === "local" || session.isHost;

  const handleClusterTap = (clusterId: string) => {
    if (!canManage) return;
    soundFx.play("tap");
    if (!mergeFirstId) {
      setMergeFirstId(clusterId);
      return;
    }
    if (mergeFirstId === clusterId) {
      setMergeFirstId(null);
      return;
    }
    void session.dispatch({
      type: "MERGE_CLUSTERS",
      payload: { idA: mergeFirstId, idB: clusterId },
    });
    setMergeFirstId(null);
  };

  return (
    <div className="h-full flex flex-col max-w-3xl mx-auto w-full px-3 sm:px-4 py-3 gap-3">
      <div className="surface-card rounded-2xl p-4 space-y-1 shrink-0">
        <div className="flex items-center justify-between">
          <p className="text-xs font-mono uppercase text-brass">
            {promptText}
          </p>
          {mergeFirstId && (
            <span className="text-xs text-emerald font-semibold inline-flex items-center gap-1">
              <Merge className="w-3.5 h-3.5" />
              {isId ? "Ketuk kartu lain untuk gabungkan" : "Tap another card to merge"}
            </span>
          )}
        </div>
        <h2 className="font-display text-xl font-bold">
          {isId ? "Hasil Jawaban Kelompok" : "Herd Answer Reveal"}
        </h2>
        {canManage && (
          <p className="text-xs text-ink-secondary">
            {isId
              ? "Tip: Ketuk 2 kartu jawaban yang maksudnya sama (sinonim) untuk menggabungkannya sebelum mengunci poin!"
              : "Tip: Tap any 2 synonym cards to merge them before locking points!"}
          </p>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start">
        {state.clusters.map((cluster, idx) => {
          const isMajority = cluster.id === state.majorityClusterId;
          const isLoneCow =
            cluster.playerIds.length === 1 &&
            cluster.playerIds[0] === state.loneOutlierId;
          const isMergeSelected = mergeFirstId === cluster.id;

          return (
            <motion.button
              key={cluster.id}
              type="button"
              disabled={!canManage}
              initial={liteMode ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: liteMode ? 0 : idx * 0.05 }}
              onClick={() => handleClusterTap(cluster.id)}
              className={cn(
                "surface-card rounded-2xl p-4 text-left space-y-3 transition-colors",
                canManage ? "cursor-pointer" : "cursor-default",
                isMajority && "border-2 border-emerald bg-emerald/10",
                isLoneCow && "border-2 border-crimson bg-crimson/10",
                isMergeSelected && "ring-2 ring-brass"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-lg font-bold text-ink-primary">
                  &ldquo;{cluster.label}&rdquo;
                </p>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-table-elevated font-mono text-xs font-bold shrink-0">
                  <Users className="w-3.5 h-3.5" />
                  {cluster.playerIds.length}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {cluster.playerIds.map((pid) => {
                  const p = playerMap.get(pid);
                  if (!p) return null;
                  return (
                    <span
                      key={pid}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-table-base border border-white/8 text-xs"
                    >
                      <AvatarBadge avatar={p.avatar} color={p.color} size="xs" />
                      <span>{p.nickname}</span>
                    </span>
                  );
                })}
              </div>

              {isMajority && (
                <p className="text-xs font-semibold text-emerald flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  {isId ? "Mayoritas Herd! (+1 poin tiap pemain)" : "Majority Herd! (+1 pt each)"}
                </p>
              )}
              {isLoneCow && (
                <p className="text-xs font-semibold text-crimson">
                  🐄{" "}
                  {isId
                    ? "Jawaban Tunggal! Menerima Sapi Pink (tak bisa menang sambil memegangnya)"
                    : "Lone Outlier! Takes the Pink Cow penalty token"}
                </p>
              )}
            </motion.button>
          );
        })}
      </div>

      <div className="shrink-0 surface-card rounded-2xl p-3">
        {canManage ? (
          <Button
            variant="primary"
            size="lg"
            disabled={session.isBusy}
            onClick={() => {
              soundFx.play("turnAlert");
              setMergeFirstId(null);
              void session.dispatch({ type: "LOCK_ROUND_SCORES" });
            }}
            className="w-full"
          >
            {isId ? "Kunci Poin & Lanjut Pertanyaan Berikutnya" : "Award Points & Next Prompt"}
          </Button>
        ) : (
          <p className="text-center text-sm text-ink-secondary py-2">
            {isId
              ? "Menunggu host mengonfirmasi hasil ronde..."
              : "Waiting for host to lock points..."}
          </p>
        )}
      </div>
    </div>
  );
}
