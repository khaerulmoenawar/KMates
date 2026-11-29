"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  BookOpen,
  Check,
  Crosshair,
  Eye,
  EyeOff,
  Gavel,
  Ghost,
  Moon,
  ShieldCheck,
  Skull,
  Sparkles,
  Sun,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { PrivacyShield } from "@/components/session/privacy-shield";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { CountdownPill } from "@/components/ui/countdown-pill";
import { ClocktowerRoleIcon } from "@/components/ui/game-vector-glyph";
import { ShakeBox } from "@/components/ui/phase-stage";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { cn } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import type {
  ClocktowerPrivateState,
  ClocktowerPublicState,
} from "./engine";
import { CLOCKTOWER_ROLES } from "./roles";

export default function ClocktowerGame({ session }: GameComponentProps) {
  const { liteMode, locale } = useSettings();
  const isId = locale === "id";
  const state = session.publicState as ClocktowerPublicState | null;
  const myOnlineSecret = session.myPrivateState as ClocktowerPrivateState | null;

  const [onlineHolding, setOnlineHolding] = useState(false);
  const [showGrimoirePeek, setShowGrimoirePeek] = useState(false);
  const [localNightUnlockKey, setLocalNightUnlockKey] = useState<string | null>(null);
  const [nightTargets, setNightTargets] = useState<string[]>([]);

  // Day nomination / Slayer draft
  const [selectedSuspect, setSelectedSuspect] = useState<string | null>(null);
  const [localActorId, setLocalActorId] = useState<string | null>(null);

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));

  // ====================== GAME OVER ======================
  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("blood-on-the-clocktower")}
          onReturnToLobby={() => void session.returnToLobby()}
          extraContent={
            state.finalRoles ? (
              <div className="surface-card rounded-2xl p-4 space-y-2.5">
                <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink-secondary">
                  {isId ? "Grimoire Lengkap" : "Full Town Grimoire"}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {state.seatOrder.map((pid) => {
                    const p = playerMap.get(pid);
                    const r = CLOCKTOWER_ROLES[state.finalRoles![pid]];
                    if (!p || !r) return null;
                    return (
                      <div
                        key={pid}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-table-elevated/60 border border-white/6"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <AvatarBadge avatar={p.avatar} color={p.color} size="xs" />
                          <span className="text-xs font-semibold truncate">{p.nickname}</span>
                        </div>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2 py-0.5 rounded-md",
                            r.team === "evil"
                              ? "bg-crimson/20 text-crimson"
                              : "bg-cobalt/20 text-cobalt"
                          )}
                        >
                          <ClocktowerRoleIcon roleId={state.finalRoles![pid]} className="w-3.5 h-3.5" />
                          {isId ? r.nameId : r.nameEn}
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

  // ====================== PHASE 1: SECRET ROLE BRIEFING ======================
  if (session.phase === "reveal_roles") {
    if (session.mode === "local") {
      const nextId = state.seatOrder.find(
        (id) => !state.revealedPlayerIds.includes(id)
      );
      const nextPlayer = nextId ? playerMap.get(nextId) : null;
      if (nextPlayer) {
        const priv = session.getLocalPrivateState(
          nextPlayer.id
        ) as ClocktowerPrivateState | null;
        const meta = priv ? CLOCKTOWER_ROLES[priv.role] : null;
        const allyNames = (priv?.evilAllyIds ?? [])
          .map((id) => playerMap.get(id)?.nickname)
          .filter(Boolean);

        return (
          <div className="h-full overflow-y-auto flex items-center justify-center">
            <PrivacyShield
              key={nextPlayer.id}
              player={nextPlayer}
              subtitle={
                isId
                  ? `Warga ${state.revealedPlayerIds.length + 1}/${state.seatOrder.length} — tahan kartu untuk melihat peran Grimoire-mu.`
                  : `Villager ${state.revealedPlayerIds.length + 1} of ${state.seatOrder.length} — hold to inspect your secret role.`
              }
              onConfirm={() => {
                soundFx.play("cardDeal");
                void session.dispatch({
                  type: "CONFIRM_ROLE",
                  payload: { playerId: nextPlayer.id },
                });
              }}
              renderSecret={() =>
                meta && priv ? (
                  <div className="space-y-3 py-2">
                    <div
                      className={cn(
                        "w-12 h-12 rounded-2xl mx-auto flex items-center justify-center border",
                        meta.team === "evil"
                          ? "bg-crimson/15 border-crimson/35 text-crimson"
                          : "bg-brass/15 border-brass/35 text-brass"
                      )}
                    >
                      <ClocktowerRoleIcon roleId={priv.role} className="w-6 h-6" />
                    </div>
                    <p
                      className={cn(
                        "font-display text-2xl font-bold",
                        meta.team === "evil" ? "text-crimson" : "text-brass"
                      )}
                    >
                      {isId ? meta.nameId : meta.nameEn}
                    </p>
                    <p className="text-xs text-ink-secondary max-w-xs mx-auto leading-relaxed">
                      {isId ? meta.abilityId : meta.abilityEn}
                    </p>
                    {allyNames.length > 0 && (
                      <div className="rounded-xl bg-crimson/15 border border-crimson/35 px-3 py-1.5 text-xs text-crimson font-semibold">
                        {isId ? "Sekutu Jahat:" : "Evil Allies:"} {allyNames.join(", ")}
                      </div>
                    )}
                    {priv && priv.evilBluffRoles.length > 0 && (
                      <p className="text-[11px] text-ink-muted">
                        {isId ? "Peran samaran aman:" : "Safe Evil bluffs:"}{" "}
                        {priv.evilBluffRoles
                          .map((r) =>
                            isId ? CLOCKTOWER_ROLES[r].nameId : CLOCKTOWER_ROLES[r].nameEn
                          )
                          .join(", ")}
                      </p>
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
    const meta = myOnlineSecret ? CLOCKTOWER_ROLES[myOnlineSecret.role] : null;
    const allyNames = (myOnlineSecret?.evilAllyIds ?? [])
      .map((id) => playerMap.get(id)?.nickname)
      .filter(Boolean);

    return (
      <div className="h-full overflow-y-auto px-4 py-6 flex flex-col items-center justify-between max-w-md mx-auto">
        <div className="text-center space-y-2">
          <span className="font-mono text-xs uppercase px-3 py-1 rounded-full bg-table-elevated text-brass border border-white/10">
            {state.revealedPlayerIds.length}/{state.seatOrder.length}{" "}
            {isId ? "Siap" : "Ready"}
          </span>
          <h2 className="font-display text-2xl font-bold">
            {isId ? "Token Peran Grimoire" : "Grimoire Role Token"}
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
            className="touch-surface relative w-full min-h-[250px] cursor-pointer rounded-3xl"
          >
            <motion.div
              animate={{ rotateY: onlineHolding ? 180 : 0 }}
              transition={
                liteMode
                  ? { duration: 0.08 }
                  : { type: "spring", stiffness: 280, damping: 24 }
              }
              className="preserve-3d relative w-full min-h-[250px]"
            >
              <div className="backface-hidden surface-card absolute inset-0 rounded-3xl p-6 flex flex-col items-center justify-center text-center gap-3">
                <EyeOff className="w-8 h-8 text-brass" />
                <p className="font-display text-xl font-bold">
                  {isId ? "Tahan untuk Melihat" : "Hold to Reveal"}
                </p>
              </div>
              <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-3xl p-6 flex flex-col items-center justify-center text-center border-2 border-brass bg-[#161E28] space-y-2">
                {onlineHolding && meta && myOnlineSecret && (
                  <>
                    <div
                      className={cn(
                        "w-11 h-11 rounded-2xl flex items-center justify-center border",
                        meta.team === "evil"
                          ? "bg-crimson/15 border-crimson/35 text-crimson"
                          : "bg-brass/15 border-brass/35 text-brass"
                      )}
                    >
                      <ClocktowerRoleIcon roleId={myOnlineSecret.role} className="w-5 h-5" />
                    </div>
                    <p
                      className={cn(
                        "font-display text-2xl font-bold",
                        meta.team === "evil" ? "text-crimson" : "text-brass"
                      )}
                    >
                      {isId ? meta.nameId : meta.nameEn}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {isId ? meta.abilityId : meta.abilityEn}
                    </p>
                    {allyNames.length > 0 && (
                      <p className="text-xs font-bold text-crimson">
                        {isId ? "Sekutu:" : "Allies:"} {allyNames.join(", ")}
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
              {isId ? "Menunggu Warga Lain..." : "Waiting for Villagers..."}
            </>
          ) : (
            <>
              <Eye className="w-4 h-4" />
              {isId ? "Saya Sudah Paham" : "Enter the Village"}
            </>
          )}
        </Button>
      </div>
    );
  }

  // ====================== PHASE 2: NIGHT POWERS ======================
  if (session.phase === "night") {
    const nextLocalActorId =
      session.mode === "local"
        ? state.nightPendingIds.find((id) => !state.nightSubmittedIds.includes(id)) ?? null
        : null;
    const localActor = nextLocalActorId ? playerMap.get(nextLocalActorId) : null;
    const nightGateKey = `${state.nightNumber}_${nextLocalActorId ?? ""}`;

    if (
      session.mode === "local" &&
      localActor &&
      localNightUnlockKey !== nightGateKey
    ) {
      return (
        <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-table-elevated border border-white/10 text-xs text-brass">
            <Moon className="w-3.5 h-3.5" />
            <span>
              {isId ? `Malam ${state.nightNumber}` : `Night ${state.nightNumber}`}
            </span>
          </div>
          <AvatarBadge avatar={localActor.avatar} color={localActor.color} size="lg" isActiveTurn />
          <h2 className="font-display text-2xl font-bold">
            {isId ? "Berikan perangkat ke" : "Wake"}{" "}
            <span style={{ color: localActor.color }}>{localActor.nickname}</span>
          </h2>
          <p className="text-sm text-ink-secondary">
            {isId
              ? "Gunakan kemampuan malam rahasiamu lalu oper kembali!"
              : "Perform your secret midnight ability without anyone watching!"}
          </p>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => {
              soundFx.play("cardFlip");
              setLocalNightUnlockKey(nightGateKey);
              setNightTargets([]);
            }}
          >
            {isId ? `Saya ${localActor.nickname} — Bangun` : `I'm ${localActor.nickname} — Awaken`}
          </Button>
        </div>
      );
    }

    const actingId = session.mode === "local" ? nextLocalActorId : session.me?.id ?? null;
    const priv: ClocktowerPrivateState | null =
      session.mode === "local"
        ? ((actingId ? session.getLocalPrivateState(actingId) : null) as ClocktowerPrivateState | null)
        : myOnlineSecret;
    const meta = priv ? CLOCKTOWER_ROLES[priv.role] : null;
    const needsPick = Boolean(priv?.needsNightAction && priv.nightTargetCount > 0);
    const neededCount = priv?.nightTargetCount ?? 0;

    const toggleNightTarget = (pid: string) => {
      soundFx.play("tap");
      setNightTargets((prev) => {
        if (prev.includes(pid)) return prev.filter((id) => id !== pid);
        if (prev.length >= neededCount) return [...prev.slice(1), pid];
        return [...prev, pid];
      });
    };

    return (
      <div className="h-full flex flex-col max-w-2xl mx-auto w-full px-3 sm:px-4 py-3 gap-3 justify-between">
        <div className="surface-card rounded-2xl p-4 flex items-center justify-between gap-2 border border-white/10">
          <div className="flex items-center gap-2.5">
            <Moon className="w-5 h-5 text-brass" />
            <div>
              <p className="font-mono text-xs uppercase text-brass font-bold">
                {isId ? `Malam ${state.nightNumber}` : `Night ${state.nightNumber}`}
              </p>
              <p className="text-xs text-ink-secondary">
                {state.nightSubmittedIds.length}/{state.nightPendingIds.length}{" "}
                {isId ? "aksi malam selesai" : "night powers locked"}
              </p>
            </div>
          </div>
          <CountdownPill endsAt={state.turnEndsAt} />
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto flex items-center justify-center">
          {needsPick && meta && priv && actingId ? (
            <div className="surface-card rounded-3xl p-5 w-full space-y-4">
              <div className="text-center space-y-1">
                <div
                  className={cn(
                    "w-11 h-11 rounded-2xl mx-auto flex items-center justify-center border",
                    meta.team === "evil"
                      ? "bg-crimson/15 border-crimson/35 text-crimson"
                      : "bg-brass/15 border-brass/35 text-brass"
                  )}
                >
                  <ClocktowerRoleIcon roleId={priv.role} className="w-5 h-5" />
                </div>
                <h2 className="font-display text-xl font-bold">
                  {isId ? meta.nameId : meta.nameEn}
                </h2>
                <p className="text-xs text-ink-secondary">
                  {isId ? meta.abilityId : meta.abilityEn}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {state.seatOrder.map((pid) => {
                  const p = playerMap.get(pid);
                  if (!p) return null;
                  const disabledSelf = priv?.role === "monk" && pid === actingId;
                  const picked = nightTargets.includes(pid);
                  const dead = !state.aliveIds.includes(pid);
                  return (
                    <button
                      key={pid}
                      type="button"
                      disabled={disabledSelf}
                      onClick={() => toggleNightTarget(pid)}
                      className={cn(
                        "min-h-[54px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-35",
                        picked
                          ? "bg-brass/20 border-brass text-ink-primary"
                          : "bg-table-elevated border-white/10 text-ink-secondary"
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <AvatarBadge avatar={p.avatar} color={p.color} size="xs" />
                        <span className="inline-flex items-center gap-1 text-xs font-semibold truncate">
                          <span className="truncate">{p.nickname}</span>
                          {dead && <Ghost className="w-3.5 h-3.5 text-ink-muted shrink-0" />}
                        </span>
                      </div>
                      {picked && <Check className="w-4 h-4 text-brass shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <Button
                variant="primary"
                size="lg"
                disabled={nightTargets.length !== neededCount || session.isBusy}
                onClick={() => {
                  soundFx.play("voteLock");
                  void session.dispatch({
                    type: "NIGHT_CHOICE",
                    payload: { actorId: actingId, targetIds: nightTargets },
                  });
                  setNightTargets([]);
                  setLocalNightUnlockKey(null);
                }}
                className="w-full"
              >
                {isId
                  ? `Kunci Pilihan (${nightTargets.length}/${neededCount})`
                  : `Confirm Night Power (${nightTargets.length}/${neededCount})`}
              </Button>
            </div>
          ) : (
            <div className="surface-card rounded-3xl p-6 max-w-md w-full text-center space-y-3">
              <Moon className="w-10 h-10 text-brass mx-auto" />
              <h3 className="font-display text-xl font-bold">
                {isId ? "Desa Sedang Tertidur..." : "The Village Slumbers..."}
              </h3>
              <p className="text-sm text-ink-secondary">
                {isId
                  ? "Menunggu peran malam menyelesaikan aksinya sebelum Fajar tiba."
                  : "Waiting for active night roles to complete their powers before Dawn breaks."}
              </p>
              {session.isHost && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void session.dispatch({ type: "RESOLVE_NIGHT" })}
                >
                  {isId ? "Lanjut ke Fajar (Host)" : "Advance to Dawn (Host)"}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ====================== PHASE 3 & 4: DAY TOWN SQUARE + GHOST VOTE NOMINATION ======================
  const aliveCount = state.aliveIds.length;
  const voteThreshold = Math.ceil(aliveCount / 2);
  const activeNom = state.activeNomination;

  // Determine private memos view (Online: own memos; Local: pick player to peek)
  const localPeekId = localActorId ?? state.seatOrder[0];
  const activeMemoSecret: ClocktowerPrivateState | null =
    session.mode === "online"
      ? myOnlineSecret
      : showGrimoirePeek
        ? (session.getLocalPrivateState(localPeekId) as ClocktowerPrivateState | null)
        : null;

  const canSlayOnline =
    session.mode === "online" &&
    !state.slayerUsed &&
    session.phase === "day" &&
    myOnlineSecret?.role === "slayer" &&
    Boolean(session.me && state.aliveIds.includes(session.me.id));

  const deadCount = state.seatOrder.length - state.aliveIds.length;

  return (
    <div className="h-full flex flex-col max-w-4xl mx-auto w-full px-3 sm:px-4 py-2.5 gap-2.5">
      {/* Top Dawn Header */}
      <div className="surface-card rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <Sun className="w-4 h-4 text-brass" />
          <span className="font-display text-sm sm:text-base font-bold text-ink-primary">
            {isId ? `Hari ${state.dayNumber}` : `Day ${state.dayNumber}`}
          </span>
          <span className="text-xs font-mono text-ink-secondary">
            • {aliveCount} {isId ? "Hidup" : "Alive"} ({voteThreshold} {isId ? "suara eksekusi" : "to execute"})
          </span>
        </div>

        <div className="flex items-center gap-2">
          <CountdownPill endsAt={state.turnEndsAt} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowGrimoirePeek((v) => !v)}
          >
            <BookOpen className="w-3.5 h-3.5 text-brass" />
            {isId ? "Catatan Rahasia" : "My Memos"}
          </Button>
        </div>
      </div>

      {/* Private Grimoire Memos Drawer */}
      {showGrimoirePeek && (
        <div className="surface-card rounded-2xl p-3.5 border border-brass/45 space-y-2 shrink-0">
          {session.mode === "local" && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-mono text-ink-muted">
                {isId ? "Intip catatan milik:" : "Peek memos for:"}
              </span>
              {state.seatOrder.map((pid) => {
                const p = playerMap.get(pid);
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => setLocalActorId(pid)}
                    className={cn(
                      "px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer",
                      localPeekId === pid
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

          {activeMemoSecret && (
            <div className="space-y-1.5 text-xs">
              <p className="inline-flex items-center gap-1.5 font-bold text-brass">
                <ClocktowerRoleIcon roleId={activeMemoSecret.role} className="w-4 h-4" />
                {isId
                  ? CLOCKTOWER_ROLES[activeMemoSecret.role].nameId
                  : CLOCKTOWER_ROLES[activeMemoSecret.role].nameEn}
              </p>
              {activeMemoSecret.memos.length === 0 ? (
                <p className="text-ink-muted">
                  {isId ? "Belum ada bisikan malam." : "No night whispers recorded yet."}
                </p>
              ) : (
                activeMemoSecret.memos.map((m, i) => (
                  <p key={i} className="text-ink-primary bg-table-inset rounded-lg px-2.5 py-1.5">
                    {m}
                  </p>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Town Chronicle Notice */}
      <ShakeBox
        triggerKey={deadCount}
        className="surface-inset rounded-xl px-3.5 py-2 text-xs text-ink-secondary flex items-start gap-2 shrink-0"
      >
        <Sparkles className="w-4 h-4 text-brass shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="text-ink-primary font-medium">{state.notice}</p>
          {state.onTheBlockId && (
            <p className="inline-flex items-center gap-1.5 text-crimson font-mono font-bold">
              <Gavel className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isId ? "Di Tiang Eksekusi:" : "On the Block:"}{" "}
                {playerMap.get(state.onTheBlockId)?.nickname} ({state.onTheBlockVotes} votes)
              </span>
            </p>
          )}
        </div>
      </ShakeBox>

      {/* Active Nomination Voting Panel OR Town Square Seating Circle */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-3">
        {session.phase === "vote" && activeNom ? (
          <div className="surface-card rounded-3xl p-5 border-2 border-crimson/40 space-y-4">
            <div className="text-center space-y-1">
              <p className="font-mono text-xs uppercase text-crimson font-bold inline-flex items-center gap-1">
                <Gavel className="w-3.5 h-3.5" />
                {isId ? "Sidang Eksekusi Alun-Alun" : "Town Square Execution Vote"}
              </p>
              <h2 className="font-display text-2xl font-bold">
                {playerMap.get(activeNom.targetId)?.nickname}
              </h2>
              <p className="text-xs text-ink-secondary">
                {isId
                  ? `Dinominasikan oleh ${playerMap.get(activeNom.nominatorId)?.nickname}. Butuh minimal ${voteThreshold} suara.`
                  : `Nominated by ${playerMap.get(activeNom.nominatorId)?.nickname}. Needs ${voteThreshold} votes to put on the block.`}
              </p>
            </div>

            {session.mode === "local" ? (
              <div className="space-y-2">
                {state.seatOrder.map((pid) => {
                  const p = playerMap.get(pid);
                  if (!p) return null;
                  const alive = state.aliveIds.includes(pid);
                  const hasGhost = state.ghostVoteAvailable[pid];
                  const voted = activeNom.votedIds.includes(pid);
                  const eligible = alive || hasGhost;
                  return (
                    <div
                      key={pid}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-table-elevated/70 border border-white/8"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <AvatarBadge avatar={p.avatar} color={p.color} size="xs" />
                        <span className="inline-flex items-center gap-1 text-xs font-semibold truncate">
                          <span className="truncate">{p.nickname}</span>
                          {!alive &&
                            (hasGhost ? (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-mono text-brass shrink-0">
                                <Ghost className="w-3 h-3" />
                                (1 Ghost Vote)
                              </span>
                            ) : (
                              <Skull className="w-3.5 h-3.5 text-crimson shrink-0" />
                            ))}
                        </span>
                      </div>
                      {!eligible ? (
                        <span className="text-[11px] font-mono text-ink-muted">
                          {isId ? "Habis" : "Spent"}
                        </span>
                      ) : voted ? (
                        <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-brass">
                          {activeNom.votes[pid] ? (
                            <>
                              <ThumbsUp className="w-3.5 h-3.5 text-crimson" />
                              YES
                            </>
                          ) : (
                            <>
                              <ThumbsDown className="w-3.5 h-3.5 text-ink-secondary" />
                              NO
                            </>
                          )}
                        </span>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => {
                              soundFx.play("voteLock");
                              void session.dispatch({
                                type: "CAST_VOTE",
                                payload: { voterId: pid, vote: true },
                              });
                            }}
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                            {isId ? "Eksekusi" : "Yes"}
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              soundFx.play("tap");
                              void session.dispatch({
                                type: "CAST_VOTE",
                                payload: { voterId: pid, vote: false },
                              });
                            }}
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                            {isId ? "Bebas" : "No"}
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (() => {
              const meId = session.me?.id ?? "";
              const alive = state.aliveIds.includes(meId);
              const hasGhost = state.ghostVoteAvailable[meId];
              const alreadyVoted = activeNom.votedIds.includes(meId);
              return alreadyVoted ? (
                <p className="inline-flex w-full items-center justify-center gap-1.5 text-sm text-emerald font-semibold py-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>
                    {isId
                      ? "Suaramu terkunci! Menunggu warga lain..."
                      : "Vote locked! Waiting for remaining villagers..."}
                  </span>
                </p>
              ) : !alive && !hasGhost ? (
                <p className="text-center text-xs text-ink-muted py-2">
                  {isId ? "Suara hantumu sudah terpakai." : "Your 1 Ghost Vote has already been spent."}
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    variant="danger"
                    size="lg"
                    onClick={() => {
                      soundFx.play("voteLock");
                      void session.dispatch({
                        type: "CAST_VOTE",
                        payload: { vote: true },
                      });
                    }}
                  >
                    <ThumbsUp className="w-4 h-4" />
                    {!alive
                      ? isId
                        ? "Pakai Suara Hantu (YA)"
                        : "Spend Ghost Vote (YES)"
                      : isId
                        ? "Setuju Eksekusi"
                        : "Vote Execute"}
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => {
                      soundFx.play("tap");
                      void session.dispatch({
                        type: "CAST_VOTE",
                        payload: { vote: false },
                      });
                    }}
                  >
                    <ThumbsDown className="w-4 h-4" />
                    {isId ? "Tolak" : "Abstain / No"}
                  </Button>
                </div>
              );
            })()}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {state.seatOrder.map((pid) => {
              const p = playerMap.get(pid);
              if (!p) return null;
              const alive = state.aliveIds.includes(pid);
              const hasGhost = state.ghostVoteAvailable[pid];
              const isBlock = state.onTheBlockId === pid;
              const selected = selectedSuspect === pid;

              return (
                <button
                  key={pid}
                  type="button"
                  disabled={!alive}
                  onClick={() => {
                    soundFx.play("tap");
                    setSelectedSuspect(pid);
                  }}
                  className={cn(
                    "surface-card min-h-[70px] p-3 rounded-2xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-default",
                    selected && "ring-2 ring-brass bg-brass/12",
                    isBlock && "border-crimson bg-crimson/12"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AvatarBadge avatar={p.avatar} color={p.color} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold truncate">
                        {p.nickname}
                      </p>
                      <p className="text-[10px] font-mono text-ink-muted inline-flex items-center gap-1">
                        {alive ? (
                          <span className="text-emerald inline-flex items-center gap-0.5">
                            <ShieldCheck className="w-3 h-3" />
                            {isId ? "Hidup" : "Alive"}
                          </span>
                        ) : hasGhost ? (
                          <span className="text-brass inline-flex items-center gap-0.5">
                            <Ghost className="w-3 h-3" />
                            {isId ? "1 Suara Hantu" : "1 Ghost Vote"}
                          </span>
                        ) : (
                          <span className="text-crimson inline-flex items-center gap-0.5">
                            <Skull className="w-3 h-3" />
                            {isId ? "Tewas" : "Dead"}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Day Controls */}
      {session.phase === "day" && (
        <div className="shrink-0 surface-card rounded-2xl p-3 flex flex-wrap gap-2">
          <Button
            variant="primary"
            size="lg"
            disabled={!selectedSuspect || session.isBusy}
            onClick={() => {
              if (!selectedSuspect) return;
              const nominatorId =
                session.mode === "local"
                  ? state.aliveIds.find((id) => !state.nominatorsTodayIds.includes(id)) ??
                    state.aliveIds[0]
                  : undefined;
              soundFx.play("turnAlert");
              void session.dispatch({
                type: "NOMINATE",
                payload: { nominatorId, targetId: selectedSuspect },
              });
              setSelectedSuspect(null);
            }}
            className="flex-1"
          >
            <Gavel className="w-4 h-4" />
            {selectedSuspect
              ? `${isId ? "Nominasikan" : "Nominate"} ${playerMap.get(selectedSuspect)?.nickname}`
              : isId
                ? "Ketuk Warga untuk Nominasi"
                : "Tap a Villager to Nominate"}
          </Button>

          {(canSlayOnline || (session.mode === "local" && !state.slayerUsed)) &&
            selectedSuspect && (
              <Button
                variant="danger"
                size="lg"
                onClick={() => {
                  const slayerId =
                    session.mode === "local"
                      ? state.aliveIds.find((id) => {
                          const s = session.getLocalPrivateState(
                            id
                          ) as ClocktowerPrivateState | null;
                          return s?.role === "slayer";
                        })
                      : session.me?.id;
                  if (!slayerId) return;
                  soundFx.play("capture");
                  void session.dispatch({
                    type: "SLAYER_SHOT",
                    payload: { shooterId: slayerId, targetId: selectedSuspect },
                  });
                  setSelectedSuspect(null);
                }}
              >
                <Crosshair className="w-4 h-4" />
                {isId ? "Tembak Slayer" : "Slayer Shot"}
              </Button>
            )}

          {(session.mode === "local" || session.isHost) && (
            <Button
              variant="secondary"
              size="lg"
              disabled={session.isBusy}
              onClick={() => {
                soundFx.play("voteLock");
                void session.dispatch({ type: "END_DAY" });
              }}
            >
              <Moon className="w-4 h-4" />
              {state.onTheBlockId
                ? isId
                  ? "Eksekusi & Malam"
                  : "Execute & Dusk"
                : isId
                  ? "Akhiri Siang"
                  : "End Day"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
