"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  Check,
  Crosshair,
  Crown,
  Eye,
  EyeOff,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  ThumbsDown,
  ThumbsUp,
  X,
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
  AvalonPrivateState,
  AvalonPublicState,
  AvalonRole,
} from "./engine";

function roleDisplay(role: AvalonRole, isId: boolean): {
  title: string;
  desc: string;
  evil: boolean;
} {
  switch (role) {
    case "merlin":
      return {
        title: "Merlin",
        desc: isId
          ? "Kamu di pihak Baik dan tahu semua pengkhianat! Bantu tim tanpa ketahuan Assassin."
          : "You serve Good and secretly know every Evil agent! Guide quests subtly without exposing yourself to the Assassin.",
        evil: false,
      };
    case "assassin":
      return {
        title: isId ? "Assassin (Jahat)" : "The Assassin (Evil)",
        desc: isId
          ? "Sabotase misi secara rahasia. Jika tim Baik menang 3 misi, kamu mendapat 1 kesempatan menebak Merlin!"
          : "Sabotage quests in secret. If Good completes 3 quests, you get 1 final shot to assassinate Merlin!",
        evil: true,
      };
    case "minion":
      return {
        title: isId ? "Pengikut Mordred (Jahat)" : "Minion of Mordred (Evil)",
        desc: isId
          ? "Bekerja sama diam-diam dengan sekutu Jahat untuk menggagalkan 3 misi!"
          : "Coordinate subtly with fellow Evil agents to sabotage 3 quests!",
        evil: true,
      };
    default:
      return {
        title: isId ? "Ksatria Setia (Baik)" : "Loyal Servant (Good)",
        desc: isId
          ? "Pilih tim misi terpercaya dan selesaikan 3 dari 5 misi dengan sukses!"
          : "Deduce who to trust and complete 3 of 5 quests cleanly!",
        evil: false,
      };
  }
}

