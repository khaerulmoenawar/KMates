"use client";

import { useState, type FormEvent } from "react";
import { motion } from "motion/react";
import {
  Crown,
  Eye,
  EyeOff,
  Play,
  Send,
  Shuffle,
  Skull,
  SkipForward,
  Users,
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
import type {
  CodenamesCardRole,
  CodenamesPrivateState,
  CodenamesPublicState,
  CodenamesTeam,
} from "./engine";

function getRoleStyles(role: CodenamesCardRole): {
  bg: string;
  border: string;
  text: string;
  label: string;
} {
  switch (role) {
    case "red":
      return {
        bg: "bg-[#B83B3B]",
        border: "border-[#E05252]",
        text: "text-white",
        label: "RED",
      };
    case "blue":
      return {
        bg: "bg-[#2C64A8]",
        border: "border-[#4A90E2]",
        text: "text-white",
        label: "BLUE",
      };
    case "assassin":
      return {
        bg: "bg-[#111419]",
        border: "border-brass",
        text: "text-brass",
        label: "ASSASSIN",
      };
    default:
      return {
        bg: "bg-[#3C3A34]",
        border: "border-[#6A655A]",
        text: "text-[#E6E0D3]",
        label: "BYSTANDER",
      };
  }
}

export default function CodenamesGame({ session }: GameComponentProps) {
  const { liteMode } = useSettings();
  const state = session.publicState as CodenamesPublicState | null;
  const mySecret = session.myPrivateState as CodenamesPrivateState | null;

  const [showOnlineSpyOverlay, setShowOnlineSpyOverlay] = useState(true);
  const [localSpyPeekOpen, setLocalSpyPeekOpen] = useState(false);
  const [clueWord, setClueWord] = useState("");
  const [clueCount, setClueCount] = useState<number>(2);

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const activeTeam: CodenamesTeam = state.currentTeam;
  const activeSpymasterId = state.spymasters[activeTeam];
  const activeSpymaster = activeSpymasterId ? playerMap.get(activeSpymasterId) : null;

  // ====================== GAME OVER ======================
  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("codenames")}
          onReturnToLobby={() => void session.returnToLobby()}
          extraContent={
            <div className="surface-card rounded-2xl p-4 space-y-2.5">
              <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink-secondary">
                Full Board Keycard
              </h3>
              <div className="grid grid-cols-5 gap-1.5">
                {state.cards.map((card) => {
                  const role = card.revealedRole ?? "neutral";
                  const style = getRoleStyles(role);
                  return (
                    <div
                      key={card.index}
                      className={cn(
                        "rounded-lg px-1.5 py-2 text-center border text-[10px] sm:text-xs font-bold truncate",
                        style.bg,
                        style.border,
                        style.text,
                        !card.revealed && "opacity-75"
                      )}
                    >
                      {card.word}
                    </div>
                  );
                })}
              </div>
            </div>
          }
        />
      </div>
    );
  }

  // ====================== PHASE 1: TEAM & SPYMASTER SETUP ======================
  if (session.phase === "setup_teams") {
    const redPlayers = session.players.filter((p) => state.teams[p.id] === "red");
    const bluePlayers = session.players.filter((p) => state.teams[p.id] === "blue");

    return (
      <div className="h-full overflow-y-auto px-4 py-5 max-w-3xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink-primary">
              Assemble Agencies
            </h2>
            <p className="text-sm text-ink-secondary">
              Assign Red &amp; Blue teams and tap the crown icon to pick each team&apos;s Spymaster.
            </p>
          </div>
          {(session.mode === "local" || session.isHost) && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void session.dispatch({ type: "AUTO_BALANCE" })}
            >
              <Shuffle className="w-4 h-4" />
              Auto-Balance
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(["red", "blue"] as const).map((team) => {
            const roster = team === "red" ? redPlayers : bluePlayers;
            const isRed = team === "red";
            const canJoinSelf =
              session.mode === "online" && session.me && state.teams[session.me.id] !== team;

            return (
              <div
                key={team}
                className={cn(
                  "surface-card rounded-2xl p-4 space-y-3 border-t-4",
                  isRed ? "border-t-crimson" : "border-t-cobalt"
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className={cn("w-4 h-4", isRed ? "text-crimson" : "text-cobalt")} />
                    <h3 className="font-display text-base font-bold text-ink-primary">
                      {isRed ? "Red Team" : "Blue Team"} ({roster.length})
                    </h3>
                  </div>
                  {canJoinSelf && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        void session.dispatch({
                          type: "SET_TEAM",
                          payload: { team },
                        })
                      }
                    >
                      Join {isRed ? "Red" : "Blue"}
                    </Button>
                  )}
                </div>

                <div className="space-y-2">
                  {roster.length === 0 && (
                    <p className="text-xs text-ink-muted py-3 text-center">
                      No agents assigned yet
                    </p>
                  )}
                  {roster.map((player) => {
                    const isSpy = state.spymasters[team] === player.id;
                    const canManage =
                      session.mode === "local" ||
                      session.isHost ||
                      session.me?.id === player.id;

                    return (
                      <div
                        key={player.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-table-elevated/70 border border-white/6"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AvatarBadge
                            avatar={player.avatar}
                            color={player.color}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink-primary truncate">
                              {player.nickname}
                            </p>
                            <p className="text-[11px] text-ink-secondary">
                              {isSpy ? "Spymaster" : "Field Operative"}
                            </p>
                          </div>
                        </div>
                        {canManage && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                soundFx.play("tap");
                                void session.dispatch({
                                  type: "SET_SPYMASTER",
                                  payload: { playerId: player.id, team },
                                });
                              }}
                              title="Make Spymaster"
                              className={cn(
                                "min-h-[40px] min-w-[40px] px-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors",
                                isSpy
                                  ? "bg-brass text-[#12161D]"
                                  : "bg-white/6 text-ink-secondary hover:text-ink-primary"
                              )}
                            >
                              <Crown className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Spy</span>
                            </button>
                            {(session.mode === "local" || session.isHost) && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundFx.play("tap");
                                  void session.dispatch({
                                    type: "SET_TEAM",
                                    payload: {
                                      playerId: player.id,
                                      team: isRed ? "blue" : "red",
                                    },
                                  });
                                }}
                                className="min-h-[40px] px-2.5 rounded-lg bg-white/6 hover:bg-white/12 text-xs text-ink-secondary cursor-pointer"
                              >
                                Swap
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {(session.mode === "local" || session.isHost) && (
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            disabled={session.isBusy}
            onClick={() => {
              soundFx.play("cardDeal");
              void session.dispatch({ type: "BEGIN_MATCH" });
            }}
          >
            <Play className="w-4 h-4" />
            Deal 5×5 Codenames Grid
          </Button>
        )}
      </div>
    );
  }

  // ====================== LOCAL SPYMASTER KEYCARD PRIVACY SHIELD ======================
  if (session.mode === "local" && localSpyPeekOpen && activeSpymaster) {
    const spySecret = session.getLocalPrivateState(
      activeSpymaster.id
    ) as CodenamesPrivateState | null;

    return (
      <div className="h-full overflow-y-auto flex items-center justify-center">
        <PrivacyShield
          player={activeSpymaster}
          subtitle={`${activeTeam === "red" ? "Red" : "Blue"} Spymaster only — hold to view the secret 5×5 keycard.`}
          confirmLabel="Hide Keycard & Return to Board"
          onConfirm={() => setLocalSpyPeekOpen(false)}
          renderSecret={() => (
            <div className="space-y-3">
              <p className="text-xs font-mono uppercase text-ink-secondary">
                {activeTeam === "red" ? "RED" : "BLUE"} SPYMASTER KEYCARD
              </p>
              <div className="grid grid-cols-5 gap-1.5">
                {state.cards.map((card, idx) => {
                  const role = spySecret?.keycard?.[idx] ?? "neutral";
                  const style = getRoleStyles(role);
                  return (
                    <div
                      key={card.index}
                      className={cn(
                        "rounded-md px-1 py-1.5 text-[9px] sm:text-[10px] font-bold truncate border",
                        style.bg,
                        style.border,
                        style.text,
                        card.revealed && "opacity-30 line-through"
                      )}
                    >
                      {card.word}
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-center gap-3 text-[10px] font-mono text-ink-secondary">
                <span className="inline-flex items-center gap-1 text-crimson">
                  <span className="w-2 h-2 rounded-xs bg-crimson inline-block" />
                  Red
                </span>
                <span className="inline-flex items-center gap-1 text-cobalt">
                  <span className="w-2 h-2 rounded-xs bg-cobalt inline-block" />
                  Blue
                </span>
                <span className="inline-flex items-center gap-1 text-ink-muted">
                  <span className="w-2 h-2 rounded-xs bg-ink-muted inline-block" />
                  Neutral
                </span>
                <span className="inline-flex items-center gap-1 text-brass">
                  <Skull className="w-3 h-3" />
                  Assassin
                </span>
              </div>
            </div>
          )}
        />
      </div>
    );
  }

  // ====================== MAIN 5x5 GAME BOARD ======================
  const isOnlineSpymaster =
    session.mode === "online" && Boolean(mySecret?.isSpymaster && mySecret?.keycard);
  const canGiveClue =
    session.phase === "spymaster_clue" &&
    (session.mode === "local" ||
      (session.me?.id === activeSpymasterId && Boolean(activeSpymasterId)) ||
      session.isHost);

  const canTapCards =
    session.phase === "operative_guess" &&
    (session.mode === "local" ||
      (session.me &&
        state.teams[session.me.id] === activeTeam &&
        session.me.id !== activeSpymasterId) ||
      session.players.length <= 3);

  const handleClueSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!clueWord.trim()) return;
    soundFx.play("turnAlert");
    void session.dispatch({
      type: "GIVE_CLUE",
      payload: { word: clueWord.trim(), count: clueCount },
    });
    setClueWord("");
  };

  return (
    <div className="h-full flex flex-col max-w-5xl mx-auto w-full px-2.5 sm:px-4 py-2.5 gap-2.5">
      {/* Top Score & Active Clue Strip */}
      <div className="surface-card rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "px-3 py-1.5 rounded-xl font-mono text-xs sm:text-sm font-bold flex items-center gap-1.5",
              activeTeam === "red"
                ? "bg-crimson text-white"
                : "bg-crimson/15 text-crimson"
            )}
          >
            <span>RED</span>
            <span>{state.remaining.red}</span>
          </div>
          <div
            className={cn(
              "px-3 py-1.5 rounded-xl font-mono text-xs sm:text-sm font-bold flex items-center gap-1.5",
              activeTeam === "blue"
                ? "bg-cobalt text-white"
                : "bg-cobalt/15 text-cobalt"
            )}
          >
            <span>BLUE</span>
            <span>{state.remaining.blue}</span>
          </div>
        </div>

        {/* Active Clue Pill */}
        <div className="flex items-center gap-2 min-w-0">
          {state.currentClue ? (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-table-elevated border border-white/12">
              <span className="font-display text-sm sm:text-base font-bold tracking-wide text-brass">
                {state.currentClue.word}
              </span>
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-white/10 text-ink-primary">
                {state.currentClue.count === 0 ? "∞" : state.currentClue.count}
              </span>
              <span className="text-[11px] text-ink-secondary hidden sm:inline">
                ({state.guessesRemaining} left)
              </span>
            </div>
          ) : (
            <span className="text-xs sm:text-sm text-ink-secondary truncate">
              {activeSpymaster?.nickname ?? "Spymaster"} is crafting a clue...
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isOnlineSpymaster && (
            <button
              type="button"
              onClick={() => setShowOnlineSpyOverlay((v) => !v)}
              className="min-h-[38px] px-2.5 rounded-xl bg-table-elevated border border-white/10 text-xs font-semibold text-brass inline-flex items-center gap-1.5 cursor-pointer"
            >
              {showOnlineSpyOverlay ? (
                <Eye className="w-3.5 h-3.5" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" />
              )}
              <span>Keycard</span>
            </button>
          )}
          <CountdownPill endsAt={state.turnEndsAt} />
        </div>
      </div>

      {/* Status Notice */}
      {state.notice && (
        <div className="px-3 py-1.5 rounded-xl bg-table-elevated/50 border border-white/6 text-xs text-ink-secondary text-center shrink-0">
          {state.notice}
        </div>
      )}

      {/* 5x5 Word Grid with GPU-Safe 3D Card Flips & Wrong-Guess Shake */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <ShakeBox
          triggerKey={
            state.notice && /wrong|bystander|enemy|opponent|ended|assassin/i.test(state.notice)
              ? state.cards.filter((c) => c.revealed).length
              : 0
          }
          className="w-full h-full max-h-[540px] grid grid-cols-5 grid-rows-5 gap-1.5 sm:gap-2.5"
        >
          {state.cards.map((card) => {
            const spyHintRole =
              isOnlineSpymaster && showOnlineSpyOverlay
                ? mySecret?.keycard?.[card.index] ?? null
                : null;
            const revealedStyle = card.revealedRole
              ? getRoleStyles(card.revealedRole)
              : null;

            return (
              <button
                key={card.index}
                type="button"
                disabled={card.revealed || !canTapCards || session.isBusy}
                onClick={() => {
                  soundFx.play("cardFlip");
                  session.broadcastAnimationCue({
                    type: "card_flip",
                    actorId: session.me?.id,
                    meta: { cardIndex: card.index },
                  });
                  void session.dispatch({
                    type: "REVEAL_CARD",
                    payload: { cardIndex: card.index },
                  });
                }}
                className="perspective-1000 relative w-full h-full min-h-[52px] cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-brass rounded-xl"
              >
                <motion.div
                  animate={{ rotateY: card.revealed ? 180 : 0 }}
                  transition={
                    liteMode
                      ? { duration: 0.08 }
                      : { type: "spring", stiffness: 260, damping: 24 }
                  }
                  className="preserve-3d relative w-full h-full"
                >
                  {/* Unrevealed Front */}
                  <div
                    className={cn(
                      "backface-hidden absolute inset-0 rounded-xl border flex flex-col items-center justify-center p-1 sm:p-2 transition-colors",
                      "bg-[#1B222D] border-white/12 hover:bg-[#222B39]",
                      canTapCards && "hover:border-brass/60"
                    )}
                  >
                    {/* Spymaster-only color strip (never exists in operatives' browser state) */}
                    {spyHintRole && (
                      <span
                        className={cn(
                          "absolute top-1 left-1 right-1 h-1.5 rounded-full",
                          spyHintRole === "red" && "bg-crimson",
                          spyHintRole === "blue" && "bg-cobalt",
                          spyHintRole === "neutral" && "bg-[#7A7466]",
                          spyHintRole === "assassin" && "bg-brass"
                        )}
                      />
                    )}
                    <span className="font-display text-[10px] sm:text-xs md:text-sm font-bold tracking-wide text-ink-primary uppercase text-center leading-tight break-words">
                      {card.word}
                    </span>
                  </div>

                  {/* Revealed Back */}
                  <div
                    className={cn(
                      "backface-hidden rotate-y-180 absolute inset-0 rounded-xl border-2 flex flex-col items-center justify-center p-1 sm:p-2 gap-0.5",
                      revealedStyle?.bg ?? "bg-table-elevated",
                      revealedStyle?.border ?? "border-white/15",
                      revealedStyle?.text ?? "text-ink-primary"
                    )}
                  >
                    {card.revealedRole === "assassin" && (
                      <Skull className="w-4 h-4 text-brass shrink-0" />
                    )}
                    <span className="font-display text-[10px] sm:text-xs font-bold uppercase tracking-wide text-center leading-tight opacity-95">
                      {card.word}
                    </span>
                    <span className="text-[8px] sm:text-[10px] font-mono opacity-80 hidden sm:block">
                      {revealedStyle?.label}
                    </span>
                  </div>
                </motion.div>
              </button>
            );
          })}
        </ShakeBox>
      </div>

      {/* Bottom Thumb-Friendly Action Dock */}
      <div className="shrink-0 surface-card rounded-2xl p-3">
        {session.phase === "spymaster_clue" ? (
          canGiveClue ? (
            <form onSubmit={handleClueSubmit} className="flex flex-wrap items-center gap-2">
              {session.mode === "local" && activeSpymaster && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setLocalSpyPeekOpen(true)}
                >
                  <Eye className="w-4 h-4 text-brass" />
                  <span>Spymaster Peek</span>
                </Button>
              )}
              <input
                type="text"
                value={clueWord}
                onChange={(e) => setClueWord(e.target.value.replace(/\s+/g, ""))}
                maxLength={24}
                placeholder={`${activeTeam === "red" ? "Red" : "Blue"} 1-word clue...`}
                className="flex-1 min-w-[140px] min-h-[46px] px-3.5 rounded-xl bg-table-base border border-white/12 text-sm font-semibold uppercase text-ink-primary placeholder:normal-case placeholder:text-ink-muted focus:outline-none focus:border-brass"
              />
              <select
                aria-label="Clue word count"
                value={clueCount}
                onChange={(e) => setClueCount(Number(e.target.value))}
                className="min-h-[46px] px-3 rounded-xl bg-table-base border border-white/12 text-sm font-mono font-bold text-ink-primary focus:outline-none focus:border-brass"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? "∞" : n}
                  </option>
                ))}
              </select>
              <Button
                type="submit"
                variant="primary"
                disabled={!clueWord.trim() || session.isBusy}
              >
                <Send className="w-4 h-4" />
                Send Clue
              </Button>
            </form>
          ) : (
            <p className="text-center text-sm text-ink-secondary py-2">
              Waiting for{" "}
              <span className="font-semibold text-ink-primary">
                {activeSpymaster?.nickname ?? "Spymaster"}
              </span>{" "}
              to submit a clue...
            </p>
          )
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm text-ink-secondary">
              {canTapCards
                ? `Tap any unrevealed card above (${state.guessesRemaining} guess${state.guessesRemaining === 1 ? "" : "es"} left).`
                : `Watch ${activeTeam === "red" ? "Red" : "Blue"} operatives make their picks...`}
            </p>
            {(canTapCards || session.isHost) && (
              <Button
                variant="secondary"
                size="sm"
                disabled={session.isBusy}
                onClick={() => void session.dispatch({ type: "END_GUESSING" })}
              >
                <SkipForward className="w-4 h-4" />
                End Turn
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
