"use client";

import { useState, type FormEvent } from "react";
import { motion } from "motion/react";
import {
  Check,
  Eye,
  EyeOff,
  MessageSquare,
  Mic,
  Send,
  ShieldAlert,
  Skull,
  Vote,
} from "lucide-react";
import { PrivacyShield } from "@/components/session/privacy-shield";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { CountdownPill } from "@/components/ui/countdown-pill";
import { ShakeBox } from "@/components/ui/phase-stage";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { cn } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import type { MrWhitePrivateState, MrWhitePublicState } from "./engine";

export default function MrWhiteGame({ session }: GameComponentProps) {
  const { liteMode } = useSettings();
  const state = session.publicState as MrWhitePublicState | null;
  const mySecret = session.myPrivateState as MrWhitePrivateState | null;

  const [onlineHolding, setOnlineHolding] = useState(false);
  const [clueInput, setClueInput] = useState("");
  const [guessInput, setGuessInput] = useState("");
  const [localVoteMode, setLocalVoteMode] = useState<"group" | "secret">("group");
  const [localSelectedTarget, setLocalSelectedTarget] = useState<string | null>(null);
  const [localSecretVoterReady, setLocalSecretVoterReady] = useState(false);

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const alivePlayers = state.alivePlayerIds
    .map((id) => playerMap.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  // ====================== GAME OVER ======================
  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("mr-white")}
          onReturnToLobby={() => void session.returnToLobby()}
          extraContent={
            state.revealSummary ? (
              <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
                <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink-secondary">
                  Identity Dossier
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {session.players.map((p) => {
                    const role = state.revealSummary?.roles[p.id] ?? "civilian";
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-table-elevated/60 border border-white/6"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AvatarBadge avatar={p.avatar} color={p.color} size="xs" />
                          <span className="text-sm font-medium text-ink-primary truncate">
                            {p.nickname}
                          </span>
                        </div>
                        <span
                          className={cn(
                            "text-xs font-mono font-semibold px-2 py-0.5 rounded-md uppercase shrink-0",
                            role === "mr-white" && "bg-crimson/20 text-crimson",
                            role === "undercover" && "bg-brass/20 text-brass",
                            role === "civilian" && "bg-emerald/15 text-emerald"
                          )}
                        >
                          {role === "mr-white"
                            ? "Mr. White"
                            : role === "undercover"
                              ? "Undercover"
                              : "Civilian"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null
          }
        />
      </div>
    );
  }

  // ====================== PHASE 1: SECRET WORD REVEAL ======================
  if (session.phase === "reveal") {
    if (session.mode === "local") {
      const nextUnrevealedId = state.alivePlayerIds.find(
        (id) => !state.revealedPlayerIds.includes(id)
      );
      const nextPlayer = nextUnrevealedId ? playerMap.get(nextUnrevealedId) : null;

      if (nextPlayer) {
        const secret = session.getLocalPrivateState(
          nextPlayer.id
        ) as MrWhitePrivateState | null;

        return (
          <div className="h-full overflow-y-auto flex items-center justify-center">
            <PrivacyShield
              key={nextPlayer.id}
              player={nextPlayer}
              subtitle={`Player ${state.revealedPlayerIds.length + 1} of ${state.alivePlayerIds.length} — hold the card to inspect your secret word.`}
              onConfirm={() => {
                soundFx.play("cardDeal");
                void session.dispatch({
                  type: "CONFIRM_REVEAL",
                  payload: { playerId: nextPlayer.id },
                });
              }}
              renderSecret={() =>
                secret?.isMrWhite ? (
                  <div className="space-y-3 py-2">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-crimson/20 text-crimson flex items-center justify-center">
                      <ShieldAlert className="w-6 h-6" />
                    </div>
                    <p className="font-display text-2xl font-bold text-crimson">
                      You are Mr. White
                    </p>
                    <p className="text-sm text-ink-secondary max-w-xs mx-auto">
                      You have no secret word! Listen closely to other clues, blend in, and deduce their word.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 py-2">
                    <p className="text-xs uppercase tracking-widest text-ink-muted font-mono">
                      Your Secret Word
                    </p>
                    <p className="font-display text-3xl sm:text-4xl font-bold text-brass tracking-tight">
                      {secret?.word ?? "—"}
                    </p>
                    <p className="text-xs text-ink-secondary max-w-xs mx-auto">
                      Give subtle clues to prove you belong without making it obvious to Mr. White.
                    </p>
                  </div>
                )
              }
            />
          </div>
        );
      }
    }

    // Online Mode Personal Secret Reveal
    const alreadyConfirmed = Boolean(
      session.me && state.revealedPlayerIds.includes(session.me.id)
    );

    return (
      <div className="h-full overflow-y-auto px-4 py-6 flex flex-col items-center justify-between max-w-md mx-auto">
        <div className="text-center space-y-2">
          <span className="font-mono text-xs uppercase tracking-wider px-3 py-1 rounded-full bg-table-elevated text-brass border border-white/10">
            Secret Briefing • {state.revealedPlayerIds.length}/{state.alivePlayerIds.length} Ready
          </span>
          <h2 className="font-display text-2xl font-bold text-ink-primary">
            Inspect Your Word
          </h2>
          <p className="text-sm text-ink-secondary">
            Hold the card below to peek. Your secret is isolated on the server—only you can see it.
          </p>
        </div>

        <div className="w-full my-5 perspective-1000">
          <div
            role="button"
            tabIndex={0}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              soundFx.play("cardFlip");
              setOnlineHolding(true);
            }}
            onPointerUp={() => setOnlineHolding(false)}
            onPointerCancel={() => setOnlineHolding(false)}
            onPointerLeave={() => setOnlineHolding(false)}
            className="touch-surface relative w-full min-h-[240px] cursor-pointer rounded-3xl"
          >
            <motion.div
              animate={{ rotateY: onlineHolding ? 180 : 0 }}
              transition={
                liteMode
                  ? { duration: 0.08 }
                  : { type: "spring", stiffness: 280, damping: 24 }
              }
              className="preserve-3d relative w-full min-h-[240px]"
            >
              <div className="backface-hidden surface-card absolute inset-0 rounded-3xl p-6 flex flex-col items-center justify-center text-center gap-3">
                <EyeOff className="w-8 h-8 text-brass" />
                <p className="font-display text-xl font-bold">Hold to Reveal</p>
                <p className="text-xs text-ink-secondary">Release to hide instantly</p>
              </div>
              <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-3xl p-6 flex flex-col items-center justify-center text-center border-2 border-brass bg-[#161E28]">
                {onlineHolding &&
                  (mySecret?.isMrWhite ? (
                    <div className="space-y-2">
                      <p className="font-display text-2xl font-bold text-crimson">
                        You are Mr. White
                      </p>
                      <p className="text-xs text-ink-secondary">
                        No word assigned—listen carefully and bluff!
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs font-mono uppercase text-ink-muted">
                        Your Secret Word
                      </p>
                      <p className="font-display text-3xl font-bold text-brass">
                        {mySecret?.word ?? "Loading..."}
                      </p>
                    </div>
                  ))}
              </div>
            </motion.div>
          </div>
        </div>

        <div className="w-full space-y-2">
          <Button
            variant={alreadyConfirmed ? "secondary" : "primary"}
            size="lg"
            disabled={alreadyConfirmed || session.isBusy}
            onClick={() => {
              soundFx.play("voteLock");
              void session.dispatch({ type: "CONFIRM_REVEAL" });
            }}
            className="w-full"
          >
            {alreadyConfirmed ? (
              <>
                <Check className="w-4 h-4 text-emerald" />
                Waiting for Other Players...
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" />
                I&apos;ve Seen My Card — Ready
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  // ====================== PHASE 2: CLUE ROUNDS ======================
  if (session.phase === "clues") {
    const activeSpeakerId = state.clueOrder[state.currentClueIndex];
    const activeSpeaker = playerMap.get(activeSpeakerId);
    const canSubmitClue =
      session.mode === "local" ||
      session.me?.id === activeSpeakerId ||
      session.isHost;

    const handleClueSubmit = (e: FormEvent) => {
      e.preventDefault();
      if (!canSubmitClue) return;
      soundFx.play("turnAlert");
      void session.dispatch({
        type: "SUBMIT_CLUE",
        payload: { text: clueInput.trim() },
      });
      setClueInput("");
    };

    const roundClues = state.clues.filter((c) => c.round === state.round);

    return (
      <div className="h-full flex flex-col max-w-2xl mx-auto w-full px-3 sm:px-4 py-3 gap-3">
        {/* Status Banner */}
        <div className="surface-card rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {activeSpeaker && (
              <AvatarBadge
                avatar={activeSpeaker.avatar}
                color={activeSpeaker.color}
                size="md"
                isActiveTurn
                statusPill="Thinking..."
                statusTone="brass"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono uppercase text-brass font-semibold">
                  Round {state.round} • Clue {state.currentClueIndex + 1}/{state.clueOrder.length}
                </span>
              </div>
              <p className="font-display text-base sm:text-lg font-bold text-ink-primary truncate">
                {activeSpeaker?.nickname ?? "Player"}&apos;s turn to give a clue
              </p>
            </div>
          </div>

          <CountdownPill endsAt={state.turnEndsAt} />
        </div>

        {/* Speaking Order Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 shrink-0">
          {state.clueOrder.map((id, idx) => {
            const p = playerMap.get(id);
            if (!p) return null;
            const isCurrent = idx === state.currentClueIndex;
            const isDone = idx < state.currentClueIndex;
            return (
              <div
                key={id}
                className={cn(
                  "flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs shrink-0 transition-colors",
                  isCurrent
                    ? "bg-brass/15 border-brass text-ink-primary font-semibold"
                    : isDone
                      ? "bg-emerald/10 border-emerald/25 text-ink-secondary"
                      : "bg-table-elevated/50 border-white/6 text-ink-muted"
                )}
              >
                <AvatarBadge
                  avatar={p.avatar}
                  color={p.color}
                  size="xs"
                  isActiveTurn={isCurrent}
                />
                <span>{p.nickname}</span>
                {isDone && <Check className="w-3.5 h-3.5 text-emerald" />}
              </div>
            );
          })}
        </div>

        {/* Notice & Clue Timeline */}
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
          {state.notice && (
            <div className="surface-inset rounded-xl px-3.5 py-2.5 text-xs text-ink-secondary">
              {state.notice}
            </div>
          )}

          {roundClues.length === 0 ? (
            <div className="surface-inset rounded-2xl p-6 text-center space-y-1.5">
              <MessageSquare className="w-6 h-6 text-ink-muted mx-auto" />
              <p className="text-sm font-medium text-ink-secondary">
                No clues recorded in Round {state.round} yet
              </p>
              <p className="text-xs text-ink-muted">
                Give a single crisp word related to your secret card.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {roundClues.map((clue, idx) => {
                const speaker = playerMap.get(clue.playerId);
                return (
                  <motion.div
                    key={`${clue.round}_${clue.playerId}_${idx}`}
                    initial={liteMode ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="surface-card rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {speaker && (
                        <AvatarBadge
                          avatar={speaker.avatar}
                          color={speaker.color}
                          size="xs"
                        />
                      )}
                      <span className="text-xs font-medium text-ink-secondary truncate">
                        {speaker?.nickname}
                      </span>
                    </div>
                    <span className="font-display text-sm sm:text-base font-bold text-ink-primary">
                      &ldquo;{clue.text}&rdquo;
                    </span>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Eliminated Log */}
          {state.eliminated.length > 0 && (
            <div className="pt-2">
              <p className="text-[11px] font-mono uppercase text-ink-muted mb-1.5">
                Eliminated
              </p>
              <div className="flex flex-wrap gap-1.5">
                {state.eliminated.map((e) => {
                  const p = playerMap.get(e.playerId);
                  return (
                    <span
                      key={e.playerId}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-crimson/10 border border-crimson/20 text-xs text-ink-secondary"
                    >
                      <Skull className="w-3 h-3 text-crimson" />
                      {p?.nickname} ({e.role})
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Thumb-Reachable Clue Dock */}
        <div className="shrink-0 surface-card rounded-2xl p-3 space-y-2">
          {canSubmitClue ? (
            <form onSubmit={handleClueSubmit} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={clueInput}
                onChange={(e) => setClueInput(e.target.value)}
                maxLength={32}
                placeholder={`Type ${activeSpeaker?.nickname}'s 1-word clue...`}
                className="flex-1 min-h-[46px] px-3.5 rounded-xl bg-table-base border border-white/12 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brass"
              />
              <div className="flex gap-2">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={!clueInput.trim() || session.isBusy}
                  className="flex-1 sm:flex-initial"
                >
                  <Send className="w-4 h-4" />
                  Submit
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={session.isBusy}
                  onClick={() => {
                    soundFx.play("turnAlert");
                    void session.dispatch({
                      type: "SUBMIT_CLUE",
                      payload: { text: "(Spoken aloud)" },
                    });
                    setClueInput("");
                  }}
                  title="Skip typing if spoken aloud in the room"
                >
                  <Mic className="w-4 h-4" />
                  <span className="hidden sm:inline">Spoke Aloud</span>
                </Button>
              </div>
            </form>
          ) : (
            <p className="text-center text-sm text-ink-secondary py-2">
              Waiting for{" "}
              <span className="font-semibold text-ink-primary">
                {activeSpeaker?.nickname}
              </span>{" "}
              to submit their clue...
            </p>
          )}
        </div>
      </div>
    );
  }

  // ====================== PHASE 3: VOTING ======================
  if (session.phase === "vote") {
    const isLocalSecret = session.mode === "local" && localVoteMode === "secret";
    const nextLocalVoterId = isLocalSecret
      ? state.alivePlayerIds.find((id) => !state.votedPlayerIds.includes(id))
      : null;
    const nextLocalVoter = nextLocalVoterId ? playerMap.get(nextLocalVoterId) : null;

    if (isLocalSecret && nextLocalVoter && !localSecretVoterReady) {
      return (
        <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
          <AvatarBadge
            avatar={nextLocalVoter.avatar}
            color={nextLocalVoter.color}
            size="lg"
          />
          <div className="space-y-1.5">
            <p className="text-xs font-mono uppercase text-brass">
              Secret Ballot {state.votedPlayerIds.length + 1}/{state.alivePlayerIds.length}
            </p>
            <h2 className="font-display text-2xl font-bold">
              Pass to {nextLocalVoter.nickname}
            </h2>
            <p className="text-sm text-ink-secondary">
              Cast your private elimination vote without anyone looking.
            </p>
          </div>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => setLocalSecretVoterReady(true)}
          >
            I&apos;m {nextLocalVoter.nickname} — Open Ballot
          </Button>
        </div>
      );
    }

    const myAlreadyVoted = Boolean(
      session.mode === "online" &&
        session.me &&
        state.votedPlayerIds.includes(session.me.id)
    );
    const activeVoterId = isLocalSecret ? nextLocalVoter?.id : session.me?.id;
    const isAliveOnline =
      session.mode === "local" ||
      Boolean(session.me && state.alivePlayerIds.includes(session.me.id));

    return (
      <div className="h-full flex flex-col max-w-2xl mx-auto w-full px-3 sm:px-4 py-3 gap-3">
        <div className="surface-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <p className="text-xs font-mono uppercase text-crimson font-semibold flex items-center gap-1.5">
              <Vote className="w-3.5 h-3.5" />
              Elimination Vote • Round {state.round}
            </p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-ink-primary mt-0.5">
              {isLocalSecret && nextLocalVoter
                ? `${nextLocalVoter.nickname}, pick your suspect`
                : "Who do you suspect is Mr. White?"}
            </h2>
          </div>

          {session.mode === "local" ? (
            <div className="flex rounded-xl bg-table-inset p-1 border border-white/8">
              <button
                type="button"
                onClick={() => {
                  setLocalVoteMode("group");
                  setLocalSelectedTarget(null);
                }}
                className={cn(
                  "min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                  localVoteMode === "group"
                    ? "bg-brass text-[#12161D]"
                    : "text-ink-secondary"
                )}
              >
                Group Vote
              </button>
              <button
                type="button"
                onClick={() => {
                  setLocalVoteMode("secret");
                  setLocalSelectedTarget(null);
                  setLocalSecretVoterReady(false);
                }}
                className={cn(
                  "min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                  localVoteMode === "secret"
                    ? "bg-brass text-[#12161D]"
                    : "text-ink-secondary"
                )}
              >
                Secret Pass
              </button>
            </div>
          ) : (
            <span className="font-mono text-xs px-3 py-1.5 rounded-xl bg-table-elevated text-ink-secondary">
              {state.votedPlayerIds.length}/{state.alivePlayerIds.length} Voted
            </span>
          )}
        </div>

        {/* Suspect Voting Tiles */}
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start">
          {alivePlayers.map((suspect) => {
            const isSelf =
              (session.mode === "online" || isLocalSecret) && suspect.id === activeVoterId;
            const latestClue = [...state.clues]
              .reverse()
              .find((c) => c.playerId === suspect.id);
            const selected = localSelectedTarget === suspect.id;

            return (
              <button
                key={suspect.id}
                type="button"
                disabled={isSelf || myAlreadyVoted || !isAliveOnline || session.isBusy}
                onClick={() => {
                  soundFx.play("tap");
                  setLocalSelectedTarget(suspect.id);
                }}
                className={cn(
                  "surface-card min-h-[72px] p-3.5 rounded-2xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
                  selected && "ring-2 ring-crimson bg-crimson/10"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarBadge
                    avatar={suspect.avatar}
                    color={suspect.color}
                    size="md"
                    statusPill={
                      state.votedPlayerIds.includes(suspect.id) ? "Voted" : null
                    }
                    statusChecked={state.votedPlayerIds.includes(suspect.id)}
                    statusTone="emerald"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-ink-primary truncate">
                      {suspect.nickname} {isSelf ? "(You)" : ""}
                    </p>
                    <p className="text-xs text-ink-secondary truncate mt-0.5">
                      Last clue: {latestClue ? `"${latestClue.text}"` : "—"}
                    </p>
                  </div>
                </div>
                {selected && (
                  <span className="w-7 h-7 rounded-full bg-crimson text-white flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom Confirm Vote Dock */}
        <div className="shrink-0 surface-card rounded-2xl p-3 flex flex-col sm:flex-row gap-2">
          {myAlreadyVoted ? (
            <div className="flex-1 text-center py-2 text-sm text-ink-secondary">
              Ballot locked! Waiting for remaining players...
            </div>
          ) : (
            <Button
              variant="danger"
              size="lg"
              disabled={!localSelectedTarget || !isAliveOnline || session.isBusy}
              onClick={() => {
                if (!localSelectedTarget) return;
                soundFx.play("voteLock");
                if (session.mode === "local" && localVoteMode === "group") {
                  void session.dispatch({
                    type: "GROUP_ELIMINATE",
                    payload: { targetId: localSelectedTarget },
                  });
                } else {
                  void session.dispatch({
                    type: "CAST_VOTE",
                    payload: {
                      voterId: activeVoterId,
                      targetId: localSelectedTarget,
                    },
                  });
                }
                setLocalSelectedTarget(null);
                setLocalSecretVoterReady(false);
              }}
              className="flex-1"
            >
              {session.mode === "local" && localVoteMode === "group"
                ? "Eliminate Selected Suspect"
                : "Lock In Secret Vote"}
            </Button>
          )}

          {session.mode === "online" && session.isHost && state.votedPlayerIds.length > 0 && (
            <Button
              variant="secondary"
              size="lg"
              onClick={() => void session.dispatch({ type: "FORCE_RESOLVE_VOTE" })}
            >
              Tally Now
            </Button>
          )}
        </div>
      </div>
    );
  }

  // ====================== PHASE 4: MR. WHITE FINAL GUESS ======================
  const mrWhitePlayer = state.pendingMrWhiteId
    ? playerMap.get(state.pendingMrWhiteId)
    : null;
  const canSubmitGuess =
    session.mode === "local" ||
    session.me?.id === state.pendingMrWhiteId ||
    session.isHost;

  return (
    <div className="h-full flex items-center justify-center px-4 py-6">
      <ShakeBox
        triggerKey={Math.max(1, state.eliminated.length)}
        className="surface-card max-w-md w-full rounded-3xl p-6 text-center space-y-5"
      >
        <div className="w-14 h-14 mx-auto rounded-2xl bg-crimson/20 text-crimson flex items-center justify-center">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <span className="font-mono text-xs uppercase text-crimson font-semibold">
            Last Stand
          </span>
          <h2 className="font-display text-2xl font-bold text-ink-primary">
            {mrWhitePlayer?.nickname ?? "Mr. White"} Was Caught!
          </h2>
          <p className="text-sm text-ink-secondary">
            Guess the Civilians&apos; exact secret word right now to steal the victory!
          </p>
        </div>

        {canSubmitGuess ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              soundFx.play("voteLock");
              void session.dispatch({
                type: "MR_WHITE_GUESS",
                payload: { guess: guessInput.trim() },
              });
              setGuessInput("");
            }}
            className="space-y-3"
          >
            <input
              type="text"
              value={guessInput}
              onChange={(e) => setGuessInput(e.target.value)}
              placeholder="Enter secret word guess..."
              autoFocus
              className="w-full min-h-[48px] px-4 rounded-xl bg-table-base border border-white/15 text-center text-base font-semibold text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brass"
            />
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={!guessInput.trim() || session.isBusy}
              className="w-full"
            >
              Lock Final Guess
            </Button>
          </form>
        ) : (
          <div className="surface-inset rounded-xl p-4 text-sm text-ink-secondary">
            Hold your breath — waiting for{" "}
            <span className="font-semibold text-ink-primary">
              {mrWhitePlayer?.nickname}
            </span>{" "}
            to submit their guess...
          </div>
        )}
      </ShakeBox>
    </div>
  );
}
