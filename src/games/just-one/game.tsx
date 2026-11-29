"use client";

import { useState, type FormEvent } from "react";
import { motion } from "motion/react";
import {
  Ban,
  Check,
  Clock,
  Eye,
  EyeOff,
  Send,
  ShieldCheck,
  SkipForward,
  Sparkles,
  XCircle,
} from "lucide-react";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { useTurnTimer } from "@/lib/engines/timer";
import { cn, formatClock } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import type { JustOnePrivateState, JustOnePublicState } from "./engine";

export default function JustOneGame({ session }: GameComponentProps) {
  const { liteMode } = useSettings();
  const state = session.publicState as JustOnePublicState | null;
  const mySecret = session.myPrivateState as JustOnePrivateState | null;

  const [clueInput, setClueInput] = useState("");
  const [guessInput, setGuessInput] = useState("");
  const [localSubmitterUnlockedId, setLocalSubmitterUnlockedId] = useState<string | null>(
    null
  );
  const [localPeekWord, setLocalPeekWord] = useState(false);

  const { remainingSeconds, isUrgent } = useTurnTimer({
    endsAt: state?.turnEndsAt,
  });

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const guesser = playerMap.get(state.guesserId);

  // ====================== GAME OVER ======================
  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("just-one")}
          onReturnToLobby={() => void session.returnToLobby()}
          extraContent={
            state.history.length > 0 ? (
              <div className="surface-card rounded-2xl p-4 space-y-2.5">
                <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink-secondary">
                  Deck Recap
                </h3>
                <div className="space-y-2">
                  {state.history.map((item, idx) => (
                    <div
                      key={`${item.mysteryWord}_${idx}`}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-table-elevated/60 border border-white/6 text-xs"
                    >
                      <span className="font-display font-bold text-ink-primary">
                        {item.mysteryWord}
                      </span>
                      <span
                        className={cn(
                          "font-mono font-semibold uppercase px-2 py-0.5 rounded-md",
                          item.verdict === "correct" && "bg-emerald/15 text-emerald",
                          item.verdict === "skipped" && "bg-white/10 text-ink-secondary",
                          item.verdict === "wrong" && "bg-crimson/20 text-crimson"
                        )}
                      >
                        {item.verdict === "correct"
                          ? "Solved"
                          : item.verdict === "skipped"
                            ? "Skipped"
                            : `Missed (${item.guess})`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null
          }
        />
      </div>
    );
  }

  // ====================== PHASE 1: WRITE SECRET CLUES ======================
  if (session.phase === "write_clues") {
    // Local Pass-and-Play sequential secret clue submission
    if (session.mode === "local") {
      const nextWriterId = state.clueGiverIds.find(
        (id) => !state.submittedPlayerIds.includes(id)
      );
      const nextWriter = nextWriterId ? playerMap.get(nextWriterId) : null;

      if (nextWriter) {
        const secret = session.getLocalPrivateState(
          nextWriter.id
        ) as JustOnePrivateState | null;
        const unlocked = localSubmitterUnlockedId === nextWriter.id;

        if (!unlocked) {
          return (
            <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-table-elevated border border-white/10 text-xs text-ink-secondary">
                <ShieldCheck className="w-3.5 h-3.5 text-brass" />
                <span>
                  Clue {state.submittedPlayerIds.length + 1} of {state.clueGiverIds.length} • Keep{" "}
                  {guesser?.nickname} away!
                </span>
              </div>
              <AvatarBadge avatar={nextWriter.avatar} color={nextWriter.color} size="lg" />
              <div className="space-y-1.5">
                <h2 className="font-display text-2xl sm:text-3xl font-bold">
                  Pass to <span style={{ color: nextWriter.color }}>{nextWriter.nickname}</span>
                </h2>
                <p className="text-sm text-ink-secondary">
                  Peek at the Mystery Word and write ONE unique clue that nobody else will think of!
                </p>
              </div>
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                onClick={() => {
                  soundFx.play("cardFlip");
                  setLocalSubmitterUnlockedId(nextWriter.id);
                  setLocalPeekWord(false);
                  setClueInput("");
                }}
              >
                I&apos;m {nextWriter.nickname} — Write My Clue
              </Button>
            </div>
          );
        }

        return (
          <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto gap-4">
            <div className="surface-card rounded-3xl p-5 w-full space-y-4 text-center">
              <div className="flex items-center justify-center gap-2">
                <AvatarBadge avatar={nextWriter.avatar} color={nextWriter.color} size="sm" />
                <span className="font-semibold text-sm text-ink-primary">
                  {nextWriter.nickname}&apos;s Secret Clue
                </span>
              </div>

              <button
                type="button"
                onPointerDown={() => setLocalPeekWord(true)}
                onPointerUp={() => setLocalPeekWord(false)}
                onPointerLeave={() => setLocalPeekWord(false)}
                onPointerCancel={() => setLocalPeekWord(false)}
                className="touch-surface w-full min-h-[104px] rounded-2xl bg-table-inset border border-brass/35 flex flex-col items-center justify-center gap-1.5 px-4 cursor-pointer"
              >
                {localPeekWord ? (
                  <>
                    <span className="text-[10px] font-mono uppercase text-ink-muted">
                      Mystery Word
                    </span>
                    <span className="font-display text-3xl font-bold text-brass">
                      {secret?.mysteryWord ?? "—"}
                    </span>
                  </>
                ) : (
                  <>
                    <Eye className="w-5 h-5 text-brass" />
                    <span className="text-sm font-semibold text-ink-primary">
                      Hold to Peek Mystery Word
                    </span>
                  </>
                )}
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const single = clueInput.trim().split(/\s+/)[0];
                  if (!single) return;
                  soundFx.play("voteLock");
                  void session.dispatch({
                    type: "SUBMIT_CLUE",
                    payload: { playerId: nextWriter.id, word: single },
                  });
                  setClueInput("");
                  setLocalSubmitterUnlockedId(null);
                  setLocalPeekWord(false);
                }}
                className="space-y-3"
              >
                <input
                  type="text"
                  value={clueInput}
                  onChange={(e) => setClueInput(e.target.value.replace(/\s+/g, ""))}
                  maxLength={24}
                  placeholder="Enter ONE single word..."
                  className="w-full min-h-[48px] px-4 rounded-xl bg-table-base border border-white/15 text-center font-display text-lg font-bold text-ink-primary placeholder:text-sm placeholder:font-sans placeholder:font-normal placeholder:text-ink-muted focus:outline-none focus:border-brass"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={!clueInput.trim() || session.isBusy}
                  className="w-full"
                >
                  <Send className="w-4 h-4" />
                  Lock Clue &amp; Hide
                </Button>
              </form>
            </div>
          </div>
        );
      }
    }

    // Online Simultaneous Clue Writing
    const amGuesser = Boolean(session.me && session.me.id === state.guesserId);
    const alreadySubmitted = Boolean(
      session.me && state.submittedPlayerIds.includes(session.me.id)
    );

    return (
      <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto">
        <div className="surface-card rounded-3xl p-6 w-full space-y-5 text-center">
          <div className="flex items-center justify-between text-xs font-mono text-ink-muted">
            <span>SCORE: {state.score}</span>
            <span>DECK: {state.cardsRemaining} LEFT</span>
          </div>

          {amGuesser ? (
            <div className="space-y-3 py-4">
              <EyeOff className="w-10 h-10 text-brass mx-auto" />
              <h2 className="font-display text-2xl font-bold">You are the Guesser!</h2>
              <p className="text-sm text-ink-secondary">
                Your teammates are secretly crafting one-word clues for your mystery word.
              </p>
              <div className="surface-inset rounded-xl py-2.5 px-4 font-mono text-xs text-brass">
                {state.submittedPlayerIds.length} / {state.clueGiverIds.length} clues locked in
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-mono uppercase text-ink-muted">
                  Mystery Word for {guesser?.nickname}
                </p>
                <p className="font-display text-3xl sm:text-4xl font-bold text-brass mt-1">
                  {mySecret?.mysteryWord ?? "Loading..."}
                </p>
              </div>

              {alreadySubmitted ? (
                <div className="surface-inset rounded-2xl p-4 space-y-1">
                  <Check className="w-6 h-6 text-emerald mx-auto" />
                  <p className="text-sm font-semibold text-ink-primary">Clue Locked!</p>
                  <p className="text-xs text-ink-secondary">
                    Waiting for others ({state.submittedPlayerIds.length}/{state.clueGiverIds.length})...
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={(e: FormEvent) => {
                    e.preventDefault();
                    const single = clueInput.trim().split(/\s+/)[0];
                    if (!single) return;
                    soundFx.play("voteLock");
                    void session.dispatch({
                      type: "SUBMIT_CLUE",
                      payload: { word: single },
                    });
                    setClueInput("");
                  }}
                  className="space-y-3"
                >
                  <input
                    type="text"
                    value={clueInput}
                    onChange={(e) => setClueInput(e.target.value.replace(/\s+/g, ""))}
                    maxLength={24}
                    placeholder="Type ONE original clue..."
                    className="w-full min-h-[48px] px-4 rounded-xl bg-table-base border border-white/15 text-center font-display text-lg font-bold text-ink-primary focus:outline-none focus:border-brass"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={!clueInput.trim() || session.isBusy}
                    className="w-full"
                  >
                    <Send className="w-4 h-4" />
                    Submit Secret Clue
                  </Button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ====================== PHASE 2: DUPLICATE REVIEW (CLUE-GIVERS ONLY) ======================
  if (session.phase === "review_duplicates") {
    const amOnlineGuesser =
      session.mode === "online" && session.me?.id === state.guesserId;

    if (amOnlineGuesser) {
      return (
        <div className="h-full flex items-center justify-center px-4 py-6">
          <div className="surface-card max-w-md w-full rounded-3xl p-6 text-center space-y-3">
            <EyeOff className="w-9 h-9 text-brass mx-auto" />
            <h2 className="font-display text-2xl font-bold">Filtering Duplicates...</h2>
            <p className="text-sm text-ink-secondary">
              Your teammates are crossing out matching clues before revealing the survivors to you!
            </p>
          </div>
        </div>
      );
    }

    const survivingCount = state.clues.filter(
      (c) => !c.autoCanceled && !c.manuallyCanceled
    ).length;

    return (
      <div className="h-full flex flex-col max-w-2xl mx-auto w-full px-3 sm:px-4 py-3 gap-3">
        <div className="surface-card rounded-2xl p-4 space-y-1 shrink-0">
          <p className="text-xs font-mono uppercase text-brass font-semibold">
            Duplicate Check • Keep {guesser?.nickname} Looking Away!
          </p>
          <h2 className="font-display text-xl font-bold">
            Review Clues ({survivingCount} Surviving)
          </h2>
          <p className="text-xs text-ink-secondary">
            Identical words are auto-canceled. Tap any other word-family duplicate to cancel it manually.
          </p>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start">
          {state.clues.map((clue) => {
            const p = playerMap.get(clue.playerId);
            const isCanceled = clue.autoCanceled || clue.manuallyCanceled;
            return (
              <button
                key={clue.playerId}
                type="button"
                disabled={clue.autoCanceled || session.isBusy}
                onClick={() => {
                  soundFx.play("tap");
                  void session.dispatch({
                    type: "TOGGLE_CANCEL_CLUE",
                    payload: { playerId: clue.playerId },
                  });
                }}
                className={cn(
                  "surface-card min-h-[74px] p-3.5 rounded-2xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer disabled:cursor-default",
                  isCanceled
                    ? "bg-crimson/12 border-crimson/40 opacity-75"
                    : "border-emerald/35"
                )}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {p && <AvatarBadge avatar={p.avatar} color={p.color} size="xs" />}
                    <span className="text-xs text-ink-secondary truncate">{p?.nickname}</span>
                  </div>
                  <p
                    className={cn(
                      "font-display text-lg font-bold mt-1",
                      isCanceled ? "line-through text-crimson" : "text-ink-primary"
                    )}
                  >
                    {clue.word}
                  </p>
                  {clue.cancelReason && (
                    <p className="text-[11px] text-crimson font-mono">{clue.cancelReason}</p>
                  )}
                </div>
                {isCanceled ? (
                  <XCircle className="w-5 h-5 text-crimson shrink-0" />
                ) : (
                  <Check className="w-5 h-5 text-emerald shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        <div className="shrink-0 surface-card rounded-2xl p-3">
          <Button
            variant="primary"
            size="lg"
            disabled={session.isBusy}
            onClick={() => {
              soundFx.play("cardFlip");
              void session.dispatch({ type: "REVEAL_TO_GUESSER" });
            }}
            className="w-full"
          >
            <Eye className="w-4 h-4" />
            Reveal {survivingCount} Surviving Clue{survivingCount === 1 ? "" : "s"} to{" "}
            {guesser?.nickname}
          </Button>
        </div>
      </div>
    );
  }

  // ====================== PHASE 3: GUESSER SOLVES THE MYSTERY WORD ======================
  if (session.phase === "guess") {
    const canGuess =
      session.mode === "local" ||
      session.me?.id === state.guesserId ||
      session.isHost;

    return (
      <div className="h-full flex flex-col max-w-2xl mx-auto w-full px-3 sm:px-4 py-3 gap-3">
        <div className="surface-card rounded-2xl p-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {guesser && (
              <AvatarBadge avatar={guesser.avatar} color={guesser.color} size="md" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-mono uppercase text-emerald font-semibold">
                Score: {state.score} • {state.cardsRemaining} Cards Left
              </p>
              <h2 className="font-display text-lg sm:text-xl font-bold truncate">
                {guesser?.nickname}&apos;s Guess
              </h2>
            </div>
          </div>

          {remainingSeconds !== null && (
            <div
              className={cn(
                "px-3 py-1.5 rounded-xl font-mono text-sm font-bold flex items-center gap-1.5 shrink-0",
                isUrgent ? "bg-crimson/20 text-crimson" : "bg-table-elevated text-ink-primary"
              )}
            >
              <Clock className="w-4 h-4" />
              {formatClock(remainingSeconds)}
            </div>
          )}
        </div>

        {/* Surviving Clue Tiles */}
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2.5 content-start">
          {state.clues.map((clue, idx) => {
            const p = playerMap.get(clue.playerId);
            const isCanceled = clue.autoCanceled || clue.manuallyCanceled;

            return (
              <motion.div
                key={clue.playerId}
                initial={liteMode ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: liteMode ? 0 : idx * 0.05 }}
                className={cn(
                  "surface-card rounded-2xl p-4 flex flex-col items-center justify-center text-center min-h-[110px] gap-2",
                  isCanceled ? "opacity-45 bg-table-inset" : "border-brass/35"
                )}
              >
                {isCanceled ? (
                  <>
                    <Ban className="w-5 h-5 text-crimson" />
                    <span className="font-mono text-xs uppercase text-ink-muted">
                      CANCELED
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-display text-xl font-bold text-brass">
                      {clue.word}
                    </span>
                    <span className="text-[11px] text-ink-muted">{p?.nickname}</span>
                  </>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Bottom Guess Input Dock */}
        <div className="shrink-0 surface-card rounded-2xl p-3">
          {canGuess ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!guessInput.trim()) return;
                soundFx.play("voteLock");
                void session.dispatch({
                  type: "SUBMIT_GUESS",
                  payload: { guess: guessInput.trim() },
                });
                setGuessInput("");
              }}
              className="flex flex-wrap gap-2"
            >
              <input
                type="text"
                value={guessInput}
                onChange={(e) => setGuessInput(e.target.value)}
                placeholder="Type your Mystery Word guess..."
                className="flex-1 min-w-[160px] min-h-[46px] px-3.5 rounded-xl bg-table-base border border-white/15 text-sm font-semibold text-ink-primary focus:outline-none focus:border-brass"
              />
              <Button
                type="submit"
                variant="primary"
                disabled={!guessInput.trim() || session.isBusy}
              >
                <Send className="w-4 h-4" />
                Guess
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={session.isBusy}
                onClick={() => {
                  soundFx.play("tap");
                  void session.dispatch({
                    type: "SUBMIT_GUESS",
                    payload: { skip: true },
                  });
                }}
                title="Skip safely without losing an extra card"
              >
                <SkipForward className="w-4 h-4" />
                Skip
              </Button>
            </form>
          ) : (
            <p className="text-center text-sm text-ink-secondary py-2">
              Hold tight — waiting for{" "}
              <span className="font-semibold text-ink-primary">{guesser?.nickname}</span> to
              guess...
            </p>
          )}
        </div>
      </div>
    );
  }

  // ====================== PHASE 4: ROUND RESULT ======================
  const res = state.lastResult;
  return (
    <div className="h-full flex items-center justify-center px-4 py-6">
      <div className="surface-card max-w-md w-full rounded-3xl p-6 text-center space-y-5">
        <div
          className={cn(
            "w-14 h-14 mx-auto rounded-2xl flex items-center justify-center",
            res?.verdict === "correct"
              ? "bg-emerald/20 text-emerald"
              : res?.verdict === "skipped"
                ? "bg-white/10 text-ink-secondary"
                : "bg-crimson/20 text-crimson"
          )}
        >
          <Sparkles className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase text-ink-muted">
            Mystery Word Was
          </p>
          <h2 className="font-display text-3xl font-bold text-brass">
            {res?.mysteryWord}
          </h2>
          <p className="text-sm text-ink-secondary pt-1">{state.notice}</p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="surface-inset rounded-xl p-3">
            <p className="text-[11px] font-mono text-ink-muted">TEAM SCORE</p>
            <p className="font-display text-2xl font-bold text-emerald">{state.score}</p>
          </div>
          <div className="surface-inset rounded-xl p-3">
            <p className="text-[11px] font-mono text-ink-muted">CARDS LEFT</p>
            <p className="font-display text-2xl font-bold text-ink-primary">
              {state.cardsRemaining}
            </p>
          </div>
        </div>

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
          Deal Next Mystery Card
        </Button>
      </div>
    </div>
  );
}
