"use client";

import { useState } from "react";
import {
  Bot,
  Crown,
  Eye,
  Heart,
  Layers,
  Shield,
  ShieldCheck,
  Sparkles,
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
import {
  LOVE_LETTER_CARDS,
  mustPlayCountess,
  type LoveLetterCardId,
  type LoveLetterPrivateState,
  type LoveLetterPublicState,
} from "./engine";

export default function LoveLetterGame({ session }: GameComponentProps) {
  const { locale } = useSettings();
  const state = session.publicState as LoveLetterPublicState | null;
  const myOnlineSecret = session.myPrivateState as LoveLetterPrivateState | null;

  const isId = locale === "id";

  const [selectedCard, setSelectedCard] = useState<LoveLetterCardId | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);
  const [selectedGuessRank, setSelectedGuessRank] = useState<LoveLetterCardId>(8);
  const [unlockedTurnKey, setUnlockedTurnKey] = useState<string | null>(null);

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const activeId = state.turnOrder[state.currentTurnIndex];
  const activePlayer = playerMap.get(activeId);
  const turnKey = `${state.round}_${state.currentTurnIndex}_${state.deckCount}`;

  // ====================== GAME OVER ======================
  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("love-letter")}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  // ====================== ROUND RESULT ======================
  if (session.phase === "round_result") {
    const winner = state.roundWinnerId ? playerMap.get(state.roundWinnerId) : null;
    return (
      <div className="h-full overflow-y-auto flex items-center justify-center px-4 py-6">
        <div className="surface-card max-w-md w-full rounded-3xl p-6 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-brass/20 text-brass flex items-center justify-center">
            <Crown className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <p className="font-mono text-xs uppercase text-brass">
              {isId ? `Ronde ${state.round} Selesai` : `Round ${state.round} Complete`}
            </p>
            <h2 className="font-display text-2xl font-bold">
              {winner?.nickname}{" "}
              {isId ? "Meraih Token Favor!" : "Claims a Favor Token!"}
            </h2>
            <p className="text-xs text-ink-secondary pt-1">{state.lastActionText}</p>
          </div>

          {state.roundRevealHands && (
            <div className="space-y-2 text-left">
              {Object.entries(state.roundRevealHands).map(([pid, cid]) => {
                const p = playerMap.get(pid);
                const meta = LOVE_LETTER_CARDS[cid];
                return (
                  <div
                    key={pid}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-table-elevated/70 border border-white/8 text-xs"
                  >
                    <span className="font-semibold text-ink-primary">{p?.nickname}</span>
                    <span className="font-mono font-bold text-brass">
                      {isId ? meta.nameId : meta.name} ({cid})
                    </span>
                  </div>
                );
              })}
            </div>
          )}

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
            {isId ? "Bagikan Ronde Berikutnya" : "Deal Next Round"}
          </Button>
        </div>
      </div>
    );
  }

  // ====================== LOCAL PASS-THE-DEVICE GATE ======================
  if (
    session.mode === "local" &&
    activePlayer &&
    !activePlayer.isBot &&
    unlockedTurnKey !== turnKey
  ) {
    return (
      <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-table-elevated border border-white/10 text-xs text-ink-secondary">
          <ShieldCheck className="w-3.5 h-3.5 text-brass" />
          <span>{isId ? "Giliran Kartu Rahasia" : "Secret Hand Turn"}</span>
        </div>
        <AvatarBadge avatar={activePlayer.avatar} color={activePlayer.color} size="lg" />
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold">
            {isId ? "Berikan perangkat ke" : "Pass the device to"}{" "}
            <span style={{ color: activePlayer.color }}>{activePlayer.nickname}</span>
          </h2>
          <p className="text-sm text-ink-secondary">{state.lastActionText}</p>
        </div>
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() => {
            soundFx.play("cardFlip");
            setUnlockedTurnKey(turnKey);
            setSelectedCard(null);
            setSelectedTarget(null);
          }}
        >
          {isId
            ? `Saya ${activePlayer.nickname} — Lihat Kartuku`
            : `I'm ${activePlayer.nickname} — View My Hand`}
        </Button>
      </div>
    );
  }

  const activeSecret: LoveLetterPrivateState | null =
    session.mode === "local"
      ? ((activePlayer && !activePlayer.isBot
          ? session.getLocalPrivateState(activePlayer.id)
          : null) as LoveLetterPrivateState | null)
      : myOnlineSecret;

  const hand = activeSecret?.hand ?? [];
  const countessForced = mustPlayCountess(hand);
  const canActNow =
    !activePlayer?.isBot &&
    !session.isBusy &&
    (session.mode === "local" || session.me?.id === activeId);

  const chosenMeta = selectedCard ? LOVE_LETTER_CARDS[selectedCard] : null;
  const validTargets = state.aliveIds.filter((id) => {
    if (!chosenMeta) return false;
    if (id === activeId) return chosenMeta.canTargetSelf;
    return !state.protectedIds.includes(id);
  });

  const needsTargetChoice = Boolean(chosenMeta?.needsTarget && validTargets.length > 0);
  const canPlaySelected =
    Boolean(selectedCard) &&
    canActNow &&
    (!needsTargetChoice || Boolean(selectedTarget && validTargets.includes(selectedTarget)));

  const handlePlay = () => {
    if (!selectedCard || !canPlaySelected) return;
    soundFx.play("cardFlip");
    session.broadcastAnimationCue({
      type: "card_flip",
      actorId: activeId,
      meta: { cardId: selectedCard },
    });
    void session.dispatch({
      type: "PLAY_CARD",
      payload: {
        cardId: selectedCard,
        targetId: selectedTarget ?? undefined,
        guessRank: selectedCard === 1 ? selectedGuessRank : undefined,
      },
    });
    setSelectedCard(null);
    setSelectedTarget(null);
    setUnlockedTurnKey(null);
  };

  return (
    <div className="h-full flex flex-col max-w-4xl mx-auto w-full px-3 sm:px-4 py-2.5 gap-2.5">
      {/* Top Court Header */}
      <div className="surface-card rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-brass/18 text-brass font-mono text-xs font-bold">
            {isId ? `RONDE ${state.round}` : `ROUND ${state.round}`}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-mono text-ink-secondary">
            <Layers className="w-3.5 h-3.5" />
            {state.deckCount} {isId ? "sisa" : "left"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <CountdownPill endsAt={state.turnEndsAt} />
          <span className="text-xs text-ink-secondary">
            {isId
              ? `Target: ${state.tokensToWin} Token Favor`
              : `First to ${state.tokensToWin} Favor Tokens`}
          </span>
        </div>
      </div>

      {/* Court Seats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 shrink-0">
        {state.turnOrder.map((pid) => {
          const p = playerMap.get(pid);
          if (!p) return null;
          const alive = state.aliveIds.includes(pid);
          const protectedNow = state.protectedIds.includes(pid);
          const isTurn = pid === activeId;
          const discards = state.discardsByPlayer[pid] ?? [];

          return (
            <div
              key={pid}
              className={cn(
                "surface-card rounded-2xl p-2.5 space-y-1.5 transition-colors",
                isTurn && "ring-2 ring-brass",
                !alive && "opacity-45"
              )}
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <AvatarBadge
                    avatar={p.avatar}
                    color={p.color}
                    size="xs"
                    isBot={p.isBot}
                    isActiveTurn={isTurn}
                  />
                  <span className="text-xs font-semibold text-ink-primary truncate">
                    {p.nickname}
                  </span>
                </div>
                <span className="inline-flex items-center gap-0.5 font-mono text-xs font-bold text-brass shrink-0">
                  <Heart className="w-3 h-3 fill-brass" />
                  {state.tokens[pid] ?? 0}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1 text-[10px] font-mono text-ink-muted">
                <span className="truncate">
                  {discards.length > 0
                    ? discards.map((c) => `${c}`).join(" · ")
                    : isId
                      ? "Belum buang"
                      : "No discards"}
                </span>
                {protectedNow && (
                  <span className="inline-flex items-center gap-0.5 text-emerald font-bold shrink-0">
                    <Shield className="w-3 h-3" />
                    SAFE
                  </span>
                )}
                {!alive && <span className="text-crimson font-bold">OUT</span>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Action Feed + Priest Peek Banner */}
      <div className="space-y-2 shrink-0">
        <div className="surface-inset rounded-xl px-3.5 py-2.5 text-xs text-ink-secondary flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-brass shrink-0 mt-0.5" />
          <p className="leading-snug">{state.lastActionText}</p>
        </div>

        {activeSecret?.peekedNote && (
          <div className="rounded-xl bg-emerald/15 border border-emerald/40 px-3.5 py-2 text-xs text-emerald font-semibold flex items-center gap-2">
            <Eye className="w-4 h-4 shrink-0" />
            <span>
              {isId ? "Hasil Intipan Pendeta: " : "Priest Secret Peek: "}
              {activeSecret.peekedNote}
            </span>
          </div>
        )}
      </div>

      {/* Private Hand Cards with Staggered Deck Deal & Hover/Touch Fan Lift */}
      <div className="flex-1 min-h-0 flex flex-col justify-center gap-3 overflow-y-auto">
        {activePlayer?.isBot ? (
          <div className="surface-card rounded-2xl p-6 text-center space-y-2 max-w-sm mx-auto">
            <Bot className="w-8 h-8 text-teal mx-auto" />
            <p className="text-sm font-semibold text-ink-primary">
              {activePlayer.nickname} {isId ? "sedang memilih kartu..." : "is choosing a card..."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto w-full">
            {hand.map((cid, idx) => {
              const meta = LOVE_LETTER_CARDS[cid];
              const lockedByCountess = countessForced && cid !== 7;
              const isSelected = selectedCard === cid;

              return (
                <DealtCard
                  key={`${turnKey}_${cid}_${idx}`}
                  index={idx}
                  interactive
                  selected={isSelected}
                  disabled={!canActNow || lockedByCountess}
                  onClick={() => {
                    soundFx.play("tap");
                    setSelectedCard(cid);
                    setSelectedTarget(null);
                  }}
                  className={cn(
                    "surface-card rounded-2xl p-4 text-left flex flex-col justify-between gap-2.5 min-h-[140px] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
                    isSelected && "ring-2 ring-brass bg-brass/10"
                  )}
                >
                  <div className="flex items-start justify-between gap-2 w-full">
                    <div>
                      <p className="font-display text-lg font-bold text-ink-primary">
                        {isId ? meta.nameId : meta.name}
                      </p>
                      <p className="text-[11px] font-mono text-ink-muted">
                        ×{meta.copies} {isId ? "di dek" : "in deck"}
                      </p>
                    </div>
                    <span className="w-10 h-10 rounded-xl bg-brass/20 text-brass font-mono text-xl font-extrabold flex items-center justify-center shrink-0">
                      {cid}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {isId ? meta.summaryId : meta.summary}
                  </p>
                  {lockedByCountess && (
                    <span className="text-[10px] font-mono text-crimson uppercase font-semibold">
                      {isId ? "Wajib mainkan Countess (7)" : "Must play Countess (7)"}
                    </span>
                  )}
                </DealtCard>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Target / Guard Guess / Play Dock */}
      {canActNow && (
        <div className="shrink-0 surface-card rounded-2xl p-3 space-y-2.5">
          {needsTargetChoice && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-mono uppercase text-ink-muted">
                {isId ? "Pilih Target Pemain" : "Select Target Player"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {validTargets.map((tid) => {
                  const tp = playerMap.get(tid);
                  if (!tp) return null;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => {
                        soundFx.play("tap");
                        setSelectedTarget(tid);
                      }}
                      className={cn(
                        "min-h-[40px] px-3 rounded-xl text-xs font-semibold border cursor-pointer",
                        selectedTarget === tid
                          ? "bg-brass text-[#12161D] border-brass"
                          : "bg-table-elevated text-ink-primary border-white/10"
                      )}
                    >
                      {tp.nickname} {tid === activeId ? "(Self)" : ""}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {selectedCard === 1 && needsTargetChoice && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-mono uppercase text-ink-muted">
                {isId ? "Tebak Kartu Target (2–8)" : "Guess Target's Card (2–8)"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {([2, 3, 4, 5, 6, 7, 8] as LoveLetterCardId[]).map((rank) => (
                  <button
                    key={rank}
                    type="button"
                    onClick={() => setSelectedGuessRank(rank)}
                    className={cn(
                      "min-h-[38px] px-2.5 rounded-lg text-xs font-mono font-bold border cursor-pointer",
                      selectedGuessRank === rank
                        ? "bg-crimson text-white border-crimson"
                        : "bg-table-elevated text-ink-secondary border-white/8"
                    )}
                  >
                    {rank} {isId ? LOVE_LETTER_CARDS[rank].nameId : LOVE_LETTER_CARDS[rank].name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <Button
            variant="primary"
            size="lg"
            disabled={!canPlaySelected}
            onClick={handlePlay}
            className="w-full"
          >
            {selectedCard
              ? `${isId ? "Mainkan" : "Play"} ${isId ? LOVE_LETTER_CARDS[selectedCard].nameId : LOVE_LETTER_CARDS[selectedCard].name} (${selectedCard})`
              : isId
                ? "Pilih 1 Kartu di Atas untuk Dimainkan"
                : "Select a Card Above to Play"}
          </Button>
        </div>
      )}
    </div>
  );
}
