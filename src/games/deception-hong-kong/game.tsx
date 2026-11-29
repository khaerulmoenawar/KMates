"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  Award,
  Check,
  Eye,
  EyeOff,
  FileSearch,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { PrivacyShield } from "@/components/session/privacy-shield";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { CountdownPill } from "@/components/ui/countdown-pill";
import { DealtCard } from "@/components/ui/dealt-card";
import { CaseCardIcon } from "@/components/ui/game-vector-glyph";
import { ShakeBox } from "@/components/ui/phase-stage";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { cn } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import type {
  DeceptionPrivateState,
  DeceptionPublicState,
  DeceptionRole,
} from "./engine";

function roleMeta(role: DeceptionRole, isId: boolean) {
  switch (role) {
    case "forensic":
      return {
        title: isId ? "Ilmuwan Forensik" : "Forensic Scientist",
        desc: isId
          ? "Kamu mengetahui pelaku & bukti asli, tapi DILARANG BERBICARA! Arahkan penyidik hanya lewat 6 kartu petunjuk TKP."
          : "You know the culprit and exact cards, but you must stay SILENT! Guide investigators using ONLY the 6 Scene Clue Tiles.",
        accent: "text-brass",
      };
    case "culprit":
      return {
        title: isId ? "Pelaku Utama" : "The Culprit",
        desc: isId
          ? "Pilih diam-diam 1 Metode + 1 Bukti dari kartumu sendiri, lalu alihkan kecurigaan ke pemain lain!"
          : "Secretly pick 1 Method + 1 Key Evidence from your own display, then misdirect the investigators!",
        accent: "text-crimson",
      };
    case "accomplice":
      return {
        title: isId ? "Kaki Tangan" : "Accomplice",
        desc: isId
          ? "Kamu mengetahui pelaku & bukti asli! Lindungi Pelaku Utama agar para penyidik kehabisan lencana!"
          : "You secretly know the Culprit and their cards! Throw investigators off the scent!",
        accent: "text-crimson",
      };
    default:
      return {
        title: isId ? "Penyidik" : "Investigator",
        desc: isId
          ? "Baca 6 kartu TKP dari Ilmuwan Forensik dan gunakan 1 Lencana Emas untuk menebak Metode + Bukti yang tepat!"
          : "Decipher the 6 Forensic Scene clues and spend your 1 Golden Badge to name the exact Method + Evidence!",
        accent: "text-cobalt",
      };
  }
}

