"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  Check,
  Flower2,
  Gavel,
  Minus,
  Plus,
  ShieldCheck,
  Skull as SkullIcon,
  Sparkles,
  Trophy,
} from "lucide-react";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { cn } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import type { SkullPrivateState, SkullPublicState } from "./engine";

export default function SkullGame({ session }: GameComponentProps) {
  const { liteMode, locale } = useSettings();
  const state = session.publicState as SkullPublicState | null;
  const myOnlineSecret = session.myPrivateState as SkullPrivateState | null;
  const isId = locale === "id";

  const [unlockedKey, setUnlockedKey] = useState<string | null>(null);
  const [bidDraft, setBidDraft] = useState<number>(1);

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const activeId = state.turnOrder[state.currentTurnIndex];
  const activePlayer = playerMap.get(activeId);
  const turnKey = `${state.round}_${session.phase}_${state.currentTurnIndex}_${state.totalOnTable}`;

  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("skull")}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  if (session.phase === "round_result") {
    return (
      <div className="h-full flex items-center justify-center px-4 py-6">
        <div className="surface-card max-w-md w-full rounded-3xl p-6 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-brass/20 text-brass flex items-center justify-center">
            <Sparkles className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <p className="font-mono text-xs uppercase text-brass">
              {isId ? `Hasil Ronde ${state.round}` : `Round ${state.round} Result`}
            </p>
            <h2 className="font-display text-xl font-bold text-ink-primary">
              {state.roundOutcomeText}
            </h2>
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
            {isId ? "Lanjut Ronde Berikutnya" : "Start Next Round"}
          </Button>
        </div>
      </div>
    );
  }

  const isPlacingPhase =
    session.phase === "place_initial" || session.phase === "place_or_bid";

  // Local Pass-the-Device shield only when a player must choose Flower vs Skull privately
  if (
    session.mode === "local" &&
    isPlacingPhase &&
    activePlayer &&
    unlockedKey !== turnKey
  ) {
    return (
      <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-table-elevated border border-white/10 text-xs text-ink-secondary">
          <ShieldCheck className="w-3.5 h-3.5 text-brass" />
          <span>{isId ? "Pilih Keping Rahasia" : "Secret Coaster Turn"}</span>
        </div>
        <AvatarBadge avatar={activePlayer.avatar} color={activePlayer.color} size="lg" />
        <div className="space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-bold">
            {isId ? "Berikan perangkat ke" : "Pass to"}{" "}
            <span style={{ color: activePlayer.color }}>{activePlayer.nickname}</span>
          </h2>
          <p className="text-sm text-ink-secondary">{state.lastEvent}</p>
        </div>
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() => {
            soundFx.play("tap");
            setUnlockedKey(turnKey);
          }}
        >
          {isId
            ? `Saya ${activePlayer.nickname} — Buka Kepingku`
            : `I'm ${activePlayer.nickname} — Open My Coasters`}
        </Button>
      </div>
    );
  }

  const privateState: SkullPrivateState | null =
    session.mode === "local"
      ? ((activePlayer
          ? session.getLocalPrivateState(activePlayer.id)
          : null) as SkullPrivateState | null)
      : myOnlineSecret;

  const myHand = privateState?.hand ?? [];
  const flowerCount = myHand.filter((d) => d === "flower").length;
  const hasSkull = myHand.includes("skull");

  const minNextBid = Math.min(state.totalOnTable, state.highestBid + 1);
  const clampedBid = Math.max(minNextBid, Math.min(state.totalOnTable, bidDraft));

  const isMyTurn =
    !session.isBusy &&
    (session.mode === "local" ||
      (session.phase === "flipping"
        ? session.me?.id === state.highestBidderId
        : session.me?.id === activeId));

  const challengerId = state.highestBidderId;
  const challengerHasOwnLeft = Boolean(
    challengerId && (state.matCounts[challengerId] ?? 0) > 0
  );

  return (
    <div className="h-full flex flex-col max-w-4xl mx-auto w-full px-3 sm:px-4 py-2.5 gap-2.5">
      {/* Top Status Strip */}
      <div className="surface-card rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-crimson/20 text-crimson font-mono text-xs font-bold">
            {isId ? `RONDE ${state.round}` : `ROUND ${state.round}`}
          </span>
          <span className="text-xs font-mono text-ink-secondary">
            {state.totalOnTable} {isId ? "keping di meja" : "coasters stacked"}
          </span>
        </div>
        {state.highestBid > 0 && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-brass/18 text-brass font-mono text-xs font-bold">
            <Gavel className="w-3.5 h-3.5" />
            {isId ? "TAWARAN:" : "BID:"} {state.highestBid}
            {session.phase === "flipping"
              ? ` (${state.flipsCompleted}/${state.highestBid})`
              : ""}
          </span>
        )}
      </div>

      {/* Event Banner */}
      <div className="surface-inset rounded-xl px-3.5 py-2 text-xs text-ink-secondary text-center shrink-0">
        {state.lastEvent}
      </div>

      {/* Player Coaster Mats */}
      <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2.5 content-start">
        {state.turnOrder.map((pid) => {
          const p = playerMap.get(pid);
          if (!p) return null;
          const alive = state.aliveIds.includes(pid);
          const stacked = state.matCounts[pid] ?? 0;
          const revealed = state.revealedDiscs[pid] ?? [];
          const isTurn =
            session.phase === "flipping" ? pid === challengerId : pid === activeId;
          const canFlipThisMat =
            session.phase === "flipping" &&
            isMyTurn &&
            stacked > 0 &&
            (!challengerHasOwnLeft || pid === challengerId);

          return (
            <motion.button
              key={pid}
              type="button"
              disabled={!canFlipThisMat}
              whileTap={canFlipThisMat && !liteMode ? { scale: 0.97 } : undefined}
              onClick={() => {
                if (!canFlipThisMat) return;
                soundFx.play("cardFlip");
                void session.dispatch({
                  type: "FLIP_MAT",
                  payload: { targetId: pid },
                });
              }}
              className={cn(
                "surface-card rounded-2xl p-3.5 flex flex-col justify-between gap-3 text-left transition-colors",
                isTurn && "ring-2 ring-brass",
                canFlipThisMat && "ring-2 ring-emerald hover:bg-emerald/10 cursor-pointer",
                !canFlipThisMat && "cursor-default",
                !alive && "opacity-40"
              )}
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <AvatarBadge avatar={p.avatar} color={p.color} size="xs" />
                  <span className="text-xs font-semibold text-ink-primary truncate">
                    {p.nickname}
                  </span>
                </div>
                <span className="inline-flex items-center gap-0.5 font-mono text-xs font-bold text-brass">
                  <Trophy className="w-3 h-3" />
                  {state.points[pid] ?? 0}/2
                </span>
              </div>

              {/* Coaster Stack Visualization */}
              <div className="flex items-center justify-center gap-1.5 min-h-[56px] rounded-xl bg-table-inset border border-white/6 p-2">
                {stacked > 0 ? (
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: stacked }, (_, i) => (
                      <span
                        key={i}
                        style={{ borderColor: p.color }}
                        className="w-8 h-8 rounded-full bg-table-elevated border-2 flex items-center justify-center font-mono text-[10px] font-bold text-ink-secondary shadow-sm"
                      >
                        ?
                      </span>
                    ))}
                  </div>
                ) : revealed.length === 0 ? (
                  <span className="text-[11px] text-ink-muted">
                    {isId ? "Kosong" : "Empty mat"}
                  </span>
                ) : null}

                {revealed.map((disc, idx) => (
                  <span
                    key={idx}
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center border-2",
                      disc === "flower"
                        ? "bg-emerald/20 border-emerald text-emerald"
                        : "bg-crimson/25 border-crimson text-crimson"
                    )}
                  >
                    {disc === "flower" ? (
                      <Flower2 className="w-4 h-4" />
                    ) : (
                      <SkullIcon className="w-4 h-4" />
                    )}
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono text-ink-muted">
                <span>
                  {state.ownedCounts[pid] ?? 0} {isId ? "keping" : "discs"}
                </span>
                {canFlipThisMat && (
                  <span className="text-emerald font-bold uppercase">
                    {isId ? "Ketuk Balik!" : "Tap to Flip!"}
                  </span>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Bottom Controls Dock */}
      <div className="shrink-0 surface-card rounded-2xl p-3.5 space-y-3">
        {session.phase === "flipping" ? (
          <p className="text-center text-sm text-ink-secondary py-1">
            {isMyTurn
              ? challengerHasOwnLeft
                ? isId
                  ? "Wajib balik semua keping di alasmu sendiri lebih dulu!"
                  : "Flip all of your own coasters first!"
                : isId
                  ? "Ketuk alas lawan di atas untuk membalik kepingnya!"
                  : "Tap any opponent's mat above to flip their top coaster!"
              : `${playerMap.get(challengerId ?? "")?.nickname} ${isId ? "sedang membalik keping..." : "is flipping coasters..."}`}
          </p>
        ) : isMyTurn ? (
          <>
            {/* Place Coaster Options */}
            {isPlacingPhase && myHand.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  variant="emerald"
                  size="lg"
                  disabled={flowerCount === 0}
                  onClick={() => {
                    soundFx.play("cardDeal");
                    void session.dispatch({
                      type: "PLACE_DISC",
                      payload: { disc: "flower" },
                    });
                    setUnlockedKey(null);
                  }}
                >
                  <Flower2 className="w-4 h-4" />
                  {isId ? `Bunga (${flowerCount})` : `Flower (${flowerCount})`}
                </Button>
                <Button
                  variant="danger"
                  size="lg"
                  disabled={!hasSkull}
                  onClick={() => {
                    soundFx.play("cardDeal");
                    void session.dispatch({
                      type: "PLACE_DISC",
                      payload: { disc: "skull" },
                    });
                    setUnlockedKey(null);
                  }}
                >
                  <SkullIcon className="w-4 h-4" />
                  {isId ? `Tengkorak (${hasSkull ? 1 : 0})` : `Skull (${hasSkull ? 1 : 0})`}
                </Button>
              </div>
            )}

            {/* Open or Raise Bid Controls */}
            {(session.phase === "place_or_bid" || session.phase === "bidding") &&
              state.highestBid < state.totalOnTable && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 bg-table-inset rounded-xl p-1 border border-white/8">
                    <button
                      type="button"
                      onClick={() => setBidDraft(Math.max(minNextBid, clampedBid - 1))}
                      className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg hover:bg-white/8 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-mono text-base font-bold text-brass min-w-[36px] text-center">
                      {clampedBid}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setBidDraft(Math.min(state.totalOnTable, clampedBid + 1))
                      }
                      className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg hover:bg-white/8 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => {
                      soundFx.play("voteLock");
                      void session.dispatch({
                        type: "PLACE_BID",
                        payload: { bid: clampedBid },
                      });
                      setUnlockedKey(null);
                    }}
                    className="flex-1"
                  >
                    <Check className="w-4 h-4" />
                    {isId ? `Tawar ${clampedBid} Bunga` : `Bid ${clampedBid} Flowers`}
                  </Button>
                  {session.phase === "bidding" && (
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => {
                        soundFx.play("tap");
                        void session.dispatch({ type: "PASS_BID" });
                      }}
                    >
                      {isId ? "Lewat" : "Pass"}
                    </Button>
                  )}
                </div>
              )}
          </>
        ) : (
          <p className="text-center text-sm text-ink-secondary py-1">
            {isId ? "Menunggu giliran" : "Waiting for"}{" "}
            <strong className="text-ink-primary">{activePlayer?.nickname}</strong>...
          </p>
        )}
      </div>
    </div>
  );
}
