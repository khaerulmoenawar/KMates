"use client";

import { useState } from "react";
import {
  Check,
  Eye,
  Forward,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { DealtCard } from "@/components/ui/dealt-card";
import { CritterSvg } from "@/components/ui/game-vector-glyph";
import { ShakeBox } from "@/components/ui/phase-stage";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { cn } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import {
  CRITTER_LIST,
  CRITTERS,
  type CockroachPrivateState,
  type CockroachPublicState,
  type CritterType,
} from "./engine";

export default function CockroachPokerGame({ session }: GameComponentProps) {
  const { locale } = useSettings();
  const state = session.publicState as CockroachPublicState | null;
  const myOnlineSecret = session.myPrivateState as CockroachPrivateState | null;
  const isId = locale === "id";

  const [unlockedKey, setUnlockedKey] = useState<string | null>(null);
  const [selectedCard, setSelectedCard] = useState<CritterType | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);
  const [selectedClaim, setSelectedClaim] = useState<CritterType>("beetle");

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const activePlayer = playerMap.get(state.activePlayerId);
  const critterLabel = (c: CritterType) =>
    isId ? CRITTERS[c].nameId : CRITTERS[c].name;

  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("cockroach-poker")}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  const turnKey = `${session.phase}_${state.activePlayerId}_${state.inTransit?.seenByIds.length ?? 0}_${state.inTransit?.targetHasPeeked ? 1 : 0}`;
  const needsLocalShield =
    session.mode === "local" &&
    (session.phase === "choose_offer" || Boolean(state.inTransit?.targetHasPeeked));

  if (needsLocalShield && activePlayer && unlockedKey !== turnKey) {
    return (
      <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-table-elevated border border-white/10 text-xs text-ink-secondary">
          <ShieldCheck className="w-3.5 h-3.5 text-brass" />
          <span>{isId ? "Kartu Rahasia" : "Private Bluff Turn"}</span>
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
            soundFx.play("cardFlip");
            setUnlockedKey(turnKey);
            setSelectedCard(null);
            setSelectedTarget(null);
          }}
        >
          {isId
            ? `Saya ${activePlayer.nickname} — Lanjut`
            : `I'm ${activePlayer.nickname} — Continue`}
        </Button>
      </div>
    );
  }

  const mySecret: CockroachPrivateState | null =
    session.mode === "local"
      ? ((activePlayer
          ? session.getLocalPrivateState(activePlayer.id)
          : null) as CockroachPrivateState | null)
      : myOnlineSecret;

  const isMyTurn =
    !session.isBusy &&
    (session.mode === "local" || session.me?.id === state.activePlayerId);

  const hand = mySecret?.hand ?? [];
  const handCountsByCritter: Partial<Record<CritterType, number>> = {};
  for (const c of hand) {
    handCountsByCritter[c] = (handCountsByCritter[c] ?? 0) + 1;
  }

  const unvisitedTargets = state.inTransit
    ? state.turnOrder.filter(
        (id) =>
          id !== state.inTransit!.toId &&
          !state.inTransit!.seenByIds.includes(id)
      )
    : [];

  return (
    <div className="h-full flex flex-col max-w-4xl mx-auto w-full px-3 sm:px-4 py-2.5 gap-2.5">
      {/* Event Ticker */}
      <div className="surface-inset rounded-xl px-3.5 py-2.5 text-xs text-ink-secondary flex items-center gap-2 shrink-0">
        <Sparkles className="w-4 h-4 text-brass shrink-0" />
        <span>{state.lastEvent}</span>
      </div>

      {/* Face-Up Penalty Table (4 of same critter loses!) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 shrink-0">
        {state.turnOrder.map((pid) => {
          const p = playerMap.get(pid);
          if (!p) return null;
          const pens = state.penalties[pid] ?? [];
          const grouped: Partial<Record<CritterType, number>> = {};
          for (const c of pens) grouped[c] = (grouped[c] ?? 0) + 1;
          const isActive = pid === state.activePlayerId;

          return (
            <ShakeBox
              key={pid}
              triggerKey={pens.length}
              className={cn(
                "surface-card rounded-2xl p-2.5 space-y-2",
                isActive && "ring-2 ring-brass"
              )}
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <AvatarBadge
                    avatar={p.avatar}
                    color={p.color}
                    size="xs"
                    isActiveTurn={isActive}
                  />
                  <span className="text-xs font-semibold truncate">{p.nickname}</span>
                </div>
                <span className="font-mono text-[11px] text-ink-muted shrink-0">
                  {state.handCounts[pid] ?? 0}🃏
                </span>
              </div>

              <div className="flex flex-wrap gap-1 min-h-[26px]">
                {Object.entries(grouped).length === 0 ? (
                  <span className="text-[10px] text-ink-muted">
                    {isId ? "Bersih (0 penalti)" : "Clean (0 penalties)"}
                  </span>
                ) : (
                  (Object.entries(grouped) as Array<[CritterType, number]>).map(
                    ([critter, cnt]) => (
                      <span
                        key={critter}
                        className={cn(
                          "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-mono font-bold border",
                          cnt >= 3
                            ? "bg-crimson/20 border-crimson text-crimson"
                            : "bg-table-elevated border-white/10 text-ink-primary"
                        )}
                      >
                        <CritterSvg
                          critter={critter}
                          color={CRITTERS[critter].color}
                          className="w-3.5 h-3.5"
                        />
                        <span>{cnt}/4</span>
                      </span>
                    )
                  )
                )}
              </div>
            </ShakeBox>
          );
        })}
      </div>

      {/* Main Interactive Bluff Stage */}
      <div className="flex-1 min-h-0 overflow-y-auto flex items-center justify-center">
        {session.phase === "choose_offer" ? (
          isMyTurn ? (
            <div className="surface-card rounded-3xl p-4 sm:p-5 w-full max-w-xl space-y-4">
              <div>
                <p className="text-xs font-mono uppercase text-brass">
                  {isId ? "Langkah 1: Pilih Kartu dari Tanganmu" : "Step 1: Pick a Card From Your Hand"}
                </p>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  {CRITTER_LIST.map((c, idx) => {
                    const count = handCountsByCritter[c] ?? 0;
                    const chosen = selectedCard === c;
                    return (
                      <DealtCard
                        key={c}
                        index={idx}
                        interactive
                        selected={chosen}
                        disabled={count === 0}
                        onClick={() => {
                          soundFx.play("tap");
                          setSelectedCard(c);
                        }}
                        className={cn(
                          "min-h-[58px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer disabled:opacity-30",
                          chosen
                            ? "bg-brass/20 border-brass text-ink-primary"
                            : "bg-table-elevated border-white/10 text-ink-secondary"
                        )}
                      >
                        <CritterSvg critter={c} color={CRITTERS[c].color} className="w-5 h-5" />
                        <span className="text-[11px] font-semibold">
                          {critterLabel(c)} ({count})
                        </span>
                      </DealtCard>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-mono uppercase text-brass">
                  {isId ? "Langkah 2: Pilih Lawan" : "Step 2: Choose Opponent"}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {state.turnOrder
                    .filter((id) => id !== state.activePlayerId)
                    .map((id) => {
                      const p = playerMap.get(id);
                      if (!p) return null;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            soundFx.play("tap");
                            setSelectedTarget(id);
                          }}
                          className={cn(
                            "min-h-[40px] px-3 rounded-xl text-xs font-semibold border cursor-pointer",
                            selectedTarget === id
                              ? "bg-brass text-[#0D0F14] border-brass"
                              : "bg-table-elevated text-ink-primary border-white/10"
                          )}
                        >
                          {p.nickname}
                        </button>
                      );
                    })}
                </div>
              </div>

              <div>
                <p className="text-xs font-mono uppercase text-brass">
                  {isId ? "Langkah 3: Deklarasikan (Jujur atau Gertak!)" : "Step 3: Declare Critter (Truth or Bluff!)"}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {CRITTER_LIST.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedClaim(c)}
                      className={cn(
                        "min-h-[38px] px-2.5 rounded-xl text-xs font-semibold border cursor-pointer inline-flex items-center gap-1.5",
                        selectedClaim === c
                          ? "bg-emerald text-[#091510] border-emerald"
                          : "bg-table-elevated text-ink-secondary border-white/10"
                      )}
                    >
                      <CritterSvg
                        critter={c}
                        color={selectedClaim === c ? "#091510" : CRITTERS[c].color}
                        className="w-4 h-4"
                      />
                      <span>{critterLabel(c)}</span>
                    </button>
                  ))}
                </div>
              </div>

              <Button
                variant="primary"
                size="lg"
                disabled={!selectedCard || !selectedTarget || session.isBusy}
                onClick={() => {
                  if (!selectedCard || !selectedTarget) return;
                  soundFx.play("cardDeal");
                  void session.dispatch({
                    type: "OFFER_CARD",
                    payload: {
                      card: selectedCard,
                      targetId: selectedTarget,
                      claim: selectedClaim,
                    },
                  });
                  setSelectedCard(null);
                  setSelectedTarget(null);
                  setUnlockedKey(null);
                }}
                className="w-full"
              >
                <Send className="w-4 h-4" />
                {isId
                  ? `Geser Kartu: "Ini ${critterLabel(selectedClaim)}"`
                  : `Slide Card: "This is a ${critterLabel(selectedClaim)}"`}
              </Button>
            </div>
          ) : (
            <div className="surface-card rounded-3xl p-6 text-center max-w-md w-full">
              <p className="text-sm text-ink-secondary">
                {isId ? "Menunggu" : "Waiting for"}{" "}
                <strong className="text-ink-primary">{activePlayer?.nickname}</strong>{" "}
                {isId ? "menggeser kartu gertakan..." : "to slide a critter card..."}
              </p>
            </div>
          )
        ) : state.inTransit ? (
          <div className="surface-card rounded-3xl p-5 sm:p-6 w-full max-w-lg text-center space-y-4">
            <p className="font-mono text-xs uppercase text-brass">
              {playerMap.get(state.inTransit.fromId)?.nickname} →{" "}
              {playerMap.get(state.inTransit.toId)?.nickname}
            </p>
            <div className="py-2 space-y-2">
              <div
                className="w-16 h-16 mx-auto rounded-2xl border flex items-center justify-center"
                style={{
                  backgroundColor: `${CRITTERS[state.inTransit.claimedCritter].color}1F`,
                  borderColor: `${CRITTERS[state.inTransit.claimedCritter].color}55`,
                }}
              >
                <CritterSvg
                  critter={state.inTransit.claimedCritter}
                  color={CRITTERS[state.inTransit.claimedCritter].color}
                  className="w-10 h-10"
                />
              </div>
              <h2 className="font-display text-2xl font-bold">
                &ldquo;
                {isId
                  ? `Ini ${critterLabel(state.inTransit.claimedCritter)}!`
                  : `This is a ${critterLabel(state.inTransit.claimedCritter)}!`}
                &rdquo;
              </h2>
            </div>

            {isMyTurn ? (
              state.inTransit.targetHasPeeked ? (
                <div className="space-y-4 text-left">
                  <div className="rounded-2xl bg-brass/15 border border-brass/40 p-3.5 text-center">
                    <p className="text-[11px] font-mono uppercase text-brass">
                      {isId ? "Kartu Aslinya Adalah:" : "True Card Under the Table:"}
                    </p>
                    <p className="font-display text-2xl font-bold mt-1 inline-flex items-center justify-center gap-2">
                      {mySecret?.peekedTransitCritter ? (
                        <>
                          <CritterSvg
                            critter={mySecret.peekedTransitCritter}
                            color={CRITTERS[mySecret.peekedTransitCritter].color}
                            className="w-6 h-6"
                          />
                          <span>{critterLabel(mySecret.peekedTransitCritter)}</span>
                        </>
                      ) : (
                        "—"
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-mono uppercase text-ink-muted mb-1.5">
                      {isId ? "Oper ke Pemain Berikutnya:" : "Pass Onward To:"}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {unvisitedTargets.map((id) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setSelectedTarget(id)}
                          className={cn(
                            "min-h-[40px] px-3 rounded-xl text-xs font-semibold border cursor-pointer",
                            selectedTarget === id
                              ? "bg-brass text-[#0D0F14] border-brass"
                              : "bg-table-elevated text-ink-primary border-white/10"
                          )}
                        >
                          {playerMap.get(id)?.nickname}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-mono uppercase text-ink-muted mb-1.5">
                      {isId ? "Deklarasi Baru:" : "New Declaration:"}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {CRITTER_LIST.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setSelectedClaim(c)}
                          className={cn(
                            "min-h-[38px] px-2.5 rounded-xl text-xs font-semibold border cursor-pointer inline-flex items-center gap-1.5",
                            selectedClaim === c
                              ? "bg-emerald text-[#091510] border-emerald"
                              : "bg-table-elevated text-ink-secondary border-white/10"
                          )}
                        >
                          <CritterSvg
                            critter={c}
                            color={selectedClaim === c ? "#091510" : CRITTERS[c].color}
                            className="w-4 h-4"
                          />
                          <span>{critterLabel(c)}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button
                    variant="primary"
                    size="lg"
                    disabled={!selectedTarget || session.isBusy}
                    onClick={() => {
                      if (!selectedTarget) return;
                      soundFx.play("cardDeal");
                      void session.dispatch({
                        type: "PASS_ONWARD",
                        payload: { targetId: selectedTarget, claim: selectedClaim },
                      });
                      setSelectedTarget(null);
                      setUnlockedKey(null);
                    }}
                    className="w-full"
                  >
                    <Forward className="w-4 h-4" />
                    {isId ? "Oper Kartu ke Pemain Ini" : "Pass Card Onward"}
                  </Button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button
                      variant="emerald"
                      size="lg"
                      onClick={() => {
                        soundFx.play("cardFlip");
                        void session.dispatch({
                          type: "CALL_VERDICT",
                          payload: { believesTrue: true },
                        });
                        setUnlockedKey(null);
                      }}
                    >
                      <Check className="w-4 h-4" />
                      {isId ? "BENAR (TRUE)" : "TRUE"}
                    </Button>
                    <Button
                      variant="danger"
                      size="lg"
                      onClick={() => {
                        soundFx.play("cardFlip");
                        void session.dispatch({
                          type: "CALL_VERDICT",
                          payload: { believesTrue: false },
                        });
                        setUnlockedKey(null);
                      }}
                    >
                      <X className="w-4 h-4" />
                      {isId ? "BOHONG (FALSE)" : "FALSE"}
                    </Button>
                  </div>

                  {unvisitedTargets.length > 0 && (
                    <Button
                      variant="secondary"
                      size="md"
                      className="w-full"
                      onClick={() => {
                        soundFx.play("tap");
                        void session.dispatch({ type: "PEEK_TRANSIT" });
                      }}
                    >
                      <Eye className="w-4 h-4 text-brass" />
                      {isId
                        ? `Intip & Oper ke Orang Lain (${unvisitedTargets.length} tersedia)`
                        : `Peek & Pass Onward (${unvisitedTargets.length} left)`}
                    </Button>
                  )}
                </div>
              )
            ) : (
              <p className="text-xs text-ink-secondary">
                {isId ? "Menunggu keputusan" : "Waiting for"}{" "}
                <strong>{playerMap.get(state.inTransit.toId)?.nickname}</strong>...
              </p>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
