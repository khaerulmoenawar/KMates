"use client";

import { motion } from "motion/react";
import { Bot, Check, Coins, Hand, Layers, Plus, Sparkles } from "lucide-react";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { CountdownPill } from "@/components/ui/countdown-pill";
import { DealtCard } from "@/components/ui/dealt-card";
import { CardSuitSvg } from "@/components/ui/game-vector-glyph";
import { ShakeBox } from "@/components/ui/phase-stage";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { cn } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import type { BlackjackPublicState, PlayingCard } from "./engine";

function PlayingCardView({
  card,
  faceDown = false,
  index = 0,
  liteMode,
}: {
  card?: PlayingCard;
  faceDown?: boolean;
  index?: number;
  liteMode: boolean;
}) {
  const isRed = card?.suit === "H" || card?.suit === "D";
  return (
    <DealtCard index={index} className="perspective-1000 shrink-0">
      <motion.div
        animate={{ rotateY: faceDown ? 0 : 180 }}
        initial={{ rotateY: 0 }}
        transition={
          liteMode
            ? { duration: 0.08 }
            : { type: "spring", stiffness: 280, damping: 24, delay: Math.min(0.2, index * 0.06) }
        }
        className="preserve-3d relative w-12 h-[68px] sm:w-14 sm:h-20 select-none will-change-transform"
      >
        {/* Card Back */}
        <div className="backface-hidden absolute inset-0 rounded-xl border-2 bg-[#1B2636] border-brass/50 p-1.5 shadow-md">
          <div className="w-full h-full rounded-md border border-dashed border-brass/40 flex items-center justify-center text-brass text-xs font-mono">
            KM
          </div>
        </div>
        {/* Card Front */}
        <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-xl border-2 bg-[#F7F4ED] border-white/90 flex flex-col items-center justify-between p-1.5 shadow-md">
          {card && (
            <>
              <span
                className={cn(
                  "text-xs font-mono font-extrabold self-start leading-none",
                  isRed ? "text-[#C83737]" : "text-[#141A22]"
                )}
              >
                {card.rank}
              </span>
              <span
                className={cn(
                  "inline-flex items-center justify-center leading-none",
                  isRed ? "text-[#C83737]" : "text-[#141A22]"
                )}
              >
                <CardSuitSvg suit={card.suit} className="w-4 h-4 sm:w-5 sm:h-5" />
              </span>
              <span
                className={cn(
                  "text-xs font-mono font-extrabold self-end leading-none",
                  isRed ? "text-[#C83737]" : "text-[#141A22]"
                )}
              >
                {card.rank}
              </span>
            </>
          )}
        </div>
      </motion.div>
    </DealtCard>
  );
}

const CHIP_STEPS = [25, 50, 100, 200];

export default function BlackjackGame({ session }: GameComponentProps) {
  const { liteMode, locale } = useSettings();
  const state = session.publicState as BlackjackPublicState | null;
  const isId = locale === "id";

  if (!state) return null;

  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("blackjack")}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const activeSeatId = state.playerOrder[state.activeSeatIndex];
  const activePlayer = activeSeatId ? playerMap.get(activeSeatId) : null;
  const activeSeat = activeSeatId ? state.seats[activeSeatId] : null;

  const canActTurn =
    session.phase === "player_turns" &&
    Boolean(activeSeat && activeSeat.status === "playing") &&
    !activePlayer?.isBot &&
    !session.isBusy &&
    (session.mode === "local" || session.me?.id === activeSeatId);

  const canDouble =
    canActTurn &&
    Boolean(
      activeSeat &&
        activeSeat.cards.length === 2 &&
        activeSeat.bet * 2 <= activeSeat.bankroll
    );

  return (
    <div className="h-full flex flex-col max-w-5xl mx-auto w-full px-3 sm:px-4 py-2.5 gap-2.5">
      {/* Top Felt Header & Automated Dealer Tray */}
      <div className="surface-card rounded-3xl p-4 flex flex-col items-center gap-3 shrink-0 bg-[#12201C]/90 border-emerald/25">
        <div className="w-full flex items-center justify-between gap-2 text-xs font-mono">
          <span className="px-2.5 py-1 rounded-lg bg-emerald/15 text-emerald font-bold">
            {isId
              ? `RONDE ${state.handNumber} / ${state.maxHands}`
              : `HAND ${state.handNumber} / ${state.maxHands}`}
          </span>
          <div className="flex items-center gap-2">
            <CountdownPill endsAt={state.turnEndsAt} />
            <span className="text-ink-secondary hidden sm:inline">
              {isId ? "BANDAR BERHENTI DI 17" : "DEALER STANDS ON 17"}
            </span>
          </div>
        </div>

        <div className="text-center space-y-2">
          <p className="text-[11px] font-mono uppercase tracking-widest text-ink-muted">
            {isId ? "Kartu Bandar" : "Table Dealer"}{" "}
            {state.dealerVisibleCards.length > 0 ? `• ${state.dealerTotal}` : ""}
          </p>
          <div className="flex items-center justify-center gap-2 min-h-[76px]">
            {state.dealerVisibleCards.length === 0 ? (
              <span className="text-xs text-ink-muted">
                {isId ? "Pasang taruhan untuk membagikan kartu" : "Place bets to deal"}
              </span>
            ) : (
              <>
                {state.dealerVisibleCards.map((c, idx) => (
                  <PlayingCardView
                    key={`${state.handNumber}_d_${idx}`}
                    card={c}
                    index={idx}
                    liteMode={liteMode}
                  />
                ))}
                {state.dealerHoleHidden && (
                  <PlayingCardView
                    key={`${state.handNumber}_hole`}
                    faceDown
                    index={1}
                    liteMode={liteMode}
                  />
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Notice Strip */}
      <div className="surface-inset rounded-xl px-3.5 py-2 text-xs text-ink-secondary text-center flex items-center justify-center gap-2 shrink-0">
        <Sparkles className="w-3.5 h-3.5 text-brass shrink-0" />
        <span>{state.notice}</span>
      </div>

      {/* Player Seats Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 content-start">
        {state.playerOrder.map((pid) => {
          const p = playerMap.get(pid);
          const seat = state.seats[pid];
          if (!p || !seat) return null;
          const isTurn = session.phase === "player_turns" && pid === activeSeatId;
          const canEditBet =
            session.phase === "betting" &&
            !p.isBot &&
            !seat.betLocked &&
            (session.mode === "local" || session.me?.id === pid);
          const bustShakeKey =
            seat.status === "busted" ? state.handNumber * 100 + seat.cards.length : 0;

          return (
            <ShakeBox
              key={pid}
              triggerKey={bustShakeKey}
              className={cn(
                "surface-card rounded-2xl p-3.5 flex flex-col justify-between gap-3",
                isTurn && "ring-2 ring-brass",
                seat.status === "busted" && "border-crimson/40"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <AvatarBadge
                    avatar={p.avatar}
                    color={p.color}
                    size="xs"
                    isBot={p.isBot}
                    isActiveTurn={isTurn}
                  />
                  <span className="text-sm font-semibold truncate">{p.nickname}</span>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-brass">
                  <Coins className="w-3.5 h-3.5" />${seat.bankroll}
                </span>
              </div>

              {session.phase === "betting" ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-ink-muted">{isId ? "Taruhan:" : "Bet:"}</span>
                    <span className="text-emerald font-bold">${seat.bet}</span>
                  </div>
                  {canEditBet && (
                    <div className="grid grid-cols-4 gap-1.5">
                      {CHIP_STEPS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          disabled={amt > seat.bankroll}
                          onClick={() => {
                            soundFx.play("tap");
                            void session.dispatch({
                              type: "SET_BET",
                              payload: { playerId: pid, bet: amt },
                            });
                          }}
                          className={cn(
                            "min-h-[38px] rounded-lg font-mono text-xs font-bold border cursor-pointer disabled:opacity-35",
                            seat.bet === amt
                              ? "bg-brass text-[#12161D] border-brass"
                              : "bg-table-elevated text-ink-secondary border-white/10"
                          )}
                        >
                          ${amt}
                        </button>
                      ))}
                    </div>
                  )}
                  {session.mode === "online" && canEditBet && (
                    <Button
                      variant="emerald"
                      size="sm"
                      className="w-full"
                      onClick={() =>
                        void session.dispatch({
                          type: "LOCK_BET",
                          payload: { playerId: pid },
                        })
                      }
                    >
                      {isId ? "Kunci Taruhan" : "Lock Bet"}
                    </Button>
                  )}
                  {seat.betLocked && (
                    <p className="inline-flex w-full items-center justify-center gap-1 text-[11px] font-mono text-emerald">
                      <Check className="w-3.5 h-3.5" />
                      {isId ? "Taruhan Terkunci" : "Bet Locked"}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5 min-h-[72px]">
                    {seat.cards.map((c, idx) => (
                      <PlayingCardView
                        key={`${state.handNumber}_${pid}_${idx}`}
                        card={c}
                        index={idx}
                        liteMode={liteMode}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-ink-secondary">
                      {isId ? "Total:" : "Total:"}{" "}
                      <strong className="text-ink-primary">{seat.total}</strong>
                    </span>
                    <span className="text-brass font-bold">${seat.bet}</span>
                  </div>
                  {seat.resultLabel && (
                    <p
                      className={cn(
                        "text-xs font-semibold text-center py-1 rounded-lg",
                        seat.payoutDelta > 0
                          ? "bg-emerald/15 text-emerald"
                          : seat.payoutDelta < 0
                            ? "bg-crimson/15 text-crimson"
                            : "bg-white/8 text-ink-secondary"
                      )}
                    >
                      {seat.resultLabel}{" "}
                      {seat.payoutDelta !== 0
                        ? `(${seat.payoutDelta > 0 ? "+" : ""}$${seat.payoutDelta})`
                        : ""}
                    </p>
                  )}
                </div>
              )}
            </ShakeBox>
          );
        })}
      </div>

      {/* Bottom Action Dock */}
      <div className="shrink-0 surface-card rounded-2xl p-3">
        {session.phase === "betting" && (
          <Button
            variant="primary"
            size="lg"
            disabled={session.isBusy || (session.mode === "online" && !session.isHost)}
            onClick={() => {
              soundFx.play("cardDeal");
              void session.dispatch({ type: "DEAL_ALL" });
            }}
            className="w-full"
          >
            <Layers className="w-4 h-4" />
            {isId ? "Bagikan Kartu Sekarang" : "Deal Cards"}
          </Button>
        )}

        {session.phase === "player_turns" && (
          activePlayer?.isBot ? (
            <p className="text-center text-sm text-teal py-2 inline-flex items-center justify-center gap-2 w-full">
              <Bot className="w-4 h-4" />
              {activePlayer.nickname} {isId ? "sedang mengambil keputusan..." : "is playing..."}
            </p>
          ) : canActTurn ? (
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="emerald"
                size="lg"
                onClick={() => {
                  soundFx.play("cardDeal");
                  void session.dispatch({ type: "HIT" });
                }}
              >
                <Plus className="w-4 h-4" />
                Hit
              </Button>
              <Button
                variant="secondary"
                size="lg"
                onClick={() => {
                  soundFx.play("tap");
                  void session.dispatch({ type: "STAND" });
                }}
              >
                <Hand className="w-4 h-4" />
                Stand
              </Button>
              <Button
                variant="primary"
                size="lg"
                disabled={!canDouble}
                onClick={() => {
                  soundFx.play("voteLock");
                  void session.dispatch({ type: "DOUBLE" });
                }}
              >
                2× Double
              </Button>
            </div>
          ) : (
            <p className="text-center text-sm text-ink-secondary py-2">
              {isId ? "Menunggu giliran" : "Waiting for"}{" "}
              <strong className="text-ink-primary">{activePlayer?.nickname}</strong>...
            </p>
          )
        )}

        {session.phase === "hand_result" && (
          <Button
            variant="primary"
            size="lg"
            disabled={session.isBusy}
            onClick={() => {
              soundFx.play("cardDeal");
              void session.dispatch({ type: "NEXT_HAND" });
            }}
            className="w-full"
          >
            {isId
              ? `Lanjut Ronde ${state.handNumber + 1} dari ${state.maxHands}`
              : `Next Hand (${state.handNumber + 1}/${state.maxHands})`}
          </Button>
        )}
      </div>
    </div>
  );
}