export default function AvalonGame({ session }: GameComponentProps) {
  const { liteMode, locale } = useSettings();
  const isId = locale === "id";
  const state = session.publicState as AvalonPublicState | null;
  const myOnlineSecret = session.myPrivateState as AvalonPrivateState | null;

  const [onlineHolding, setOnlineHolding] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<string[]>([]);
  const [localKnightReadyKey, setLocalKnightReadyKey] = useState<string | null>(null);
  const [assassinateTarget, setAssassinateTarget] = useState<string | null>(null);

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const leaderId = state.playerOrder[state.leaderIndex];
  const leader = playerMap.get(leaderId);
  const currentQuest = state.quests[state.questIndex] ?? state.quests[0];

  // ====================== GAME OVER ======================
  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("avalon")}
          onReturnToLobby={() => void session.returnToLobby()}
          extraContent={
            state.finalRoles ? (
              <div className="surface-card rounded-2xl p-4 space-y-2.5">
                <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink-secondary">
                  {isId ? "Identitas Lengkap Camelot" : "Camelot Role Reveal"}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {state.playerOrder.map((pid) => {
                    const p = playerMap.get(pid);
                    const role = state.finalRoles?.[pid] ?? "servant";
                    if (!p) return null;
                    const meta = roleDisplay(role, isId);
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
                            "text-[11px] font-mono font-bold px-2 py-0.5 rounded-md",
                            meta.evil
                              ? "bg-crimson/20 text-crimson"
                              : role === "merlin"
                                ? "bg-brass/20 text-brass"
                                : "bg-cobalt/20 text-cobalt"
                          )}
                        >
                          {meta.title}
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
      const nextId = state.playerOrder.find(
        (id) => !state.revealedPlayerIds.includes(id)
      );
      const nextPlayer = nextId ? playerMap.get(nextId) : null;
      if (nextPlayer) {
        const secret = session.getLocalPrivateState(
          nextPlayer.id
        ) as AvalonPrivateState | null;
        const meta = secret ? roleDisplay(secret.role, isId) : null;
        const knownNames = (secret?.knownEvilIds ?? [])
          .map((id) => playerMap.get(id)?.nickname)
          .filter(Boolean);

        return (
          <div className="h-full overflow-y-auto flex items-center justify-center">
            <PrivacyShield
              key={nextPlayer.id}
              player={nextPlayer}
              subtitle={
                isId
                  ? `Pemain ${state.revealedPlayerIds.length + 1}/${state.playerOrder.length} — tahan kartu untuk melihat peran rahasiamu.`
                  : `Knight ${state.revealedPlayerIds.length + 1} of ${state.playerOrder.length} — hold to inspect your secret loyalty.`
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
                    <div
                      className={cn(
                        "w-12 h-12 mx-auto rounded-2xl flex items-center justify-center",
                        meta.evil
                          ? "bg-crimson/20 text-crimson"
                          : "bg-cobalt/20 text-cobalt"
                      )}
                    >
                      {meta.evil ? (
                        <ShieldAlert className="w-6 h-6" />
                      ) : (
                        <Shield className="w-6 h-6" />
                      )}
                    </div>
                    <p
                      className={cn(
                        "font-display text-2xl font-bold",
                        meta.evil ? "text-crimson" : "text-brass"
                      )}
                    >
                      {meta.title}
                    </p>
                    <p className="text-xs text-ink-secondary max-w-xs mx-auto leading-relaxed">
                      {meta.desc}
                    </p>
                    {knownNames.length > 0 && (
                      <div className="rounded-xl bg-crimson/12 border border-crimson/35 px-3 py-2 text-xs text-crimson font-semibold">
                        {secret?.role === "merlin"
                          ? isId
                            ? `Agen Jahat: ${knownNames.join(", ")}`
                            : `Evil Agents: ${knownNames.join(", ")}`
                          : isId
                            ? `Sekutu Jahatmu: ${knownNames.join(", ")}`
                            : `Fellow Evil: ${knownNames.join(", ")}`}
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

    // Online Personal Role Reveal
    const alreadyReady = Boolean(
      session.me && state.revealedPlayerIds.includes(session.me.id)
    );
    const meta = myOnlineSecret ? roleDisplay(myOnlineSecret.role, isId) : null;
    const knownNames = (myOnlineSecret?.knownEvilIds ?? [])
      .map((id) => playerMap.get(id)?.nickname)
      .filter(Boolean);

    return (
      <div className="h-full overflow-y-auto px-4 py-6 flex flex-col items-center justify-between max-w-md mx-auto">
        <div className="text-center space-y-2">
          <span className="font-mono text-xs uppercase px-3 py-1 rounded-full bg-table-elevated text-brass border border-white/10">
            {state.revealedPlayerIds.length}/{state.playerOrder.length}{" "}
            {isId ? "Siap" : "Ready"}
          </span>
          <h2 className="font-display text-2xl font-bold text-ink-primary">
            {isId ? "Kartu Loyalitas Rahasia" : "Secret Loyalty Card"}
          </h2>
          <p className="text-sm text-ink-secondary">
            {isId
              ? "Tahan kartu untuk mengintip peranmu. Terkunci di server lewat RLS."
              : "Hold the card to peek. Strictly isolated per player on the server."}
          </p>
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
              <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-3xl p-6 flex flex-col items-center justify-center text-center border-2 border-brass bg-[#161E28] space-y-2.5">
                {onlineHolding && meta && (
                  <>
                    <p
                      className={cn(
                        "font-display text-2xl font-bold",
                        meta.evil ? "text-crimson" : "text-brass"
                      )}
                    >
                      {meta.title}
                    </p>
                    <p className="text-xs text-ink-secondary">{meta.desc}</p>
                    {knownNames.length > 0 && (
                      <p className="text-xs font-semibold text-crimson bg-crimson/15 px-3 py-1.5 rounded-xl">
                        {myOnlineSecret?.role === "merlin"
                          ? `Evil: ${knownNames.join(", ")}`
                          : `Allies: ${knownNames.join(", ")}`}
                      </p>
                    )}
                  </>
                )}
              </div>
            </motion.div>
          </div>
        </div>

        <Button
          variant={alreadyReady ? "secondary" : "primary"}
          size="lg"
          disabled={alreadyReady || session.isBusy}
          onClick={() => {
            soundFx.play("voteLock");
            void session.dispatch({ type: "CONFIRM_ROLE" });
          }}
          className="w-full"
        >
          {alreadyReady ? (
            <>
              <Check className="w-4 h-4 text-emerald" />
              {isId ? "Menunggu Ksatria Lain..." : "Waiting for Other Knights..."}
            </>
          ) : (
            <>
              <Eye className="w-4 h-4" />
              {isId ? "Saya Sudah Paham — Siap" : "I've Seen My Role — Ready"}
            </>
          )}
        </Button>
      </div>
    );
  }

  // ====================== MAIN QUEST TABLE HEADER ======================
  const evilQuestsCount = state.quests.filter((q) => q.result === "evil").length;
  const canPropose =
    session.phase === "propose_team" &&
    !session.isBusy &&
    (session.mode === "local" || session.me?.id === leaderId);

  const toggleKnight = (pid: string) => {
    soundFx.play("tap");
    setSelectedTeam((prev) => {
      if (prev.includes(pid)) return prev.filter((id) => id !== pid);
      if (prev.length >= currentQuest.requiredSize) return prev;
      return [...prev, pid];
    });
  };

  // ====================== PHASE 4: SECRET QUEST BALLOTS (LOCAL PRIVACY GATE) ======================
  const nextLocalKnightId =
    session.phase === "quest_mission" && session.mode === "local"
      ? state.proposedTeamIds.find((id) => !state.questSubmittedIds.includes(id)) ?? null
      : null;
  const nextLocalKnight = nextLocalKnightId ? playerMap.get(nextLocalKnightId) : null;
  const knightGateKey = `${state.questIndex}_${nextLocalKnightId ?? ""}`;

  if (
    session.phase === "quest_mission" &&
    session.mode === "local" &&
    nextLocalKnight &&
    localKnightReadyKey !== knightGateKey
  ) {
    return (
      <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-table-elevated border border-white/10 text-xs text-brass">
          <Swords className="w-3.5 h-3.5" />
          <span>
            {isId
              ? `Misi ${currentQuest.questNumber} — Kartu Rahasia`
              : `Quest ${currentQuest.questNumber} — Secret Ballot`}
          </span>
        </div>
        <AvatarBadge
          avatar={nextLocalKnight.avatar}
          color={nextLocalKnight.color}
          size="lg"
          isActiveTurn
        />
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold">
            {isId ? "Berikan perangkat ke" : "Pass the device to"}{" "}
            <span style={{ color: nextLocalKnight.color }}>
              {nextLocalKnight.nickname}
            </span>
          </h2>
          <p className="text-sm text-ink-secondary">
            {isId
              ? "Pilih kartu Sukses atau Gagal secara rahasia untuk misi ini."
              : "Secretly submit your Quest Success or Fail card."}
          </p>
        </div>
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() => {
            soundFx.play("cardFlip");
            setLocalKnightReadyKey(knightGateKey);
          }}
        >
          {isId
            ? `Saya ${nextLocalKnight.nickname} — Buka Kartu Misi`
            : `I'm ${nextLocalKnight.nickname} — Open Quest Card`}
        </Button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col max-w-3xl mx-auto w-full px-3 sm:px-4 py-2.5 gap-2.5">
      {/* 5-Quest Scoreboard Track + Reject Counter */}
      <ShakeBox
        triggerKey={evilQuestsCount * 10 + state.rejectedStreak}
        className="surface-card rounded-2xl p-3 space-y-2.5 shrink-0"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-brass" />
            <span className="text-xs font-mono uppercase text-brass font-bold">
              {isId ? "5 Misi Camelot" : "5 Quests of Avalon"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <CountdownPill endsAt={state.turnEndsAt} />
            <span
              className={cn(
                "px-2 py-0.5 rounded-md font-mono text-[11px] font-bold",
                state.rejectedStreak >= 3
                  ? "bg-crimson/20 text-crimson"
                  : "bg-table-elevated text-ink-secondary"
              )}
            >
              {isId ? "Tolak:" : "Rejects:"} {state.rejectedStreak}/5
            </span>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {state.quests.map((q, idx) => {
            const isCurrent = idx === state.questIndex && session.phase !== "assassination";
            return (
              <div
                key={q.questNumber}
                className={cn(
                  "rounded-xl py-2 px-1 text-center border flex flex-col items-center justify-center gap-0.5",
                  q.result === "good"
                    ? "bg-cobalt/25 border-cobalt text-cobalt"
                    : q.result === "evil"
                      ? "bg-crimson/25 border-crimson text-crimson"
                      : isCurrent
                        ? "bg-brass/18 border-brass text-brass"
                        : "bg-table-elevated/60 border-white/8 text-ink-muted"
                )}
              >
                <span className="font-mono text-[10px] font-bold">Q{q.questNumber}</span>
                <span className="font-display text-base font-extrabold leading-none inline-flex items-center justify-center">
                  {q.result === "good" ? (
                    <Check className="w-4 h-4" />
                  ) : q.result === "evil" ? (
                    <X className="w-4 h-4" />
                  ) : (
                    q.requiredSize
                  )}
                </span>
                {q.failsRequired > 1 && (
                  <span className="text-[8px] font-mono uppercase">2 Fails</span>
                )}
              </div>
            );
          })}
        </div>
      </ShakeBox>

      {/* Notice Ticker */}
      <div className="surface-inset rounded-xl px-3.5 py-2 text-xs text-ink-secondary flex items-start gap-2 shrink-0">
        <Sparkles className="w-4 h-4 text-brass shrink-0 mt-0.5" />
        <p className="leading-snug">{state.notice}</p>
      </div>

      {/* Main Dynamic Phase Area */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-3">
        {/* PHASE 2: LEADER PROPOSES TEAM */}
        {session.phase === "propose_team" && (
          <div className="space-y-3">
            <div className="surface-card rounded-2xl p-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {leader && (
                  <AvatarBadge
                    avatar={leader.avatar}
                    color={leader.color}
                    size="sm"
                    isActiveTurn
                  />
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-mono uppercase text-brass font-bold inline-flex items-center gap-1">
                    <Crown className="w-3 h-3" />
                    {isId ? "Pemimpin Misi" : "Quest Leader"}
                  </p>
                  <p className="text-sm font-bold text-ink-primary truncate">
                    {leader?.nickname} —{" "}
                    {isId
                      ? `Pilih ${currentQuest.requiredSize} ksatria`
                      : `Select ${currentQuest.requiredSize} knights`}
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-brass shrink-0">
                {selectedTeam.length}/{currentQuest.requiredSize}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {state.playerOrder.map((pid) => {
                const p = playerMap.get(pid);
                if (!p) return null;
                const picked = selectedTeam.includes(pid);
                const votedLast = state.lastVoteTally?.[pid];
                return (
                  <button
                    key={pid}
                    type="button"
                    disabled={!canPropose}
                    onClick={() => toggleKnight(pid)}
                    className={cn(
                      "surface-card min-h-[64px] p-3 rounded-2xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer disabled:cursor-default",
                      picked && "ring-2 ring-brass bg-brass/12"
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <AvatarBadge avatar={p.avatar} color={p.color} size="xs" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{p.nickname}</p>
                        {votedLast !== undefined && (
                          <p className="text-[10px] font-mono text-ink-muted inline-flex items-center gap-1 mt-0.5">
                            {votedLast ? (
                              <ThumbsUp className="w-3 h-3 text-emerald" />
                            ) : (
                              <ThumbsDown className="w-3 h-3 text-crimson" />
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                    {picked && <Check className="w-4 h-4 text-brass shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* PHASE 3: TEAM APPROVAL VOTE */}
        {session.phase === "team_vote" && (
          <div className="surface-card rounded-3xl p-5 space-y-4 text-center">
            <div className="space-y-1">
              <p className="font-mono text-xs uppercase text-brass font-bold">
                {isId ? "Usulan Tim Misi" : "Proposed Quest Team"}
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {state.proposedTeamIds.map((pid) => {
                  const p = playerMap.get(pid);
                  if (!p) return null;
                  return (
                    <span
                      key={pid}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brass/18 border border-brass/50 text-xs font-bold text-ink-primary"
                    >
                      <AvatarBadge avatar={p.avatar} color={p.color} size="xs" />
                      {p.nickname}
                    </span>
                  );
                })}
              </div>
            </div>

            {session.mode === "local" ? (
              <div className="space-y-2 pt-2">
                <p className="text-xs text-ink-secondary">
                  {isId
                    ? "Berdiskusi & angkat jempol bersama! Lalu catat hasil mayoritas meja:"
                    : "Discuss & show thumbs simultaneously! Then lock the table majority:"}
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    variant="emerald"
                    size="lg"
                    disabled={session.isBusy}
                    onClick={() => {
                      soundFx.play("voteLock");
                      void session.dispatch({
                        type: "GROUP_TEAM_DECISION",
                        payload: { approve: true },
                      });
                    }}
                  >
                    <ThumbsUp className="w-4 h-4" />
                    {isId ? "Setuju (Jalan)" : "Approved"}
                  </Button>
                  <Button
                    variant="danger"
                    size="lg"
                    disabled={session.isBusy}
                    onClick={() => {
                      soundFx.play("voteLock");
                      void session.dispatch({
                        type: "GROUP_TEAM_DECISION",
                        payload: { approve: false },
                      });
                    }}
                  >
                    <ThumbsDown className="w-4 h-4" />
                    {isId ? "Tolak Tim" : "Rejected"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 pt-2">
                <p className="text-xs font-mono text-ink-secondary">
                  {state.teamVotedIds.length}/{state.playerOrder.length}{" "}
                  {isId ? "suara masuk" : "votes cast"}
                </p>
                {session.me && state.teamVotedIds.includes(session.me.id) ? (
                  <p className="text-sm text-emerald font-semibold py-2 inline-flex items-center justify-center gap-1.5">
                    <Check className="w-4 h-4" />
                    <span>
                      {isId ? "Suaramu terkunci! Menunggu pemain lain..." : "Vote locked! Waiting for remaining knights..."}
                    </span>
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button
                      variant="emerald"
                      size="lg"
                      disabled={session.isBusy}
                      onClick={() => {
                        soundFx.play("voteLock");
                        void session.dispatch({
                          type: "CAST_TEAM_VOTE",
                          payload: { approve: true },
                        });
                      }}
                    >
                      <ThumbsUp className="w-4 h-4" />
                      {isId ? "Setuju" : "Approve"}
                    </Button>
                    <Button
                      variant="danger"
                      size="lg"
                      disabled={session.isBusy}
                      onClick={() => {
                        soundFx.play("voteLock");
                        void session.dispatch({
                          type: "CAST_TEAM_VOTE",
                          payload: { approve: false },
                        });
                      }}
                    >
                      <ThumbsDown className="w-4 h-4" />
                      {isId ? "Tolak" : "Reject"}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* PHASE 4: SECRET QUEST BALLOTS */}
        {session.phase === "quest_mission" && (() => {
          const actingKnightId =
            session.mode === "local" ? nextLocalKnightId : session.me?.id ?? null;
          const isOnQuest = Boolean(
            actingKnightId && state.proposedTeamIds.includes(actingKnightId)
          );
          const alreadyCast = Boolean(
            actingKnightId && state.questSubmittedIds.includes(actingKnightId)
          );
          const knightSecret =
            session.mode === "local"
              ? ((actingKnightId
                  ? session.getLocalPrivateState(actingKnightId)
                  : null) as AvalonPrivateState | null)
              : myOnlineSecret;
          const isEvil = knightSecret?.team === "evil";

          return (
            <div className="surface-card rounded-3xl p-5 text-center space-y-4">
              <p className="font-mono text-xs uppercase text-brass font-bold">
                {isId
                  ? `Misi ${currentQuest.questNumber} Berlangsung (${state.questSubmittedIds.length}/${state.proposedTeamIds.length})`
                  : `Quest ${currentQuest.questNumber} In Progress (${state.questSubmittedIds.length}/${state.proposedTeamIds.length})`}
              </p>

              {!isOnQuest ? (
                <p className="text-sm text-ink-secondary py-4">
                  {isId
                    ? "Menunggu ksatria yang berangkat misi mengirimkan kartu rahasianya..."
                    : "Waiting for the selected Quest Knights to submit their secret mission cards..."}
                </p>
              ) : alreadyCast ? (
                <p className="text-sm text-emerald font-semibold py-4 inline-flex items-center justify-center gap-1.5">
                  <Check className="w-4 h-4" />
                  <span>{isId ? "Kartu misimu terkunci!" : "Mission card locked in!"}</span>
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-ink-secondary">
                    {isEvil
                      ? isId
                        ? "Sebagai agen Jahat, kamu boleh memilih SUKSES (menyamar) atau GAGAL (sabotase)!"
                        : "As an Evil agent, choose SUCCESS (stay hidden) or FAIL (sabotage)!"
                      : isId
                        ? "Sebagai Ksatria Baik, kamu wajib mendukung SUKSES untuk Camelot!"
                        : "As a Loyal Knight of Good, support Quest SUCCESS!"}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      variant="emerald"
                      size="lg"
                      disabled={session.isBusy}
                      onClick={() => {
                        soundFx.play("cardFlip");
                        void session.dispatch({
                          type: "SUBMIT_QUEST_CARD",
                          payload: { knightId: actingKnightId, choice: "success" },
                        });
                        setLocalKnightReadyKey(null);
                      }}
                      className="min-h-[64px]"
                    >
                      <Check className="w-5 h-5" />
                      {isId ? "SUKSES" : "SUCCESS"}
                    </Button>
                    <Button
                      variant="danger"
                      size="lg"
                      disabled={session.isBusy || !isEvil}
                      onClick={() => {
                        soundFx.play("cardFlip");
                        void session.dispatch({
                          type: "SUBMIT_QUEST_CARD",
                          payload: { knightId: actingKnightId, choice: "fail" },
                        });
                        setLocalKnightReadyKey(null);
                      }}
                      className="min-h-[64px]"
                    >
                      <X className="w-5 h-5" />
                      {isId ? "GAGAL" : "FAIL"}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* PHASE 5: DRAMATIC MERLIN ASSASSINATION */}
        {session.phase === "assassination" && (() => {
          const assassin = state.revealedAssassinId
            ? playerMap.get(state.revealedAssassinId)
            : null;
          const canShoot =
            !session.isBusy &&
            (session.mode === "local" ||
              session.me?.id === state.revealedAssassinId ||
              session.isHost);

          return (
            <ShakeBox
              triggerKey={1}
              className="surface-card rounded-3xl p-5 border-2 border-crimson/50 space-y-4"
            >
              <div className="text-center space-y-1.5">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-crimson/20 text-crimson flex items-center justify-center">
                  <Crosshair className="w-6 h-6" />
                </div>
                <p className="font-mono text-xs uppercase text-crimson font-bold">
                  {isId ? "Kesempatan Terakhir Jahat" : "Final Assassination Shot"}
                </p>
                <h2 className="font-display text-xl font-bold text-ink-primary">
                  {assassin?.nickname} {isId ? "adalah Assassin!" : "is The Assassin!"}
                </h2>
                <p className="text-xs text-ink-secondary">
                  {isId
                    ? "Tebak siapa Merlin untuk mencuri kemenangan dari tim Baik!"
                    : "Identify Merlin right now to steal victory from Arthur's Knights!"}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {state.playerOrder
                  .filter((id) => id !== state.revealedAssassinId)
                  .map((pid) => {
                    const p = playerMap.get(pid);
                    if (!p) return null;
                    const chosen = assassinateTarget === pid;
                    return (
                      <button
                        key={pid}
                        type="button"
                        disabled={!canShoot}
                        onClick={() => {
                          soundFx.play("tap");
                          setAssassinateTarget(pid);
                        }}
                        className={cn(
                          "surface-inset min-h-[56px] px-3 py-2 rounded-xl border flex items-center gap-2 cursor-pointer",
                          chosen
                            ? "border-crimson bg-crimson/20 text-ink-primary"
                            : "border-white/10 text-ink-secondary"
                        )}
                      >
                        <AvatarBadge avatar={p.avatar} color={p.color} size="xs" />
                        <span className="text-xs font-semibold truncate">{p.nickname}</span>
                      </button>
                    );
                  })}
              </div>

              {canShoot && (
                <Button
                  variant="danger"
                  size="lg"
                  disabled={!assassinateTarget || session.isBusy}
                  onClick={() => {
                    if (!assassinateTarget) return;
                    soundFx.play("capture");
                    void session.dispatch({
                      type: "ASSASSINATE",
                      payload: { targetId: assassinateTarget },
                    });
                  }}
                  className="w-full"
                >
                  <Crosshair className="w-4 h-4" />
                  {isId ? "Eksekusi Target Merlin" : "Strike Merlin Target"}
                </Button>
              )}
            </ShakeBox>
          );
        })()}
      </div>

      {/* Bottom Propose Team Confirm Dock */}
      {session.phase === "propose_team" && canPropose && (
        <div className="shrink-0 surface-card rounded-2xl p-3">
          <Button
            variant="primary"
            size="lg"
            disabled={selectedTeam.length !== currentQuest.requiredSize || session.isBusy}
            onClick={() => {
              soundFx.play("turnAlert");
              void session.dispatch({
                type: "PROPOSE_TEAM",
                payload: { teamIds: selectedTeam },
              });
              setSelectedTeam([]);
            }}
            className="w-full"
          >
            {isId
              ? `Ajukan ${selectedTeam.length}/${currentQuest.requiredSize} Ksatria untuk Voting`
              : `Propose ${selectedTeam.length}/${currentQuest.requiredSize} Knights for Vote`}
          </Button>
        </div>
      )}
    </div>
  );
}
