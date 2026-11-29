"use client";

import { useState, type FormEvent } from "react";
import { motion } from "motion/react";
import {
  Check,
  Crosshair,
  Eye,
  EyeOff,
  Radio,
  Send,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { CountdownPill } from "@/components/ui/countdown-pill";
import { ShakeBox } from "@/components/ui/phase-stage";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { cn } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import {
  indexToCoord,
  type JinxoPrivateState,
  type JinxoPublicState,
} from "./engine";

export default function JinxoGame({ session }: GameComponentProps) {
  const { liteMode, locale } = useSettings();
  const isId = locale === "id";
  const state = session.publicState as JinxoPublicState | null;
  const myOnlineSecret = session.myPrivateState as JinxoPrivateState | null;

  const [clueInput, setClueInput] = useState("");
  const [holdingTarget, setHoldingTarget] = useState(false);
  const [localGiverUnlockedKey, setLocalGiverUnlockedKey] = useState<string | null>(null);
  const [selectedCell, setSelectedCell] = useState<number | null>(null);

  if (!state) return null;

  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("jinxo")}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const clueGiver = playerMap.get(state.clueGiverId);
  const isAmberActive = state.activeTeam === "amber";
  const giverKey = `${state.round}_${state.clueGiverId}`;

  // Local Pass-the-Device privacy gate before Clue-Giver peeks coordinate
  if (
    session.phase === "give_clues" &&
    session.mode === "local" &&
    clueGiver &&
    localGiverUnlockedKey !== giverKey
  ) {
    return (
      <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-table-elevated border border-white/10 text-xs text-brass">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{isId ? "Koordinat Rahasia" : "Secret Grid Target"}</span>
        </div>
        <AvatarBadge
          avatar={clueGiver.avatar}
          color={isAmberActive ? "#E5A93C" : "#26B5B0"}
          size="lg"
          isActiveTurn
        />
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold">
            {isId ? "Berikan perangkat ke" : "Pass the device to"}{" "}
            <span style={{ color: isAmberActive ? "#E5A93C" : "#26B5B0" }}>
              {clueGiver.nickname}
            </span>
          </h2>
          <p className="text-sm text-ink-secondary">
            {isId
              ? "Lihat koordinat target di papan 4×4 lalu kirim 1 kata petunjuk tanpa terbaca lawan!"
              : "Peek at the secret 4×4 target word and transmit a subtle 1-word signal!"}
          </p>
        </div>
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() => {
            soundFx.play("cardFlip");
            setLocalGiverUnlockedKey(giverKey);
            setHoldingTarget(false);
          }}
        >
          {isId
            ? `Saya ${clueGiver.nickname} — Lihat Target`
            : `I'm ${clueGiver.nickname} — View Target`}
        </Button>
      </div>
    );
  }

  const secret: JinxoPrivateState | null =
    session.mode === "local"
      ? (session.getLocalPrivateState(state.clueGiverId) as JinxoPrivateState | null)
      : myOnlineSecret;

  const isClueGiverHere =
    session.mode === "local" || session.me?.id === state.clueGiverId;

  const myTeam = session.me ? state.teams[session.me.id] : null;
  const localCurrentPickingSide: "active" | "rival" = !state.activeTeamLocked
    ? "active"
    : "rival";

  const canPickGrid =
    session.phase === "race_lock" &&
    !session.isBusy &&
    (session.mode === "local" ||
      (myTeam === state.activeTeam &&
        session.me?.id !== state.clueGiverId &&
        !state.activeTeamLocked) ||
      (myTeam !== null && myTeam !== state.activeTeam && !state.rivalTeamLocked));

  const handleClueSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!clueInput.trim()) return;
    soundFx.play("turnAlert");
    void session.dispatch({
      type: "SUBMIT_CLUE",
      payload: { clue: clueInput.trim() },
    });
    setClueInput("");
    setHoldingTarget(false);
    setLocalGiverUnlockedKey(null);
  };

  const jinxShakeKey =
    session.phase === "round_result" && state.lastResult?.outcome === "jinxed"
      ? state.round
      : 0;

  return (
    <div className="h-full flex flex-col max-w-4xl mx-auto w-full px-3 sm:px-4 py-2.5 gap-2.5">
      {/* Top Team Scores + Active Signal */}
      <div className="surface-card rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "px-3 py-1.5 rounded-xl font-mono text-xs sm:text-sm font-bold",
              isAmberActive ? "bg-brass text-[#12161D]" : "bg-brass/15 text-brass"
            )}
          >
            AMBER {state.teamScores.amber}
          </span>
          <span
            className={cn(
              "px-3 py-1.5 rounded-xl font-mono text-xs sm:text-sm font-bold",
              !isAmberActive ? "bg-teal text-[#0D1117]" : "bg-teal/15 text-teal"
            )}
          >
            TEAL {state.teamScores.teal}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {state.clue && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-table-elevated border border-brass/40 text-xs sm:text-sm font-display font-bold text-brass">
              <Radio className="w-3.5 h-3.5" />
              {state.clue.toUpperCase()}
            </span>
          )}
          <CountdownPill endsAt={state.turnEndsAt} />
        </div>
      </div>

      {/* Notice Banner */}
      <div className="surface-inset rounded-xl px-3.5 py-2 text-xs text-ink-secondary flex items-center gap-2 shrink-0">
        <Sparkles className="w-3.5 h-3.5 text-brass shrink-0" />
        <span>{state.notice}</span>
      </div>

      {/* 4x4 Word Coordinate Grid */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <ShakeBox
          triggerKey={jinxShakeKey}
          className="w-full h-full max-h-[460px] grid grid-cols-4 grid-rows-4 gap-2"
        >
          {state.grid.map((word, idx) => {
            const coord = indexToCoord(idx);
            const isSecretPeek =
              session.phase === "give_clues" &&
              isClueGiverHere &&
              holdingTarget &&
              secret?.targetIndex === idx;
            const isSelected = selectedCell === idx && session.phase === "race_lock";
            const isRevealedTarget =
              session.phase === "round_result" && state.lastResult?.targetIndex === idx;
            const isActivePick =
              session.phase === "round_result" && state.lastResult?.activePickIndex === idx;
            const isInterceptPick =
              session.phase === "round_result" && state.lastResult?.interceptPickIndex === idx;

            return (
              <motion.button
                key={`${state.round}_${idx}`}
                type="button"
                disabled={!canPickGrid}
                whileTap={liteMode || !canPickGrid ? undefined : { scale: 0.96 }}
                onClick={() => {
                  soundFx.play("tap");
                  setSelectedCell(idx);
                }}
                className={cn(
                  "relative rounded-2xl border p-2 flex flex-col items-center justify-center text-center transition-colors select-none min-h-[64px]",
                  canPickGrid ? "cursor-pointer" : "cursor-default",
                  isRevealedTarget
                    ? "bg-brass/25 border-brass text-ink-primary ring-2 ring-brass"
                    : isSecretPeek
                      ? "bg-brass/25 border-brass text-brass"
                      : isSelected
                        ? "bg-emerald/20 border-emerald text-ink-primary ring-2 ring-emerald"
                        : "bg-table-elevated/80 border-white/10 text-ink-primary hover:border-white/25"
                )}
              >
                <span className="absolute top-1.5 left-2 font-mono text-[10px] font-bold text-ink-muted">
                  {coord}
                </span>

                <span className="font-display text-xs sm:text-sm font-bold leading-tight px-1">
                  {isId ? word.id : word.en}
                </span>

                {/* Reveal markers */}
                {session.phase === "round_result" && (isActivePick || isInterceptPick) && (
                  <div className="absolute bottom-1 right-1 flex items-center gap-1">
                    {isActivePick && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald text-[#0D1117] font-mono text-[9px] font-extrabold">
                        {isId ? "TIM" : "TEAM"}
                      </span>
                    )}
                    {isInterceptPick && (
                      <span className="px-1.5 py-0.5 rounded bg-crimson text-white font-mono text-[9px] font-extrabold">
                        JINX
                      </span>
                    )}
                  </div>
                )}
              </motion.button>
            );
          })}
        </ShakeBox>
      </div>

      {/* Bottom Interactive Dock */}
      <div className="shrink-0 surface-card rounded-2xl p-3 space-y-2.5">
        {session.phase === "give_clues" &&
          (isClueGiverHere ? (
            <form onSubmit={handleClueSubmit} className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    soundFx.play("cardFlip");
                    setHoldingTarget(true);
                  }}
                  onPointerUp={() => setHoldingTarget(false)}
                  onPointerCancel={() => setHoldingTarget(false)}
                  onPointerLeave={() => setHoldingTarget(false)}
                  className="touch-surface min-h-[44px] px-4 rounded-xl bg-brass/18 border border-brass/50 text-brass text-xs font-bold inline-flex items-center gap-2 cursor-pointer select-none"
                >
                  {holdingTarget ? (
                    <>
                      <Eye className="w-4 h-4" />
                      <span>
                        {secret?.coordLabel}:{" "}
                        {secret?.targetIndex !== null && secret?.targetIndex !== undefined
                          ? isId
                            ? state.grid[secret.targetIndex]?.id
                            : state.grid[secret.targetIndex]?.en
                          : "—"}
                      </span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-4 h-4" />
                      <span>
                        {isId ? "Tahan untuk Intip Target" : "Hold to Peek Target"}
                      </span>
                    </>
                  )}
                </button>
                <span className="text-[11px] text-ink-muted">
                  {isId ? "Lepas untuk menyembunyikan" : "Release to hide"}
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={clueInput}
                  onChange={(e) => setClueInput(e.target.value.replace(/\s+/g, ""))}
                  maxLength={24}
                  placeholder={isId ? "Tulis 1 kata petunjuk..." : "Type 1 subtle clue word..."}
                  className="flex-1 min-h-[46px] px-3.5 rounded-xl bg-table-base border border-white/15 text-sm font-semibold text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brass"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={!clueInput.trim() || session.isBusy}
                >
                  <Send className="w-4 h-4" />
                  {isId ? "Kirim" : "Send"}
                </Button>
              </div>
            </form>
          ) : (
            <p className="text-center text-xs text-ink-secondary py-2">
              {clueGiver?.nickname}{" "}
              {isId
                ? "sedang menyusun sinyal 1 kata..."
                : "is crafting a 1-word signal..."}
            </p>
          ))}

        {session.phase === "race_lock" && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-ink-secondary">
              {session.mode === "local" ? (
                <span>
                  {localCurrentPickingSide === "active"
                    ? isId
                      ? `Giliran ${isAmberActive ? "Tim Amber" : "Tim Teal"} memilih kata target!`
                      : `${isAmberActive ? "Amber" : "Teal"} Team: lock in your team's guess!`
                    : isId
                      ? `Sekarang ${isAmberActive ? "Tim Teal" : "Tim Amber"} memilih INTERCEPT (Jinx)!`
                      : `Now ${isAmberActive ? "Teal" : "Amber"} Team: pick a tile to INTERCEPT!`}
                </span>
              ) : canPickGrid ? (
                <span>
                  {myTeam === state.activeTeam
                    ? isId
                      ? "Ketuk kata yang cocok dengan sinyal rekanmu!"
                      : "Tap the word matching your partner's signal!"
                    : isId
                      ? "Ketuk kata untuk menyabotase (JINX) sinyal lawan!"
                      : "Tap a word to INTERCEPT the rival team's signal!"}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-emerald font-semibold">
                  <Check className="w-4 h-4" />
                  {isId
                    ? "Terkunci! Menunggu tim satunya..."
                    : "Locked in! Waiting for the other team..."}
                </span>
              )}
            </div>

            {canPickGrid && (
              <Button
                variant={
                  (session.mode === "local" && localCurrentPickingSide === "rival") ||
                  (session.mode === "online" && myTeam !== state.activeTeam)
                    ? "danger"
                    : "emerald"
                }
                size="lg"
                disabled={selectedCell === null}
                onClick={() => {
                  if (selectedCell === null) return;
                  soundFx.play("voteLock");
                  void session.dispatch({
                    type: "LOCK_PICK",
                    payload: {
                      cellIndex: selectedCell,
                      side: session.mode === "local" ? localCurrentPickingSide : undefined,
                    },
                  });
                  setSelectedCell(null);
                }}
              >
                {(session.mode === "local" && localCurrentPickingSide === "rival") ||
                (session.mode === "online" && myTeam !== state.activeTeam) ? (
                  <>
                    <Zap className="w-4 h-4" />
                    {isId ? "Kunci Intercept!" : "Lock Intercept!"}
                  </>
                ) : (
                  <>
                    <Crosshair className="w-4 h-4" />
                    {isId ? "Kunci Tebakan" : "Lock Team Guess"}
                  </>
                )}
              </Button>
            )}
          </div>
        )}

        {session.phase === "round_result" && (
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
            {isId ? "Lanjut Ronde Berikutnya" : "Deal Next Grid Round"}
          </Button>
        )}
      </div>
    </div>
  );
}
