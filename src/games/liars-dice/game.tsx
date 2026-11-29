"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bot,
  Dices,
  Eye,
  EyeOff,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { CountdownPill } from "@/components/ui/countdown-pill";
import { ShakeBox } from "@/components/ui/phase-stage";
import { TactileDie } from "@/components/ui/tactile-die";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { cn } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import {
  isValidHigherBid,
  type LiarsDicePrivateState,
  type LiarsDicePublicState,
} from "./engine";

export default function LiarsDiceGame({ session }: GameComponentProps) {
  const { locale } = useSettings();
  const state = session.publicState as LiarsDicePublicState | null;
  const myOnlineSecret = session.myPrivateState as LiarsDicePrivateState | null;
  const isId = locale === "id";

  const [bidQty, setBidQty] = useState(2);
  const [bidFace, setBidFace] = useState(3);
  const [holdingCup, setHoldingCup] = useState(false);
  const [unlockedKey, setUnlockedKey] = useState<string | null>(null);

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const activeId = state.turnOrder[state.currentTurnIndex];
  const activePlayer = playerMap.get(activeId);
  const turnKey = `${state.round}_${state.currentTurnIndex}_${state.currentBid?.quantity ?? 0}_${state.currentBid?.face ?? 0}`;

  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("liars-dice")}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  // ====================== REVEAL ALL CUPS AFTER LIAR CALL ======================
  if (session.phase === "reveal" && state.revealedCups && state.challengeSummary) {
    const bidFaceTarget = state.challengeSummary.bid.face;
    return (
      <div className="h-full overflow-y-auto px-3 sm:px-4 py-4 max-w-3xl mx-auto space-y-4">
        <ShakeBox
          triggerKey={state.round}
          className="surface-card rounded-3xl p-5 text-center space-y-2"
        >
          <span className="font-mono text-xs uppercase text-crimson font-bold">
            {isId ? "SEMUA CANGKIR DIBUKA!" : "CUPS LIFTED!"}
          </span>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-ink-primary">
            {state.challengeSummary.headline}
          </h2>
          <p className="text-xs text-ink-secondary">
            {isId
              ? `Dihitung: dadu angka ${bidFaceTarget} + angka 1 liar (wild).`
              : `Counted: ${bidFaceTarget}s plus wild 1s.`}
          </p>
        </ShakeBox>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {state.turnOrder.map((pid) => {
            const p = playerMap.get(pid);
            const dice = state.revealedCups?.[pid] ?? [];
            if (!p || dice.length === 0) return null;
            return (
              <div key={pid} className="surface-card rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AvatarBadge avatar={p.avatar} color={p.color} size="xs" isBot={p.isBot} />
                    <span className="text-sm font-semibold">{p.nickname}</span>
                  </div>
                  <span className="font-mono text-xs text-ink-muted">
                    {state.diceCounts[pid]} {isId ? "sisa" : "left"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {dice.map((val, i) => {
                    const matched = val === bidFaceTarget || val === 1;
                    return (
                      <div
                        key={i}
                        className={cn(
                          "rounded-2xl p-0.5",
                          matched ? "ring-2 ring-emerald" : "opacity-55"
                        )}
                      >
                        <TactileDie
                          value={val}
                          rollKey={state.round}
                          size="sm"
                          accentColor={matched ? "#38B27A" : "#3A4656"}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <Button
          variant="primary"
          size="lg"
          disabled={session.isBusy}
          onClick={() => {
            soundFx.play("diceRoll");
            void session.dispatch({ type: "NEXT_ROUND" });
          }}
          className="w-full"
        >
          {isId ? "Kocok Cangkir Ronde Berikutnya" : "Shake Cups for Next Round"}
        </Button>
      </div>
    );
  }

  // ====================== LOCAL PASS-THE-DEVICE GATE ======================
  if (
    session.mode === "local" &&
    activePlayer &&
    !activePlayer.isBot &&
    unlockedKey !== turnKey
  ) {
    return (
      <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-table-elevated border border-white/10 text-xs text-ink-secondary">
          <ShieldCheck className="w-3.5 h-3.5 text-brass" />
          <span>{isId ? "Giliran Cangkir Dadu" : "Private Dice Cup Turn"}</span>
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
            setHoldingCup(false);
          }}
        >
          {isId
            ? `Saya ${activePlayer.nickname} — Intip Cangkir`
            : `I'm ${activePlayer.nickname} — Check My Cup`}
        </Button>
      </div>
    );
  }

  const cupSecret: LiarsDicePrivateState | null =
    session.mode === "local"
      ? ((activePlayer && !activePlayer.isBot
          ? session.getLocalPrivateState(activePlayer.id)
          : null) as LiarsDicePrivateState | null)
      : myOnlineSecret;

  const myDice = cupSecret?.myDice ?? [];

  const minQty = state.currentBid
    ? state.currentBid.face >= 6
      ? state.currentBid.quantity + 1
      : state.currentBid.quantity
    : 1;
  const effectiveQty = Math.max(minQty, Math.min(state.totalDiceInPlay, bidQty));
  const bidValid = isValidHigherBid(
    state.currentBid,
    effectiveQty,
    bidFace,
    state.totalDiceInPlay
  );

  const canAct =
    !activePlayer?.isBot &&
    !session.isBusy &&
    (session.mode === "local" || session.me?.id === activeId);

  return (
    <div className="h-full flex flex-col max-w-3xl mx-auto w-full px-3 sm:px-4 py-2.5 gap-2.5">
      {/* Top Bid Banner */}
      <div className="surface-card rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-mono text-[11px] uppercase text-brass">
              {isId
                ? `Ronde ${state.round} • ${state.totalDiceInPlay} Dadu di Meja (1 = Wild)`
                : `Round ${state.round} • ${state.totalDiceInPlay} Total Dice (1s Wild)`}
            </p>
            <CountdownPill endsAt={state.turnEndsAt} />
          </div>
          <p className="font-display text-lg sm:text-xl font-bold text-ink-primary mt-0.5">
            {state.currentBid
              ? `${isId ? "Tawaran Saat Ini:" : "Current Bid:"} ${state.currentBid.quantity} × ${state.currentBid.face}s`
              : isId
                ? "Belum ada tawaran — buka taruhan!"
                : "No bid yet — open the bidding!"}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {state.aliveIds.map((pid) => {
            const p = playerMap.get(pid);
            if (!p) return null;
            return (
              <span
                key={pid}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border",
                  pid === activeId
                    ? "bg-brass/20 border-brass text-ink-primary font-semibold"
                    : "bg-table-elevated/60 border-white/6 text-ink-secondary"
                )}
              >
                <span>{p.nickname}</span>
                <span className="inline-flex items-center gap-0.5 font-mono text-brass font-bold">
                  {state.diceCounts[pid]}
                  <Dices className="w-3 h-3" />
                </span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Private Dice Cup Tray */}
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3">
        <div className="surface-inset rounded-xl px-4 py-2 text-xs text-ink-secondary flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-brass shrink-0" />
          <span>{state.lastEvent}</span>
        </div>

        {activePlayer?.isBot ? (
          <div className="surface-card rounded-3xl p-6 text-center space-y-2 max-w-sm w-full">
            <Bot className="w-9 h-9 text-teal mx-auto" />
            <p className="font-display text-lg font-bold">
              {activePlayer.nickname} {isId ? "sedang menghitung peluang..." : "is calculating odds..."}
            </p>
          </div>
        ) : (
          <div
            role="button"
            tabIndex={0}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              soundFx.play("tap");
              setHoldingCup(true);
            }}
            onPointerUp={() => setHoldingCup(false)}
            onPointerCancel={() => setHoldingCup(false)}
            onPointerLeave={() => setHoldingCup(false)}
            className="touch-surface surface-card rounded-3xl p-6 max-w-md w-full text-center space-y-4 cursor-pointer"
          >
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-brass">
              {holdingCup ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              <span>
                {holdingCup
                  ? isId
                    ? "CANGKIR TERBUKA"
                    : "CUP LIFTED"
                  : isId
                    ? "TAHAN UNTUK INTIP DADUMU"
                    : "HOLD TO PEEK UNDER YOUR CUP"}
              </span>
            </div>

            {holdingCup ? (
              <div className="flex flex-wrap items-center justify-center gap-2.5 min-h-[64px]">
                {myDice.map((val, idx) => (
                  <TactileDie
                    key={idx}
                    value={val}
                    rollKey={state.round}
                    size="md"
                    accentColor={val === 1 ? "#38B27A" : "#E5A93C"}
                  />
                ))}
              </div>
            ) : (
              <div className="min-h-[64px] flex items-center justify-center">
                <Dices className="w-10 h-10 text-ink-muted" />
              </div>
            )}

            <p className="text-[11px] text-ink-secondary">
              {isId
                ? "Angka 1 (hijau) berlaku liar (wild) untuk nilai dadu apa pun."
                : "1s (highlighted green) are wild and match any bid face."}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Bid / Call Liar Dock */}
      {canAct && (
        <div className="shrink-0 surface-card rounded-2xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Quantity Stepper */}
            <div className="flex items-center gap-1.5 bg-table-inset rounded-xl p-1 border border-white/8">
              <button
                type="button"
                onClick={() => setBidQty(Math.max(1, effectiveQty - 1))}
                className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-lg hover:bg-white/8 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono text-lg font-bold text-brass min-w-[36px] text-center">
                {effectiveQty}×
              </span>
              <button
                type="button"
                onClick={() =>
                  setBidQty(Math.min(state.totalDiceInPlay, effectiveQty + 1))
                }
                className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-lg hover:bg-white/8 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Face Picker 2..6 */}
            <div className="flex items-center gap-1.5">
              {[2, 3, 4, 5, 6].map((face) => (
                <button
                  key={face}
                  type="button"
                  onClick={() => {
                    soundFx.play("tap");
                    setBidFace(face);
                  }}
                  className={cn(
                    "min-h-[44px] min-w-[44px] rounded-xl font-mono text-base font-extrabold border cursor-pointer transition-colors",
                    bidFace === face
                      ? "bg-brass text-[#12161D] border-brass"
                      : "bg-table-elevated text-ink-primary border-white/10"
                  )}
                >
                  {face}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Button
              variant="primary"
              size="lg"
              disabled={!bidValid}
              onClick={() => {
                soundFx.play("voteLock");
                void session.dispatch({
                  type: "PLACE_BID",
                  payload: { quantity: effectiveQty, face: bidFace },
                });
                setUnlockedKey(null);
              }}
            >
              {isId
                ? `Tawar ${effectiveQty} × Angka ${bidFace}`
                : `Bid ${effectiveQty} × ${bidFace}s`}
            </Button>

            <Button
              variant="danger"
              size="lg"
              disabled={!state.currentBid}
              onClick={() => {
                soundFx.play("capture");
                void session.dispatch({ type: "CALL_LIAR" });
                setUnlockedKey(null);
              }}
            >
              <AlertTriangle className="w-4 h-4" />
              {isId ? "TERIAK BOHONG! (LIAR)" : "CALL LIAR!"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
