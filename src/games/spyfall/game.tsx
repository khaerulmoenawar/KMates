"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  Check,
  Clock,
  Compass,
  Eye,
  EyeOff,
  MapPin,
  MessageCircleQuestion,
  ShieldAlert,
  Vote,
} from "lucide-react";
import { PrivacyShield } from "@/components/session/privacy-shield";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { useTurnTimer } from "@/lib/engines/timer";
import { cn, formatClock } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import type { SpyfallPrivateState, SpyfallPublicState } from "./engine";

export default function SpyfallGame({ session }: GameComponentProps) {
  const { liteMode } = useSettings();
  const state = session.publicState as SpyfallPublicState | null;
  const mySecret = session.myPrivateState as SpyfallPrivateState | null;

  const [onlineHolding, setOnlineHolding] = useState(false);
  const [crossedLocations, setCrossedLocations] = useState<string[]>([]);
  const [selectedSuspectId, setSelectedSuspectId] = useState<string | null>(null);
  const [selectedGuessLocation, setSelectedGuessLocation] = useState<string | null>(null);
  const [localVoteMode, setLocalVoteMode] = useState<"group" | "secret">("group");
  const [localSecretVoterReady, setLocalSecretVoterReady] = useState(false);

  const { remainingSeconds, isUrgent } = useTurnTimer({
    endsAt: state?.roundEndsAt,
  });

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const orderedPlayers = state.playerOrder
    .map((id) => playerMap.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const toggleCrossed = (loc: string) => {
    soundFx.play("tap");
    setCrossedLocations((prev) =>
      prev.includes(loc) ? prev.filter((item) => item !== loc) : [...prev, loc]
    );
  };

  // ====================== GAME OVER ======================
  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("spyfall")}
          onReturnToLobby={() => void session.returnToLobby()}
          extraContent={
            state.revealSummary ? (
              <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink-secondary">
                    Mission Debrief
                  </h3>
                  <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-brass/15 text-brass font-bold">
                    {state.revealSummary.location}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {orderedPlayers.map((p) => {
                    const isSpy = p.id === state.revealSummary?.spyId;
                    const role = state.revealSummary?.rolesByPlayerId[p.id] ?? "Local";
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-table-elevated/60 border border-white/6"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AvatarBadge avatar={p.avatar} color={p.color} size="xs" />
                          <span className="text-sm font-medium text-ink-primary truncate">
                            {p.nickname}
                          </span>
                        </div>
                        <span
                          className={cn(
                            "text-xs font-mono font-semibold px-2 py-0.5 rounded-md shrink-0",
                            isSpy
                              ? "bg-crimson/20 text-crimson uppercase"
                              : "bg-emerald/15 text-emerald"
                          )}
                        >
                          {role}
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

  // ====================== PHASE 1: SECRET DOSSIER REVEAL ======================
  if (session.phase === "reveal") {
    if (session.mode === "local") {
      const nextId = state.playerOrder.find(
        (id) => !state.revealedPlayerIds.includes(id)
      );
      const nextPlayer = nextId ? playerMap.get(nextId) : null;

      if (nextPlayer) {
        const secret = session.getLocalPrivateState(
          nextPlayer.id
        ) as SpyfallPrivateState | null;

        return (
          <div className="h-full overflow-y-auto flex items-center justify-center">
            <PrivacyShield
              key={nextPlayer.id}
              player={nextPlayer}
              subtitle={`Agent ${state.revealedPlayerIds.length + 1} of ${state.playerOrder.length} — hold to inspect your location and cover role.`}
              onConfirm={() => {
                soundFx.play("cardDeal");
                void session.dispatch({
                  type: "CONFIRM_REVEAL",
                  payload: { playerId: nextPlayer.id },
                });
              }}
              renderSecret={() =>
                secret?.isSpy ? (
                  <div className="space-y-3 py-2">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-crimson/20 text-crimson flex items-center justify-center">
                      <ShieldAlert className="w-6 h-6" />
                    </div>
                    <p className="font-display text-2xl font-bold text-crimson">
                      You are the Spy!
                    </p>
                    <p className="text-sm text-ink-secondary max-w-xs mx-auto">
                      You don&apos;t know the location. Listen closely to every answer and deduce where everyone is!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 py-2">
                    <p className="text-xs font-mono uppercase tracking-widest text-ink-muted">
                      Secret Location
                    </p>
                    <p className="font-display text-2xl sm:text-3xl font-bold text-brass">
                      {secret?.location ?? "—"}
                    </p>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-table-elevated border border-white/10 text-xs font-semibold text-emerald">
                      <MapPin className="w-3.5 h-3.5" />
                      Role: {secret?.role ?? "Local"}
                    </div>
                  </div>
                )
              }
            />
          </div>
        );
      }
    }

    const alreadyConfirmed = Boolean(
      session.me && state.revealedPlayerIds.includes(session.me.id)
    );

    return (
      <div className="h-full overflow-y-auto px-4 py-6 flex flex-col items-center justify-between max-w-md mx-auto">
        <div className="text-center space-y-2">
          <span className="font-mono text-xs uppercase px-3 py-1 rounded-full bg-table-elevated text-brass border border-white/10">
            Dossier Check • {state.revealedPlayerIds.length}/{state.playerOrder.length} Ready
          </span>
          <h2 className="font-display text-2xl font-bold">Your Cover Identity</h2>
          <p className="text-sm text-ink-secondary">
            Hold the dossier card below to see your location and role.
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
                <p className="font-display text-xl font-bold">Hold to Reveal Dossier</p>
              </div>
              <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-3xl p-6 flex flex-col items-center justify-center text-center border-2 border-brass bg-[#161E28]">
                {onlineHolding &&
                  (mySecret?.isSpy ? (
                    <div className="space-y-2">
                      <p className="font-display text-2xl font-bold text-crimson">
                        You are the Spy!
                      </p>
                      <p className="text-xs text-ink-secondary">
                        Stay cool, answer vaguely, and deduce the location!
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs font-mono uppercase text-ink-muted">
                        Secret Location
                      </p>
                      <p className="font-display text-3xl font-bold text-brass">
                        {mySecret?.location ?? "Loading..."}
                      </p>
                      <p className="text-sm font-semibold text-emerald">
                        Role: {mySecret?.role}
                      </p>
                    </div>
                  ))}
              </div>
            </motion.div>
          </div>
        </div>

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
          {alreadyConfirmed ? "Waiting for Other Agents..." : "Dossier Memorized — Ready"}
        </Button>
      </div>
    );
  }

  // ====================== PHASE 2: QUESTIONING & LOCATION TRACKER ======================
  if (session.phase === "questioning") {
    const currentAsker = playerMap.get(state.currentAskerId);
    const isOnlineSpy = session.mode === "online" && Boolean(mySecret?.isSpy);

    return (
      <div className="h-full flex flex-col max-w-4xl mx-auto w-full px-3 sm:px-4 py-2.5 gap-2.5">
        {/* Top Questioning Header */}
        <div className="surface-card rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {currentAsker && (
              <AvatarBadge
                avatar={currentAsker.avatar}
                color={currentAsker.color}
                size="md"
              />
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-mono uppercase text-brass font-semibold flex items-center gap-1.5">
                <MessageCircleQuestion className="w-3.5 h-3.5" />
                Interrogation Phase
              </p>
              <p className="font-display text-base sm:text-lg font-bold text-ink-primary truncate">
                {currentAsker?.nickname} asks a question!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {session.mode === "online" && mySecret && !mySecret.isSpy && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald/15 text-emerald text-xs font-semibold">
                <Eye className="w-3.5 h-3.5" />
                {mySecret.location} • {mySecret.role}
              </span>
            )}
            {remainingSeconds !== null && (
              <div
                className={cn(
                  "px-3 py-1.5 rounded-xl font-mono text-sm font-bold flex items-center gap-1.5",
                  isUrgent ? "bg-crimson/20 text-crimson" : "bg-table-elevated text-ink-primary"
                )}
              >
                <Clock className="w-4 h-4" />
                {formatClock(remainingSeconds)}
              </div>
            )}
          </div>
        </div>

        {/* Pass Question Selector */}
        <div className="surface-card rounded-2xl p-3 space-y-2 shrink-0">
          <p className="text-xs text-ink-secondary">
            Tap who <span className="font-semibold text-ink-primary">{currentAsker?.nickname}</span>{" "}
            just questioned to pass the next question turn:
          </p>
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {orderedPlayers.map((p) => {
              const disabled =
                p.id === state.currentAskerId ||
                p.id === state.lastAskerId ||
                session.isBusy;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    soundFx.play("turnAlert");
                    void session.dispatch({
                      type: "PASS_QUESTION",
                      payload: { targetId: p.id },
                    });
                  }}
                  className={cn(
                    "min-h-[44px] px-3 rounded-xl border flex items-center gap-2 shrink-0 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed",
                    p.id === state.currentAskerId
                      ? "bg-brass/18 border-brass text-brass"
                      : "bg-table-elevated border-white/10 text-ink-primary hover:bg-table-hover"
                  )}
                >
                  <AvatarBadge avatar={p.avatar} color={p.color} size="xs" />
                  <span>{p.nickname}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive 28-Location Reference Grid (Tap to Cross Off Locally) */}
        <div className="flex-1 min-h-0 surface-card rounded-2xl p-3.5 flex flex-col gap-2 overflow-hidden">
          <div className="flex items-center justify-between shrink-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
              <Compass className="w-4 h-4 text-brass" />
              <span>Possible Locations (Tap to cross off suspects)</span>
            </div>
            {crossedLocations.length > 0 && (
              <button
                type="button"
                onClick={() => setCrossedLocations([])}
                className="text-xs text-brass hover:underline cursor-pointer"
              >
                Reset ({crossedLocations.length})
              </button>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 content-start pr-0.5">
            {state.allLocations.map((loc) => {
              const crossed = crossedLocations.includes(loc);
              const isMine =
                session.mode === "online" && mySecret?.location === loc;
              return (
                <button
                  key={loc}
                  type="button"
                  onClick={() => toggleCrossed(loc)}
                  className={cn(
                    "min-h-[42px] px-2.5 py-2 rounded-xl border text-left text-xs font-medium transition-colors cursor-pointer",
                    crossed
                      ? "bg-table-inset border-white/5 text-ink-muted line-through opacity-55"
                      : isMine
                        ? "bg-emerald/15 border-emerald/45 text-emerald font-semibold"
                        : "bg-table-elevated/70 border-white/8 text-ink-primary hover:bg-table-hover"
                  )}
                >
                  {loc}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Emergency Vote & Spy Claim Dock */}
        <div className="shrink-0 surface-card rounded-2xl p-3 flex flex-wrap gap-2">
          <Button
            variant="danger"
            size="md"
            disabled={session.isBusy}
            onClick={() => {
              soundFx.play("voteLock");
              void session.dispatch({ type: "CALL_VOTE" });
            }}
            className="flex-1"
          >
            <Vote className="w-4 h-4" />
            Call Spy Vote
          </Button>
          {(session.mode === "local" || isOnlineSpy) && (
            <Button
              variant="primary"
              size="md"
              disabled={session.isBusy}
              onClick={() => {
                soundFx.play("turnAlert");
                void session.dispatch({ type: "SPY_CLAIM_GUESS" });
              }}
              className="flex-1"
            >
              <ShieldAlert className="w-4 h-4" />
              Spy: Guess Location
            </Button>
          )}
        </div>
      </div>
    );
  }

  // ====================== PHASE 3: ACCUSATION VOTING ======================
  if (session.phase === "voting") {
    const isLocalSecret = session.mode === "local" && localVoteMode === "secret";
    const nextLocalVoterId = isLocalSecret
      ? state.playerOrder.find((id) => !state.votedPlayerIds.includes(id))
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
          <div className="space-y-1">
            <p className="text-xs font-mono uppercase text-brass">
              Ballot {state.votedPlayerIds.length + 1}/{state.playerOrder.length}
            </p>
            <h2 className="font-display text-2xl font-bold">
              Pass to {nextLocalVoter.nickname}
            </h2>
            <p className="text-sm text-ink-secondary">
              Cast your private accusation for the Spy.
            </p>
          </div>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => setLocalSecretVoterReady(true)}
          >
            Open Ballot
          </Button>
        </div>
      );
    }

    const activeVoterId = isLocalSecret ? nextLocalVoter?.id : session.me?.id;
    const myAlreadyVoted = Boolean(
      session.mode === "online" &&
        session.me &&
        state.votedPlayerIds.includes(session.me.id)
    );

    return (
      <div className="h-full flex flex-col max-w-2xl mx-auto w-full px-3 sm:px-4 py-3 gap-3">
        <div className="surface-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div>
            <p className="text-xs font-mono uppercase text-crimson font-semibold">
              Emergency Accusation
            </p>
            <h2 className="font-display text-xl font-bold">Who is the Spy?</h2>
          </div>

          {session.mode === "local" ? (
            <div className="flex rounded-xl bg-table-inset p-1 border border-white/8">
              <button
                type="button"
                onClick={() => {
                  setLocalVoteMode("group");
                  setSelectedSuspectId(null);
                }}
                className={cn(
                  "min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer",
                  localVoteMode === "group" ? "bg-brass text-[#12161D]" : "text-ink-secondary"
                )}
              >
                Group Vote
              </button>
              <button
                type="button"
                onClick={() => {
                  setLocalVoteMode("secret");
                  setSelectedSuspectId(null);
                  setLocalSecretVoterReady(false);
                }}
                className={cn(
                  "min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer",
                  localVoteMode === "secret" ? "bg-brass text-[#12161D]" : "text-ink-secondary"
                )}
              >
                Secret Pass
              </button>
            </div>
          ) : (
            <span className="font-mono text-xs px-3 py-1.5 rounded-xl bg-table-elevated text-ink-secondary">
              {state.votedPlayerIds.length}/{state.playerOrder.length} Voted
            </span>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start">
          {orderedPlayers.map((p) => {
            const isSelf =
              (session.mode === "online" || isLocalSecret) && p.id === activeVoterId;
            const selected = selectedSuspectId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={isSelf || myAlreadyVoted || session.isBusy}
                onClick={() => {
                  soundFx.play("tap");
                  setSelectedSuspectId(p.id);
                }}
                className={cn(
                  "surface-card min-h-[64px] p-3.5 rounded-2xl flex items-center justify-between gap-3 text-left cursor-pointer disabled:opacity-45",
                  selected && "ring-2 ring-crimson bg-crimson/10"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarBadge avatar={p.avatar} color={p.color} size="md" />
                  <span className="font-semibold text-sm text-ink-primary truncate">
                    {p.nickname} {isSelf ? "(You)" : ""}
                  </span>
                </div>
                {selected && <Check className="w-5 h-5 text-crimson shrink-0" />}
              </button>
            );
          })}
        </div>

        <div className="shrink-0 surface-card rounded-2xl p-3 flex gap-2">
          {myAlreadyVoted ? (
            <p className="w-full text-center text-sm text-ink-secondary py-2">
              Ballot locked — waiting for the table...
            </p>
          ) : (
            <Button
              variant="danger"
              size="lg"
              disabled={!selectedSuspectId || session.isBusy}
              onClick={() => {
                if (!selectedSuspectId) return;
                soundFx.play("voteLock");
                if (session.mode === "local" && localVoteMode === "group") {
                  void session.dispatch({
                    type: "GROUP_ACCUSE",
                    payload: { targetId: selectedSuspectId },
                  });
                } else {
                  void session.dispatch({
                    type: "CAST_VOTE",
                    payload: {
                      voterId: activeVoterId,
                      targetId: selectedSuspectId,
                    },
                  });
                }
                setSelectedSuspectId(null);
                setLocalSecretVoterReady(false);
              }}
              className="flex-1"
            >
              Confirm Accusation
            </Button>
          )}
          {session.mode === "online" && session.isHost && state.votedPlayerIds.length > 0 && (
            <Button
              variant="secondary"
              size="lg"
              onClick={() => void session.dispatch({ type: "FORCE_RESOLVE_VOTE" })}
            >
              Tally
            </Button>
          )}
        </div>
      </div>
    );
  }

  // ====================== PHASE 4: SPY FINAL LOCATION GUESS ======================
  const accused = state.accusedPlayerId ? playerMap.get(state.accusedPlayerId) : null;
  const canSpyPick =
    session.mode === "local" ||
    session.me?.id === state.accusedPlayerId ||
    session.isHost;

  return (
    <div className="h-full flex flex-col max-w-3xl mx-auto w-full px-3 sm:px-4 py-3 gap-3">
      <div className="surface-card rounded-2xl p-4 text-center space-y-1 shrink-0">
        <p className="font-mono text-xs uppercase text-crimson font-semibold">
          Spy&apos;s Final Deduction
        </p>
        <h2 className="font-display text-xl sm:text-2xl font-bold">
          {accused?.nickname ?? "The Spy"}, Pick the Secret Location!
        </h2>
        <p className="text-xs text-ink-secondary">
          Guess right to steal the victory from the locals.
        </p>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 content-start">
        {state.allLocations.map((loc) => {
          const selected = selectedGuessLocation === loc;
          return (
            <button
              key={loc}
              type="button"
              disabled={!canSpyPick || session.isBusy}
              onClick={() => {
                soundFx.play("tap");
                setSelectedGuessLocation(loc);
              }}
              className={cn(
                "min-h-[48px] px-3 py-2 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50",
                selected
                  ? "bg-brass text-[#12161D] border-brass"
                  : "bg-table-elevated border-white/10 text-ink-primary hover:bg-table-hover"
              )}
            >
              {loc}
            </button>
          );
        })}
      </div>

      <div className="shrink-0 surface-card rounded-2xl p-3">
        {canSpyPick ? (
          <Button
            variant="primary"
            size="lg"
            disabled={!selectedGuessLocation || session.isBusy}
            onClick={() => {
              if (!selectedGuessLocation) return;
              soundFx.play("voteLock");
              void session.dispatch({
                type: "SPY_GUESS_LOCATION",
                payload: { location: selectedGuessLocation },
              });
              setSelectedGuessLocation(null);
            }}
            className="w-full"
          >
            Lock Location Guess{selectedGuessLocation ? `: ${selectedGuessLocation}` : ""}
          </Button>
        ) : (
          <p className="text-center text-sm text-ink-secondary py-2">
            Waiting for {accused?.nickname ?? "the Spy"} to choose a location...
          </p>
        )}
      </div>
    </div>
  );
}