export default function DeceptionGame({ session }: GameComponentProps) {
  const { liteMode, locale } = useSettings();
  const isId = locale === "id";
  const state = session.publicState as DeceptionPublicState | null;
  const myOnlineSecret = session.myPrivateState as DeceptionPrivateState | null;

  const [onlineHolding, setOnlineHolding] = useState(false);
  const [localCulpritUnlocked, setLocalCulpritUnlocked] = useState(false);
  const [localForensicUnlocked, setLocalForensicUnlocked] = useState(false);

  // Culprit setup picks
  const [chosenMethod, setChosenMethod] = useState<string | null>(null);
  const [chosenEvidence, setChosenEvidence] = useState<string | null>(null);

  // Investigation accusation draft
  const [accuseOpen, setAccuseOpen] = useState(false);
  const [accuserIdLocal, setAccuserIdLocal] = useState<string | null>(null);
  const [accuseSuspect, setAccuseSuspect] = useState<string | null>(null);
  const [accuseMethod, setAccuseMethod] = useState<string | null>(null);
  const [accuseEvidence, setAccuseEvidence] = useState<string | null>(null);

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const forensicPlayer = playerMap.get(state.forensicId);

  // ====================== GAME OVER ======================
  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("deception-hong-kong")}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  // ====================== PHASE 1: ROLE BRIEFING ======================
  if (session.phase === "reveal_roles") {
    if (session.mode === "local") {
      const nextId = state.playerOrder.find(
        (id) => !state.revealedPlayerIds.includes(id)
      );
      const nextPlayer = nextId ? playerMap.get(nextId) : null;
      if (nextPlayer) {
        const priv = session.getLocalPrivateState(
          nextPlayer.id
        ) as DeceptionPrivateState | null;
        const meta = priv ? roleMeta(priv.role, isId) : null;
        const culpritName = priv?.culpritId
          ? playerMap.get(priv.culpritId)?.nickname
          : null;

        return (
          <div className="h-full overflow-y-auto flex items-center justify-center">
            <PrivacyShield
              key={nextPlayer.id}
              player={nextPlayer}
              subtitle={
                isId
                  ? `Pemain ${state.revealedPlayerIds.length + 1}/${state.playerOrder.length} — tahan kartu untuk melihat peran kasusmu.`
                  : `Agent ${state.revealedPlayerIds.length + 1} of ${state.playerOrder.length} — hold to inspect your confidential role.`
              }
              onConfirm={() => {
                soundFx.play("cardDeal");
                void session.dispatch({
                  type: "CONFIRM_ROLE",
                  payload: { playerId: nextPlayer.id },
                });
              }}
              renderSecret={() =>
                meta ? (
                  <div className="space-y-3 py-2">
                    <p className={cn("font-display text-2xl font-bold", meta.accent)}>
                      {meta.title}
                    </p>
                    <p className="text-xs text-ink-secondary max-w-xs mx-auto leading-relaxed">
                      {meta.desc}
                    </p>
                    {culpritName && priv?.role !== "culprit" && (
                      <div className="rounded-xl bg-crimson/15 border border-crimson/35 px-3 py-1.5 text-xs font-bold text-crimson">
                        {isId ? `Pelaku Utama: ${culpritName}` : `Culprit: ${culpritName}`}
                      </div>
                    )}
                  </div>
                ) : null
              }
            />
          </div>
        );
      }
    }

    const ready = Boolean(
      session.me && state.revealedPlayerIds.includes(session.me.id)
    );
    const meta = myOnlineSecret ? roleMeta(myOnlineSecret.role, isId) : null;
    const culpritName = myOnlineSecret?.culpritId
      ? playerMap.get(myOnlineSecret.culpritId)?.nickname
      : null;

    return (
      <div className="h-full overflow-y-auto px-4 py-6 flex flex-col items-center justify-between max-w-md mx-auto">
        <div className="text-center space-y-2">
          <span className="font-mono text-xs uppercase px-3 py-1 rounded-full bg-table-elevated text-brass border border-white/10">
            {state.revealedPlayerIds.length}/{state.playerOrder.length}{" "}
            {isId ? "Siap" : "Ready"}
          </span>
          <h2 className="font-display text-2xl font-bold">
            {isId ? "Berkas Peran Rahasia" : "Confidential Role Dossier"}
          </h2>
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
                <p className="font-display text-xl font-bold">
                  {isId ? "Tahan untuk Melihat" : "Hold to Reveal"}
                </p>
              </div>
              <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-3xl p-6 flex flex-col items-center justify-center text-center border-2 border-brass bg-[#161E28] space-y-2">
                {onlineHolding && meta && (
                  <>
                    <p className={cn("font-display text-2xl font-bold", meta.accent)}>
                      {meta.title}
                    </p>
                    <p className="text-xs text-ink-secondary">{meta.desc}</p>
                    {culpritName && myOnlineSecret?.role !== "culprit" && (
                      <p className="text-xs font-bold text-crimson bg-crimson/15 px-3 py-1 rounded-lg">
                        {isId ? `Pelaku: ${culpritName}` : `Culprit: ${culpritName}`}
                      </p>
                    )}
                  </>
                )}
              </div>
            </motion.div>
          </div>
        </div>

        <Button
          variant={ready ? "secondary" : "primary"}
          size="lg"
          disabled={ready || session.isBusy}
          onClick={() => {
            soundFx.play("voteLock");
            void session.dispatch({ type: "CONFIRM_ROLE" });
          }}
          className="w-full"
        >
          {ready ? (
            <>
              <Check className="w-4 h-4 text-emerald" />
              {isId ? "Menunggu Pemain Lain..." : "Waiting for Others..."}
            </>
          ) : (
            <>
              <Eye className="w-4 h-4" />
              {isId ? "Saya Sudah Paham" : "Confirm Role"}
            </>
          )}
        </Button>
      </div>
    );
  }

  // Helper to resolve culprit & truth privately
  const forensicPriv =
    session.mode === "local"
      ? (session.getLocalPrivateState(state.forensicId) as DeceptionPrivateState | null)
      : myOnlineSecret;

  // ====================== PHASE 2: CULPRIT PICKS METHOD + EVIDENCE ======================
  if (session.phase === "culprit_setup") {
    const culpritId =
      session.mode === "local"
        ? forensicPriv?.culpritId ?? state.suspectIds[0]
        : myOnlineSecret?.role === "culprit"
          ? session.me?.id ?? null
          : null;
    const culpritPlayer = culpritId ? playerMap.get(culpritId) : null;

    if (session.mode === "local" && culpritPlayer && !localCulpritUnlocked) {
      return (
        <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-crimson/15 border border-crimson/35 text-xs text-crimson font-semibold">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{isId ? "Semua Tutup Mata — Kecuali Pelaku" : "Everyone Close Eyes — Culprit Turn"}</span>
          </div>
          <AvatarBadge avatar={culpritPlayer.avatar} color={culpritPlayer.color} size="lg" isActiveTurn />
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold">
              {isId ? "Berikan perangkat ke" : "Pass to"}{" "}
              <span className="text-crimson">{culpritPlayer.nickname}</span>
            </h2>
            <p className="text-sm text-ink-secondary">
              {isId
                ? "Pilih rahasia 1 Metode + 1 Bukti dari kartu milikmu!"
                : "Secretly select 1 Method + 1 Key Evidence from your display!"}
            </p>
          </div>
          <Button
            variant="danger"
            size="lg"
            className="w-full"
            onClick={() => {
              soundFx.play("cardFlip");
              setLocalCulpritUnlocked(true);
            }}
          >
            {isId ? "Buka Pilihan Pelaku" : "Open Culprit Display"}
          </Button>
        </div>
      );
    }

    if (!culpritId) {
      return (
        <div className="h-full flex items-center justify-center px-4">
          <div className="surface-card max-w-md w-full rounded-3xl p-6 text-center space-y-3">
            <FileSearch className="w-10 h-10 text-crimson mx-auto" />
            <h2 className="font-display text-xl font-bold">
              {isId ? "Pelaku Sedang Menyusun Kasus..." : "The Culprit Is Setting the Scene..."}
            </h2>
            <p className="text-sm text-ink-secondary">
              {isId
                ? "Tunggu sebentar sementara Pelaku memilih Metode dan Bukti rahasia."
                : "Hold tight while the Culprit secretly locks in 1 Method and 1 Key Evidence."}
            </p>
          </div>
        </div>
      );
    }

    const culpritDisplay = state.displays[culpritId];
    return (
      <div className="h-full overflow-y-auto px-3 sm:px-4 py-4 max-w-2xl mx-auto space-y-4">
        <div className="surface-card rounded-2xl p-4 text-center space-y-1 border-crimson/40">
          <p className="font-mono text-xs uppercase text-crimson font-bold">
            {isId ? "Pilihan Rahasia Pelaku" : "Culprit Secret Selection"}
          </p>
          <p className="text-xs text-ink-secondary">
            {isId
              ? "Pilih 1 Metode + 1 Bukti. Hanya Ilmuwan Forensik yang akan mengetahuinya!"
              : "Pick 1 Method + 1 Evidence. Only the Forensic Scientist will see your choice!"}
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-mono uppercase text-crimson font-bold">
            {isId ? "1. Pilih Metode" : "1. Select Method"}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {culpritDisplay.methods.map((c, idx) => (
              <DealtCard
                key={c.id}
                index={idx}
                interactive
                selected={chosenMethod === c.id}
                onClick={() => {
                  soundFx.play("tap");
                  setChosenMethod(c.id);
                }}
                className={cn(
                  "surface-card rounded-xl p-3 text-left flex items-center gap-2.5 border cursor-pointer",
                  chosenMethod === c.id
                    ? "border-crimson bg-crimson/18"
                    : "border-white/10"
                )}
              >
                <CaseCardIcon glyphKey={c.glyph} className="w-4 h-4 text-crimson" />
                <span className="text-xs font-semibold">{isId ? c.idText : c.en}</span>
              </DealtCard>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-mono uppercase text-cobalt font-bold">
            {isId ? "2. Pilih Bukti Kunci" : "2. Select Key Evidence"}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {culpritDisplay.evidences.map((c, idx) => (
              <DealtCard
                key={c.id}
                index={idx}
                interactive
                selected={chosenEvidence === c.id}
                onClick={() => {
                  soundFx.play("tap");
                  setChosenEvidence(c.id);
                }}
                className={cn(
                  "surface-card rounded-xl p-3 text-left flex items-center gap-2.5 border cursor-pointer",
                  chosenEvidence === c.id
                    ? "border-cobalt bg-cobalt/18"
                    : "border-white/10"
                )}
              >
                <CaseCardIcon glyphKey={c.glyph} className="w-4 h-4 text-cobalt" />
                <span className="text-xs font-semibold">{isId ? c.idText : c.en}</span>
              </DealtCard>
            ))}
          </div>
        </div>

        <Button
          variant="danger"
          size="lg"
          disabled={!chosenMethod || !chosenEvidence || session.isBusy}
          onClick={() => {
            if (!chosenMethod || !chosenEvidence) return;
            soundFx.play("voteLock");
            void session.dispatch({
              type: "SELECT_SOLUTION",
              payload: { methodId: chosenMethod, evidenceId: chosenEvidence },
            });
            setLocalCulpritUnlocked(false);
          }}
          className="w-full"
        >
          {isId ? "Kunci Metode & Bukti Rahasia" : "Lock Secret Method & Evidence"}
        </Button>
      </div>
    );
  }

  // ====================== PHASE 3: FORENSIC SCIENTIST PLACES 6 SCENE MARKERS ======================
  const isForensicHere =
    session.mode === "local"
      ? session.phase === "forensic_markers"
      : session.me?.id === state.forensicId;

  if (session.phase === "forensic_markers") {
    if (session.mode === "local" && forensicPlayer && !localForensicUnlocked) {
      return (
        <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brass/18 border border-brass/40 text-xs text-brass font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{isId ? "Giliran Ilmuwan Forensik" : "Forensic Scientist Turn"}</span>
          </div>
          <AvatarBadge avatar={forensicPlayer.avatar} color={forensicPlayer.color} size="lg" isActiveTurn />
          <h2 className="font-display text-2xl font-bold">
            {isId ? "Berikan perangkat ke" : "Pass to"}{" "}
            <span className="text-brass">{forensicPlayer.nickname}</span>
          </h2>
          <p className="text-sm text-ink-secondary">
            {isId
              ? "Lihat Metode & Bukti pelaku lalu pasang 6 penanda pada Kartu TKP tanpa berbicara!"
              : "Inspect the Culprit's secret pair and place 6 silent Scene Tile markers!"}
          </p>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => {
              soundFx.play("cardFlip");
              setLocalForensicUnlocked(true);
            }}
          >
            {isId ? "Buka Meja Forensik" : "Open Forensic Board"}
          </Button>
        </div>
      );
    }

    if (!isForensicHere) {
      return (
        <div className="h-full flex items-center justify-center px-4">
          <div className="surface-card max-w-md w-full rounded-3xl p-6 text-center space-y-3">
            <FileSearch className="w-10 h-10 text-brass mx-auto" />
            <h2 className="font-display text-xl font-bold">
              {forensicPlayer?.nickname}{" "}
              {isId ? "Sedang Memasang Petunjuk TKP..." : "Is Placing Forensic Markers..."}
            </h2>
            <p className="text-sm text-ink-secondary">
              {Object.keys(state.markers).length}/6{" "}
              {isId ? "kartu TKP telah ditandai." : "scene tiles marked."}
            </p>
          </div>
        </div>
      );
    }

    const culpritObj = forensicPriv?.culpritId
      ? playerMap.get(forensicPriv.culpritId)
      : null;
    const solDisplay = forensicPriv?.culpritId
      ? state.displays[forensicPriv.culpritId]
      : null;
    const solMethod = solDisplay?.methods.find(
      (c) => c.id === forensicPriv?.solutionMethodId
    );
    const solEvidence = solDisplay?.evidences.find(
      (c) => c.id === forensicPriv?.solutionEvidenceId
    );
    const markedCount = state.activeSceneTiles.filter(
      (t) => typeof state.markers[t.id] === "number"
    ).length;

    return (
      <div className="h-full flex flex-col max-w-4xl mx-auto w-full px-3 sm:px-4 py-2.5 gap-2.5">
        <div className="surface-card rounded-2xl p-3.5 border border-brass/50 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div>
            <p className="font-mono text-[11px] uppercase text-brass font-bold">
              {isId ? "Rahasia Forensik (Jangan Bicara!)" : "Forensic Eyes Only (Stay Silent!)"}
            </p>
            <p className="text-xs sm:text-sm font-bold text-ink-primary mt-0.5">
              {culpritObj?.nickname}:{" "}
              <span className="text-crimson">
                {solMethod ? (isId ? solMethod.idText : solMethod.en) : "—"}
              </span>{" "}
              +{" "}
              <span className="text-cobalt">
                {solEvidence ? (isId ? solEvidence.idText : solEvidence.en) : "—"}
              </span>
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-brass">
            {markedCount}/6
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 content-start">
          {state.activeSceneTiles.map((tile) => {
            const picked = state.markers[tile.id];
            return (
              <div key={tile.id} className="surface-card rounded-2xl p-3 space-y-2">
                <p className="font-mono text-[11px] uppercase text-brass font-bold">
                  {isId ? tile.titleId : tile.titleEn}
                </p>
                <div className="space-y-1">
                  {tile.options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        soundFx.play("tap");
                        void session.dispatch({
                          type: "SET_SCENE_MARKER",
                          payload: { tileId: tile.id, optionIndex: idx },
                        });
                      }}
                      className={cn(
                        "w-full min-h-[36px] px-2.5 py-1.5 rounded-lg text-left text-xs font-medium border flex items-center justify-between cursor-pointer",
                        picked === idx
                          ? "bg-brass text-[#12161D] border-brass font-bold"
                          : "bg-table-elevated/70 text-ink-secondary border-white/8 hover:text-ink-primary"
                      )}
                    >
                      <span>{isId ? opt.idText : opt.en}</span>
                      {picked === idx && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="shrink-0 surface-card rounded-2xl p-3">
          <Button
            variant="primary"
            size="lg"
            disabled={markedCount < state.activeSceneTiles.length || session.isBusy}
            onClick={() => {
              soundFx.play("turnAlert");
              void session.dispatch({ type: "PUBLISH_MARKERS" });
              setLocalForensicUnlocked(false);
            }}
            className="w-full"
          >
            {isId
              ? "Tampilkan 6 Petunjuk & Mulai Investigasi!"
              : "Publish 6 Clues & Open Investigation!"}
          </Button>
        </div>
      </div>
    );
  }

  // ====================== PHASE 4: TABLE INVESTIGATION & BADGE ACCUSATIONS ======================
  const wrongCount = state.accusationLog.filter((a) => !a.solved).length;
  const canSwapAsForensic =
    state.swapsRemaining > 0 &&
    (session.mode === "local" || session.me?.id === state.forensicId);

  const availableAccusers = state.suspectIds.filter((id) => state.badgeAvailable[id]);
  const myOnlineCanAccuse =
    session.mode === "online" &&
    Boolean(session.me && state.badgeAvailable[session.me.id]);

  return (
    <div className="h-full flex flex-col max-w-6xl mx-auto w-full px-2.5 sm:px-4 py-2.5 gap-2.5">
      {/* Header Bar */}
      <div className="surface-card rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <FileSearch className="w-4 h-4 text-brass" />
          <span className="font-display text-sm font-bold text-ink-primary">
            {isId ? "Papan Investigasi" : "Forensic Investigation"}
          </span>
          <span className="text-[11px] font-mono text-ink-muted">
            • {forensicPlayer?.nickname} ({isId ? "Diam" : "Silent"})
          </span>
        </div>
        <div className="flex items-center gap-2">
          <CountdownPill endsAt={state.turnEndsAt} />
          <span className="px-2.5 py-1 rounded-lg bg-brass/18 text-brass font-mono text-xs font-bold inline-flex items-center gap-1">
            <Award className="w-3.5 h-3.5" />
            {availableAccusers.length} {isId ? "Lencana" : "Badges"}
          </span>
        </div>
      </div>

      {/* Notice */}
      <ShakeBox
        triggerKey={wrongCount}
        className="surface-inset rounded-xl px-3.5 py-2 text-xs text-ink-secondary flex items-center gap-2 shrink-0"
      >
        <Sparkles className="w-3.5 h-3.5 text-brass shrink-0" />
        <span>{state.notice}</span>
      </ShakeBox>

      {/* Main Split: 6 Scene Clue Tiles + Suspect Displays */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-0.5">
        {/* 6 Marked Scene Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {state.activeSceneTiles.map((tile) => {
            const markIdx = state.markers[tile.id];
            const markedOpt =
              typeof markIdx === "number" ? tile.options[markIdx] : null;
            return (
              <div
                key={tile.id}
                className="surface-card rounded-2xl p-2.5 space-y-1.5 border border-brass/35 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="font-mono text-[10px] uppercase text-ink-muted font-bold leading-tight">
                    {isId ? tile.titleId : tile.titleEn}
                  </span>
                  {canSwapAsForensic && !tile.fixed && (
                    <button
                      type="button"
                      title={isId ? "Ganti Kartu TKP" : "Swap Scene Tile"}
                      onClick={() => {
                        soundFx.play("cardDeal");
                        void session.dispatch({
                          type: "SWAP_SCENE_TILE",
                          payload: { tileId: tile.id },
                        });
                      }}
                      className="text-brass hover:text-ink-primary cursor-pointer p-0.5"
                    >
                      <RefreshCw className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {markedOpt ? (
                  <p className="inline-flex items-center gap-1.5 font-display text-xs sm:text-sm font-bold text-brass">
                    <span className="w-2 h-2 rounded-full bg-brass shrink-0" />
                    <span>{isId ? markedOpt.idText : markedOpt.en}</span>
                  </p>
                ) : canSwapAsForensic ? (
                  <div className="space-y-1">
                    {tile.options.map((o, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          void session.dispatch({
                            type: "SET_SCENE_MARKER",
                            payload: { tileId: tile.id, optionIndex: idx },
                          })
                        }
                        className="w-full text-left text-[10px] px-1.5 py-0.5 rounded bg-table-elevated hover:bg-brass hover:text-[#12161D] cursor-pointer"
                      >
                        {isId ? o.idText : o.en}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-ink-muted italic">
                    {isId ? "Menandai..." : "Marking..."}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Suspects' Public Method & Evidence Displays */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {state.suspectIds.map((sid) => {
            const p = playerMap.get(sid);
            const disp = state.displays[sid];
            if (!p || !disp) return null;
            const hasBadge = state.badgeAvailable[sid];
            const isTargetSuspect = accuseOpen && accuseSuspect === sid;

            return (
              <div
                key={sid}
                className={cn(
                  "surface-card rounded-2xl p-3 space-y-2.5",
                  isTargetSuspect && "ring-2 ring-brass"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <AvatarBadge avatar={p.avatar} color={p.color} size="xs" />
                    <span className="text-xs font-bold truncate">{p.nickname}</span>
                  </div>
                  <span
                    className={cn(
                      "font-mono text-[10px] px-1.5 py-0.5 rounded font-bold",
                      hasBadge
                        ? "bg-brass/20 text-brass"
                        : "bg-white/6 text-ink-muted line-through"
                    )}
                  >
                    {isId ? "Lencana" : "Badge"}
                  </span>
                </div>

                {/* Methods (Crimson) */}
                <div className="space-y-1">
                  <p className="text-[10px] font-mono uppercase text-crimson font-bold">
                    {isId ? "Metode" : "Methods"}
                  </p>
                  <div className="grid grid-cols-2 gap-1">
                    {disp.methods.map((m) => {
                      const picked =
                        accuseOpen && accuseSuspect === sid && accuseMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          disabled={!accuseOpen}
                          onClick={() => {
                            soundFx.play("tap");
                            setAccuseSuspect(sid);
                            setAccuseMethod(m.id);
                            if (accuseSuspect !== sid) setAccuseEvidence(null);
                          }}
                          className={cn(
                            "px-2 py-1.5 rounded-lg border text-left text-[11px] flex items-center gap-1.5 transition-colors",
                            accuseOpen ? "cursor-pointer" : "cursor-default",
                            picked
                              ? "bg-crimson text-white border-crimson font-bold"
                              : "bg-crimson/10 border-crimson/25 text-ink-primary"
                          )}
                        >
                          <CaseCardIcon glyphKey={m.glyph} className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{isId ? m.idText : m.en}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Key Evidences (Cobalt) */}
                <div className="space-y-1">
                  <p className="text-[10px] font-mono uppercase text-cobalt font-bold">
                    {isId ? "Bukti Kunci" : "Key Evidence"}
                  </p>
                  <div className="grid grid-cols-2 gap-1">
                    {disp.evidences.map((e) => {
                      const picked =
                        accuseOpen && accuseSuspect === sid && accuseEvidence === e.id;
                      return (
                        <button
                          key={e.id}
                          type="button"
                          disabled={!accuseOpen}
                          onClick={() => {
                            soundFx.play("tap");
                            setAccuseSuspect(sid);
                            setAccuseEvidence(e.id);
                            if (accuseSuspect !== sid) setAccuseMethod(null);
                          }}
                          className={cn(
                            "px-2 py-1.5 rounded-lg border text-left text-[11px] flex items-center gap-1.5 transition-colors",
                            accuseOpen ? "cursor-pointer" : "cursor-default",
                            picked
                              ? "bg-cobalt text-white border-cobalt font-bold"
                              : "bg-cobalt/10 border-cobalt/25 text-ink-primary"
                          )}
                        >
                          <CaseCardIcon glyphKey={e.glyph} className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{isId ? e.idText : e.en}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Golden Badge Accusation Dock */}
      <div className="shrink-0 surface-card rounded-2xl p-3 space-y-2.5">
        {!accuseOpen ? (
          <div className="flex flex-wrap gap-2">
            {(session.mode === "local"
              ? availableAccusers.length > 0
              : myOnlineCanAccuse) && (
              <Button
                variant="primary"
                size="lg"
                className="flex-1"
                onClick={() => {
                  soundFx.play("turnAlert");
                  setAccuseOpen(true);
                  setAccuserIdLocal(availableAccusers[0] ?? null);
                }}
              >
                <Award className="w-4 h-4" />
                {isId ? "Gunakan Lencana Emas — Tuduh Pelaku!" : "Spend Golden Badge — Solve Case!"}
              </Button>
            )}
            {(session.mode === "local" || session.isHost) && (
              <Button
                variant="ghost"
                size="lg"
                onClick={() => void session.dispatch({ type: "CONCLUDE_UNSOLVED" })}
                className="text-crimson"
              >
                {isId ? "Tutup Kasus (Gagal)" : "Case Cold"}
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {session.mode === "local" && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-mono text-ink-muted mr-1">
                  {isId ? "Penuduh:" : "Accuser:"}
                </span>
                {availableAccusers.map((id) => {
                  const p = playerMap.get(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setAccuserIdLocal(id)}
                      className={cn(
                        "min-h-[34px] px-2.5 rounded-lg text-xs font-semibold border cursor-pointer",
                        accuserIdLocal === id
                          ? "bg-brass text-[#12161D] border-brass"
                          : "bg-table-elevated text-ink-secondary border-white/10"
                      )}
                    >
                      {p?.nickname}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-ink-secondary">
                {accuseSuspect && accuseMethod && accuseEvidence
                  ? isId
                    ? `Tuduh ${playerMap.get(accuseSuspect)?.nickname}!`
                    : `Ready to accuse ${playerMap.get(accuseSuspect)?.nickname}!`
                  : isId
                    ? "Ketuk 1 Metode (merah) + 1 Bukti (biru) pada tersangka yang SAMA di atas!"
                    : "Tap 1 Method (red) + 1 Evidence (blue) on the SAME suspect above!"}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAccuseOpen(false);
                    setAccuseSuspect(null);
                    setAccuseMethod(null);
                    setAccuseEvidence(null);
                  }}
                >
                  {isId ? "Batal" : "Cancel"}
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  disabled={!accuseSuspect || !accuseMethod || !accuseEvidence || session.isBusy}
                  onClick={() => {
                    if (!accuseSuspect || !accuseMethod || !accuseEvidence) return;
                    soundFx.play("voteLock");
                    void session.dispatch({
                      type: "MAKE_ACCUSATION",
                      payload: {
                        accuserId:
                          session.mode === "local"
                            ? accuserIdLocal ?? undefined
                            : undefined,
                        suspectId: accuseSuspect,
                        methodId: accuseMethod,
                        evidenceId: accuseEvidence,
                      },
                    });
                    setAccuseOpen(false);
                    setAccuseSuspect(null);
                    setAccuseMethod(null);
                    setAccuseEvidence(null);
                  }}
                >
                  <Award className="w-4 h-4" />
                  {isId ? "Ajukan Tuduhan!" : "Submit Accusation!"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
