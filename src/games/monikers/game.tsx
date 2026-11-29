"use client";

import {
  Check,
  Flame,
  Play,
  SkipForward,
  Sparkles,
  Square,
  Theater,
  Users,
} from "lucide-react";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { CountdownPill } from "@/components/ui/countdown-pill";
import { DealtCard } from "@/components/ui/dealt-card";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { cn } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import type { MonikersPrivateState, MonikersPublicState } from "./engine";

const ROUND_INFO = {
  1: {
    en: "Round 1: Describe",
    id: "Ronde 1: Deskripsi Bebas",
    descEn: "Say anything except the card title or spelling it out!",
    descId: "Jelaskan dengan bebas tanpa menyebut kata di judul kartu!",
  },
  2: {
    en: "Round 2: One Word",
    id: "Ronde 2: Satu Kata Saja",
    descEn: "Same cards! Say ONLY ONE single word per card.",
    descId: "Kartu yang sama! Ucapkan HANYA SATU kata per kartu.",
  },
  3: {
    en: "Round 3: Charades",
    id: "Ronde 3: Pantomim",
    descEn: "Pure silent acting & gestures — zero words allowed!",
    descId: "Peragakan tanpa suara sama sekali — hanya gerakan!",
  },
} as const;

export default function MonikersGame({ session }: GameComponentProps) {
  const { locale } = useSettings();
  const isId = locale === "id";
  const state = session.publicState as MonikersPublicState | null;
  const myOnlineSecret = session.myPrivateState as MonikersPrivateState | null;

  if (!state) return null;

  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("monikers")}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const activeGiver = playerMap.get(state.activeClueGiverId);
  const roundMeta = ROUND_INFO[state.round];

  const mySecret: MonikersPrivateState | null =
    session.mode === "local"
      ? ((session.getLocalPrivateState(state.activeClueGiverId) as MonikersPrivateState | null))
      : myOnlineSecret;

  const canControlTurn =
    !session.isBusy &&
    (session.mode === "local" ||
      session.me?.id === state.activeClueGiverId ||
      session.isHost);

  const isCrimsonTurn = state.activeTeam === "crimson";

  // ====================== ROUND RECAP ======================
  if (session.phase === "round_recap") {
    const nextMeta = ROUND_INFO[Math.min(3, state.round + 1) as 1 | 2 | 3];
    return (
      <div className="h-full overflow-y-auto flex items-center justify-center px-4 py-6">
        <div className="surface-card max-w-md w-full rounded-3xl p-6 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-brass/20 text-brass flex items-center justify-center">
            <Theater className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <p className="font-mono text-xs uppercase text-brass font-bold">
              {isId ? `Ronde ${state.round} Selesai!` : `Round ${state.round} Cleared!`}
            </p>
            <h2 className="font-display text-2xl font-bold text-ink-primary">
              {isId ? nextMeta.id : nextMeta.en}
            </h2>
            <p className="text-sm text-ink-secondary">
              {isId ? nextMeta.descId : nextMeta.descEn}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-crimson/15 border border-crimson/35 p-3">
              <p className="text-[11px] font-mono uppercase text-crimson font-bold">
                {isId ? "Tim Merah" : "Crimson"}
              </p>
              <p className="font-mono text-3xl font-extrabold text-ink-primary">
                {state.teamScores.crimson}
              </p>
            </div>
            <div className="rounded-2xl bg-cobalt/15 border border-cobalt/35 p-3">
              <p className="text-[11px] font-mono uppercase text-cobalt font-bold">
                {isId ? "Tim Biru" : "Cobalt"}
              </p>
              <p className="font-mono text-3xl font-extrabold text-ink-primary">
                {state.teamScores.cobalt}
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            size="lg"
            disabled={session.isBusy}
            onClick={() => {
              soundFx.play("cardDeal");
              void session.dispatch({ type: "START_NEXT_ROUND" });
            }}
            className="w-full"
          >
            <Play className="w-4 h-4" />
            {isId ? `Mulai ${nextMeta.id}` : `Begin ${nextMeta.en}`}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col max-w-3xl mx-auto w-full px-3 sm:px-4 py-2.5 gap-2.5">
      {/* Top Team Scoreboard + Round Rule */}
      <div className="surface-card rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "px-3 py-1.5 rounded-xl font-mono text-xs sm:text-sm font-bold",
              isCrimsonTurn
                ? "bg-crimson text-white"
                : "bg-crimson/15 text-crimson"
            )}
          >
            {isId ? "MERAH" : "CRIMSON"} {state.teamScores.crimson}
          </span>
          <span
            className={cn(
              "px-3 py-1.5 rounded-xl font-mono text-xs sm:text-sm font-bold",
              !isCrimsonTurn
                ? "bg-cobalt text-white"
                : "bg-cobalt/15 text-cobalt"
            )}
          >
            {isId ? "BIRU" : "COBALT"} {state.teamScores.cobalt}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-brass/18 text-brass font-mono text-xs font-bold">
            {isId ? roundMeta.id : roundMeta.en}
          </span>
          <span className="font-mono text-xs text-ink-secondary">
            {state.remainingCount}/{state.deckSize} 🃏
          </span>
        </div>
      </div>

      {/* Main Stage */}
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 overflow-y-auto py-2">
        {session.phase === "ready_turn" ? (
          <div className="surface-card rounded-3xl p-6 max-w-md w-full text-center space-y-5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-table-elevated border border-white/10 text-xs font-semibold text-brass">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isId ? roundMeta.descId : roundMeta.descEn}</span>
            </div>

            {activeGiver && (
              <div className="flex flex-col items-center gap-2">
                <AvatarBadge
                  avatar={activeGiver.avatar}
                  color={isCrimsonTurn ? "#E05252" : "#4A90E2"}
                  size="lg"
                  isActiveTurn
                />
                <h2 className="font-display text-2xl font-bold text-ink-primary">
                  {activeGiver.nickname}
                </h2>
                <p className="text-xs text-ink-secondary">
                  {isId
                    ? `Giliran pemberi petunjuk untuk ${isCrimsonTurn ? "Tim Merah" : "Tim Biru"}! Hanya ${activeGiver.nickname} yang melihat layar.`
                    : `Clue-giver for ${isCrimsonTurn ? "Crimson" : "Cobalt"} Team! Hold screen away from teammates.`}
                </p>
              </div>
            )}

            <div className="surface-inset rounded-xl p-2.5 text-xs text-ink-secondary">
              {state.lastTurnSummary}
            </div>

            <div className="flex items-center justify-center gap-2 text-xs text-ink-muted">
              <Users className="w-3.5 h-3.5" />
              <span>
                {state.rosters[state.activeTeam]
                  .map((id) => playerMap.get(id)?.nickname)
                  .filter(Boolean)
                  .join(" • ")}
              </span>
            </div>

            <Button
              variant="primary"
              size="lg"
              disabled={!canControlTurn}
              onClick={() => {
                soundFx.play("turnAlert");
                void session.dispatch({ type: "START_TURN" });
              }}
              className="w-full"
            >
              <Play className="w-5 h-5" />
              {canControlTurn
                ? isId
                  ? "Mulai Giliran!"
                  : "Start Turn Timer!"
                : isId
                  ? `Menunggu ${activeGiver?.nickname}...`
                  : `Waiting for ${activeGiver?.nickname}...`}
            </Button>
          </div>
        ) : (
          /* ACTIVE TURN STAGE */
          <div className="w-full max-w-md space-y-4">
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                {activeGiver && (
                  <AvatarBadge
                    avatar={activeGiver.avatar}
                    color={isCrimsonTurn ? "#E05252" : "#4A90E2"}
                    size="sm"
                    isActiveTurn
                  />
                )}
                <div>
                  <p className="text-xs font-semibold text-ink-primary">
                    {activeGiver?.nickname}
                  </p>
                  <p className="text-[11px] font-mono text-emerald font-bold">
                    +{state.turnPointsEarned} {isId ? "poin giliran ini" : "pts this turn"}
                  </p>
                </div>
              </div>
              <CountdownPill
                endsAt={state.turnEndsAt}
                onExpire={() => {
                  if (canControlTurn) {
                    soundFx.play("timerTick");
                    void session.dispatch({ type: "END_TURN" });
                  }
                }}
              />
            </div>

            {mySecret?.activeCard ? (
              <DealtCard
                key={mySecret.activeCard.id}
                className="surface-card rounded-3xl p-6 border-2 border-brass/60 text-center space-y-4 min-h-[240px] flex flex-col justify-between shadow-2xl"
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="px-2.5 py-0.5 rounded-md bg-white/8 text-ink-secondary uppercase">
                    {mySecret.activeCard.category}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md bg-brass/20 text-brass font-bold">
                    +{mySecret.activeCard.points} {isId ? "POIN" : "PTS"}
                  </span>
                </div>

                <div className="space-y-2 py-2">
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-ink-primary leading-tight">
                    {isId ? mySecret.activeCard.titleId : mySecret.activeCard.title}
                  </h2>
                  <p className="text-sm text-ink-secondary leading-relaxed">
                    {isId ? mySecret.activeCard.hintId : mySecret.activeCard.hint}
                  </p>
                </div>

                <div className="text-[11px] font-mono uppercase text-brass/90">
                  {isId ? roundMeta.descId : roundMeta.descEn}
                </div>
              </DealtCard>
            ) : (
              <div className="surface-card rounded-3xl p-8 text-center space-y-3">
                <Flame className="w-10 h-10 text-brass mx-auto" />
                <h3 className="font-display text-xl font-bold text-ink-primary">
                  {isId ? "Tebak Petunjuknya!" : "Shout Out Your Guesses!"}
                </h3>
                <p className="text-sm text-ink-secondary">
                  {activeGiver?.nickname}{" "}
                  {isId
                    ? "sedang melihat kartu rahasia — dengarkan atau perhatikan gerakannya!"
                    : "is viewing the active card — listen closely and guess fast!"}
                </p>
              </div>
            )}

            {/* Big Thumb-Friendly Action Buttons */}
            {canControlTurn && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    variant="secondary"
                    size="lg"
                    disabled={session.isBusy}
                    onClick={() => {
                      soundFx.play("tap");
                      void session.dispatch({ type: "SKIP_CARD" });
                    }}
                    className="min-h-[54px]"
                  >
                    <SkipForward className="w-5 h-5" />
                    {isId ? "Lewati" : "Skip"}
                  </Button>
                  <Button
                    variant="emerald"
                    size="lg"
                    disabled={session.isBusy}
                    onClick={() => {
                      soundFx.play("cardDeal");
                      void session.dispatch({ type: "MARK_CORRECT" });
                    }}
                    className="min-h-[54px]"
                  >
                    <Check className="w-5 h-5" />
                    {isId ? "Benar!" : "Got It!"}
                  </Button>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-ink-muted"
                  onClick={() => {
                    soundFx.play("voteLock");
                    void session.dispatch({ type: "END_TURN" });
                  }}
                >
                  <Square className="w-3.5 h-3.5" />
                  {isId ? "Akhiri Giliran" : "End Turn Early"}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
