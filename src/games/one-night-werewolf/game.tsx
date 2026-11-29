"use client";

import { useState } from "react";
import {
  ArrowRight,
  Check,
  Clock,
  Eye,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Vote,
} from "lucide-react";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { useTurnTimer } from "@/lib/engines/timer";
import { cn, formatClock } from "@/lib/utils";
import type { GameComponentProps } from "@/types/game";
import {
  ONUW_ROLES,
  type OnuwPrivateState,
  type OnuwPublicState,
} from "./engine";

export default function OneNightWerewolfGame({ session }: GameComponentProps) {
  const { locale } = useSettings();
  const state = session.publicState as OnuwPublicState | null;
  const myOnlineSecret = session.myPrivateState as OnuwPrivateState | null;
  const isId = locale === "id";

  const [unlockedNightKey, setUnlockedNightKey] = useState<string | null>(null);
  const [selectedTarget1, setSelectedTarget1] = useState<string | null>(null);
  const [selectedTarget2, setSelectedTarget2] = useState<string | null>(null);
  const [selectedCenters, setSelectedCenters] = useState<number[]>([]);
  const [voteTarget, setVoteTarget] = useState<string | null>(null);
  const [localVoteMode, setLocalVoteMode] = useState<"group" | "secret">("group");
  const [localVoterReady, setLocalVoterReady] = useState(false);

  const { remainingSeconds, isUrgent } = useTurnTimer({
    endsAt: state?.turnEndsAt,
  });

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const orderedPlayers = state.playerOrder
    .map((id) => playerMap.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const roleName = (r: keyof typeof ONUW_ROLES) =>
    isId ? ONUW_ROLES[r].nameId : ONUW_ROLES[r].name;

  // ====================== GAME OVER ======================
  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("one-night-werewolf")}
          onReturnToLobby={() => void session.returnToLobby()}
          extraContent={
            state.revealSummary ? (
              <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink-secondary">
                    {isId ? "Perubahan Peran Malam" : "Night Swap Reveal"}
                  </h3>
                  <span className="text-xs font-mono text-brass">
                    {isId ? "Tengah:" : "Center:"}{" "}
                    {state.revealSummary.centerCards.map(roleName).join(" · ")}
                  </span>
                </div>
                <div className="space-y-2">
                  {orderedPlayers.map((p) => {
                    const startR = state.revealSummary!.startingRoles[p.id];
                    const finalR = state.revealSummary!.finalRoles[p.id];
                    const swapped = startR !== finalR;
                    const died = state.revealSummary!.eliminatedIds.includes(p.id);
                    const votes = state.revealSummary!.voteCounts[p.id] ?? 0;

                    return (
                      <div
                        key={p.id}
                        className={cn(
                          "flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs",
                          died
                            ? "bg-crimson/12 border-crimson/35"
                            : "bg-table-elevated/60 border-white/6"
                        )}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <AvatarBadge avatar={p.avatar} color={p.color} size="xs" />
                          <span className="font-semibold text-ink-primary truncate">
                            {p.nickname}
                          </span>
                          {died && (
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-crimson text-white font-bold">
                              {isId ? "ELIMINASI" : "VOTED OUT"} ({votes})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 font-mono">
                          <span className="text-ink-muted">{roleName(startR)}</span>
                          {swapped && (
                            <>
                              <ArrowRight className="w-3 h-3 text-brass" />
                              <span
                                className={cn(
                                  "font-bold",
                                  ONUW_ROLES[finalR].team === "werewolf"
                                    ? "text-crimson"
                                    : "text-emerald"
                                )}
                              >
                                {roleName(finalR)}
                              </span>
                            </>
                          )}
                        </div>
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

  // ====================== PHASE 1: GUIDED NIGHT ACTIONS ======================
  if (session.phase === "night") {
    const activeId = state.nightQueue[state.nightIndex];
    const activePlayer = playerMap.get(activeId);
    const nightKey = `${state.nightIndex}_${activeId}`;

    if (session.mode === "local" && activePlayer && unlockedNightKey !== nightKey) {
      return (
        <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-table-elevated border border-white/10 text-xs text-ink-secondary">
            <Moon className="w-3.5 h-3.5 text-brass" />
            <span>
              {isId
                ? `Malam ${state.nightIndex + 1} / ${state.nightQueue.length}`
                : `Night Turn ${state.nightIndex + 1} of ${state.nightQueue.length}`}
            </span>
          </div>
          <AvatarBadge avatar={activePlayer.avatar} color={activePlayer.color} size="lg" />
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              {isId ? "Berikan perangkat ke" : "Pass the device to"}{" "}
              <span style={{ color: activePlayer.color }}>{activePlayer.nickname}</span>
            </h2>
            <p className="text-sm text-ink-secondary">
              {isId
                ? "Pastikan semua pemain lain memejamkan mata atau tidak mengintip layar!"
                : "Make sure nobody else can see your secret night role and action."}
            </p>
          </div>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => {
              soundFx.play("cardFlip");
              setUnlockedNightKey(nightKey);
              setSelectedTarget1(null);
              setSelectedTarget2(null);
              setSelectedCenters([]);
            }}
          >
            <ShieldCheck className="w-4 h-4" />
            {isId
              ? `Saya ${activePlayer.nickname} — Bangun Malam`
              : `I'm ${activePlayer.nickname} — Wake Up`}
          </Button>
        </div>
      );
    }

    const isMyNightTurn =
      session.mode === "local" || session.me?.id === activeId;

    if (!isMyNightTurn) {
      return (
        <div className="h-full flex items-center justify-center px-4 py-6">
          <div className="surface-card max-w-md w-full rounded-3xl p-6 text-center space-y-4">
            <Moon className="w-10 h-10 text-brass mx-auto" />
            <h2 className="font-display text-2xl font-bold">
              {isId ? "Malam Sedang Berlangsung..." : "Night Phase Underway..."}
            </h2>
            <p className="text-sm text-ink-secondary">
              {isId
                ? `Menunggu ${activePlayer?.nickname ?? "pemain"} menyelesaikan giliran malam (${state.nightIndex + 1}/${state.nightQueue.length}).`
                : `Waiting for ${activePlayer?.nickname ?? "player"} to finish their night action (${state.nightIndex + 1}/${state.nightQueue.length}).`}
            </p>
            {myOnlineSecret && (
              <div className="surface-inset rounded-2xl p-3.5 text-xs text-ink-secondary space-y-1">
                <p className="font-mono text-[10px] uppercase text-ink-muted">
                  {isId ? "Peran Awalmu" : "Your Starting Role"}
                </p>
                <p className="font-display text-base font-bold text-brass">
                  {roleName(myOnlineSecret.startingRole)}
                </p>
                {myOnlineSecret.nightResult && (
                  <p className="text-emerald pt-1">{myOnlineSecret.nightResult}</p>
                )}
              </div>
            )}
          </div>
        </div>
      );
    }

    const secret: OnuwPrivateState | null =
      session.mode === "local"
        ? ((activePlayer
            ? session.getLocalPrivateState(activePlayer.id)
            : null) as OnuwPrivateState | null)
        : myOnlineSecret;

    const myRole = secret?.startingRole ?? "villager";
    const meta = ONUW_ROLES[myRole];
    const hasResult = Boolean(secret?.nightResult);
    const otherPlayers = orderedPlayers.filter((p) => p.id !== activeId);

    const toggleCenter = (idx: number, maxPick: number) => {
      soundFx.play("tap");
      setSelectedCenters((prev) => {
        if (prev.includes(idx)) return prev.filter((x) => x !== idx);
        if (prev.length >= maxPick) return [...prev.slice(1), idx];
        return [...prev, idx];
      });
    };

    return (
      <div className="h-full overflow-y-auto px-4 py-5 flex items-center justify-center">
        <div className="surface-card max-w-lg w-full rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="text-center space-y-2">
            <span
              className={cn(
                "font-mono text-xs uppercase px-3 py-1 rounded-full font-semibold",
                meta.team === "werewolf"
                  ? "bg-crimson/20 text-crimson"
                  : "bg-emerald/15 text-emerald"
              )}
            >
              {meta.team === "werewolf"
                ? isId
                  ? "Tim Serigala"
                  : "Werewolf Team"
                : isId
                  ? "Tim Desa"
                  : "Village Team"}
            </span>
            <h2 className="font-display text-3xl font-bold text-brass">
              {roleName(myRole)}
            </h2>
            <p className="text-sm text-ink-secondary">
              {isId ? meta.nightPromptId : meta.nightPrompt}
            </p>
          </div>

          {hasResult ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-emerald/12 border border-emerald/35 p-4 text-center space-y-1.5">
                <Sparkles className="w-5 h-5 text-emerald mx-auto" />
                <p className="text-sm font-semibold text-ink-primary">
                  {secret?.nightResult}
                </p>
              </div>
              <Button
                variant="primary"
                size="lg"
                disabled={session.isBusy}
                onClick={() => {
                  soundFx.play("cardFlip");
                  void session.dispatch({ type: "CONFIRM_NIGHT_DONE" });
                  setUnlockedNightKey(null);
                  setSelectedTarget1(null);
                  setSelectedTarget2(null);
                  setSelectedCenters([]);
                }}
                className="w-full"
              >
                {isId ? "Tutup Mata & Selesai" : "Close Eyes & Hide"}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Role-specific Night Controls */}
              {myRole === "werewolf" && secret?.isLoneWolf && (
                <div className="space-y-2.5">
                  <p className="text-xs text-center text-ink-secondary">
                    {isId
                      ? "Kamu Serigala Tunggal! Pilih 1 Kartu Tengah untuk diintip:"
                      : "You are the Lone Werewolf! Pick 1 Center Card to peek:"}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {[0, 1, 2].map((idx) => (
                      <Button
                        key={idx}
                        variant={selectedCenters[0] === idx ? "primary" : "secondary"}
                        onClick={() => toggleCenter(idx, 1)}
                      >
                        Center #{idx + 1}
                      </Button>
                    ))}
                  </div>
                  <Button
                    variant="primary"
                    size="lg"
                    disabled={selectedCenters.length !== 1 || session.isBusy}
                    onClick={() =>
                      void session.dispatch({
                        type: "NIGHT_ACTION",
                        payload: { kind: "peek_center", centerIndex: selectedCenters[0] },
                      })
                    }
                    className="w-full"
                  >
                    <Eye className="w-4 h-4" />
                    {isId ? "Intip Kartu Tengah" : "Peek Center Card"}
                  </Button>
                </div>
              )}

              {myRole === "seer" && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-ink-secondary">
                    {isId ? "Opsi A: Intip 1 Pemain" : "Option A: Peek 1 Player"}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {otherPlayers.map((p) => (
                      <Button
                        key={p.id}
                        variant={selectedTarget1 === p.id ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => {
                          setSelectedTarget1(p.id);
                          setSelectedCenters([]);
                        }}
                      >
                        {p.nickname}
                      </Button>
                    ))}
                  </div>
                  <p className="text-xs font-semibold text-ink-secondary pt-1">
                    {isId ? "Opsi B: Intip 2 Kartu Tengah" : "Option B: Peek 2 Center Cards"}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {[0, 1, 2].map((idx) => (
                      <Button
                        key={idx}
                        variant={selectedCenters.includes(idx) ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => {
                          setSelectedTarget1(null);
                          toggleCenter(idx, 2);
                        }}
                      >
                        Center #{idx + 1}
                      </Button>
                    ))}
                  </div>
                  <Button
                    variant="primary"
                    size="lg"
                    disabled={
                      session.isBusy ||
                      (!selectedTarget1 && selectedCenters.length !== 2)
                    }
                    onClick={() => {
                      if (selectedTarget1) {
                        void session.dispatch({
                          type: "NIGHT_ACTION",
                          payload: { kind: "peek_player", targetId: selectedTarget1 },
                        });
                      } else if (selectedCenters.length === 2) {
                        void session.dispatch({
                          type: "NIGHT_ACTION",
                          payload: {
                            kind: "peek_two_center",
                            c1: selectedCenters[0],
                            c2: selectedCenters[1],
                          },
                        });
                      }
                    }}
                    className="w-full"
                  >
                    <Eye className="w-4 h-4" />
                    {isId ? "Gunakan Penglihatan Peramal" : "Use Seer Vision"}
                  </Button>
                </div>
              )}

              {myRole === "robber" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {otherPlayers.map((p) => (
                      <Button
                        key={p.id}
                        variant={selectedTarget1 === p.id ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => setSelectedTarget1(p.id)}
                      >
                        {p.nickname}
                      </Button>
                    ))}
                  </div>
                  <Button
                    variant="primary"
                    size="lg"
                    disabled={!selectedTarget1 || session.isBusy}
                    onClick={() =>
                      void session.dispatch({
                        type: "NIGHT_ACTION",
                        payload: { kind: "rob", targetId: selectedTarget1 },
                      })
                    }
                    className="w-full"
                  >
                    {isId ? "Tukar & Lihat Peran Baru" : "Rob & View New Role"}
                  </Button>
                </div>
              )}

              {myRole === "troublemaker" && (
                <div className="space-y-3">
                  <p className="text-xs text-ink-secondary">
                    {isId
                      ? "Pilih 2 pemain lain untuk ditukar kartunya diam-diam:"
                      : "Select 2 other players whose cards you'll swap:"}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {otherPlayers.map((p) => {
                      const picked =
                        selectedTarget1 === p.id || selectedTarget2 === p.id;
                      return (
                        <Button
                          key={p.id}
                          variant={picked ? "primary" : "secondary"}
                          size="sm"
                          onClick={() => {
                            if (selectedTarget1 === p.id) setSelectedTarget1(null);
                            else if (selectedTarget2 === p.id) setSelectedTarget2(null);
                            else if (!selectedTarget1) setSelectedTarget1(p.id);
                            else setSelectedTarget2(p.id);
                          }}
                        >
                          {p.nickname}
                        </Button>
                      );
                    })}
                  </div>
                  <Button
                    variant="primary"
                    size="lg"
                    disabled={!selectedTarget1 || !selectedTarget2 || session.isBusy}
                    onClick={() =>
                      void session.dispatch({
                        type: "NIGHT_ACTION",
                        payload: {
                          kind: "swap",
                          target1: selectedTarget1,
                          target2: selectedTarget2,
                        },
                      })
                    }
                    className="w-full"
                  >
                    {isId ? "Tukar Kedua Kartu Mereka" : "Swap Their Cards"}
                  </Button>
                </div>
              )}

              {myRole === "drunk" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    {[0, 1, 2].map((idx) => (
                      <Button
                        key={idx}
                        variant={selectedCenters[0] === idx ? "primary" : "secondary"}
                        onClick={() => toggleCenter(idx, 1)}
                      >
                        Center #{idx + 1}
                      </Button>
                    ))}
                  </div>
                  <Button
                    variant="primary"
                    size="lg"
                    disabled={selectedCenters.length !== 1 || session.isBusy}
                    onClick={() =>
                      void session.dispatch({
                        type: "NIGHT_ACTION",
                        payload: { kind: "drunk_swap", centerIndex: selectedCenters[0] },
                      })
                    }
                    className="w-full"
                  >
                    {isId ? "Tukar dengan Kartu Tengah" : "Swap with Center Card"}
                  </Button>
                </div>
              )}

              {(myRole === "villager" ||
                myRole === "minion" ||
                myRole === "insomniac" ||
                (myRole === "werewolf" && !secret?.isLoneWolf)) && (
                <Button
                  variant="primary"
                  size="lg"
                  disabled={session.isBusy}
                  onClick={() =>
                    void session.dispatch({
                      type: "NIGHT_ACTION",
                      payload: { kind: "check" },
                    })
                  }
                  className="w-full"
                >
                  {myRole === "villager"
                    ? isId
                      ? "Tidur Nyenyak"
                      : "Sleep Tight"
                    : isId
                      ? "Lihat Informasi Malam"
                      : "Reveal Night Intel"}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ====================== PHASE 2: DAWN DISCUSSION & ONE DECISIVE VOTE ======================
  const isLocalSecret = session.mode === "local" && localVoteMode === "secret";
  const nextVoterId = isLocalSecret
    ? state.playerOrder.find((id) => !state.votedPlayerIds.includes(id))
    : null;
  const nextVoter = nextVoterId ? playerMap.get(nextVoterId) : null;

  if (isLocalSecret && nextVoter && !localVoterReady) {
    return (
      <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
        <AvatarBadge avatar={nextVoter.avatar} color={nextVoter.color} size="lg" />
        <h2 className="font-display text-2xl font-bold">
          {isId ? `Berikan ke ${nextVoter.nickname}` : `Pass to ${nextVoter.nickname}`}
        </h2>
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() => setLocalVoterReady(true)}
        >
          {isId ? "Buka Surat Suara" : "Open Dawn Ballot"}
        </Button>
      </div>
    );
  }

  const activeVoterId = isLocalSecret ? nextVoter?.id : session.me?.id;
  const myAlreadyVoted = Boolean(
    session.mode === "online" &&
      session.me &&
      state.votedPlayerIds.includes(session.me.id)
  );

  return (
    <div className="h-full flex flex-col max-w-3xl mx-auto w-full px-3 sm:px-4 py-3 gap-3">
      <div className="surface-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div>
          <p className="text-xs font-mono uppercase text-brass font-semibold flex items-center gap-1.5">
            <Sun className="w-4 h-4" />
            {isId ? "Fajar Tiba — Satu Voting Terakhir" : "Dawn Breaks — One Final Vote"}
          </p>
          <h2 className="font-display text-xl font-bold mt-0.5">
            {isId ? "Siapa Manusia Serigalanya?" : "Expose the Werewolf!"}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {remainingSeconds !== null && (
            <div
              className={cn(
                "px-3 py-1.5 rounded-xl font-mono text-sm font-bold flex items-center gap-1.5",
                isUrgent ? "bg-crimson/20 text-crimson" : "bg-table-elevated text-ink-primary"
              )}
            >
              <Clock className="w-4 h-4" />
              {formatClock(remainingSeconds)}
            </div>
          )}
          {session.mode === "local" && (
            <div className="flex rounded-xl bg-table-inset p-1 border border-white/8">
              <button
                type="button"
                onClick={() => {
                  setLocalVoteMode("group");
                  setVoteTarget(null);
                }}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer",
                  localVoteMode === "group" ? "bg-brass text-[#12161D]" : "text-ink-secondary"
                )}
              >
                Group
              </button>
              <button
                type="button"
                onClick={() => {
                  setLocalVoteMode("secret");
                  setVoteTarget(null);
                  setLocalVoterReady(false);
                }}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer",
                  localVoteMode === "secret" ? "bg-brass text-[#12161D]" : "text-ink-secondary"
                )}
              >
                Secret
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Roles In Play Reference Strip */}
      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        <span className="text-[11px] font-mono text-ink-muted mr-1">
          {isId ? "Peran di Meja (+3 Tengah):" : "Roles in Play (+3 Center):"}
        </span>
        {state.rolesInPlay.map((r, i) => (
          <span
            key={`${r}_${i}`}
            className={cn(
              "text-[11px] px-2 py-0.5 rounded-md border",
              ONUW_ROLES[r].team === "werewolf"
                ? "bg-crimson/12 border-crimson/30 text-crimson"
                : "bg-table-elevated border-white/8 text-ink-secondary"
            )}
          >
            {roleName(r)}
          </span>
        ))}
      </div>

      {/* Suspect Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start">
        {orderedPlayers.map((p) => {
          const isSelf =
            (session.mode === "online" || isLocalSecret) && p.id === activeVoterId;
          const selected = voteTarget === p.id;
          return (
            <button
              key={p.id}
              type="button"
              disabled={isSelf || myAlreadyVoted || session.isBusy}
              onClick={() => {
                soundFx.play("tap");
                setVoteTarget(p.id);
              }}
              className={cn(
                "surface-card min-h-[64px] p-3.5 rounded-2xl flex items-center justify-between gap-3 text-left cursor-pointer disabled:opacity-45",
                selected && "ring-2 ring-crimson bg-crimson/12"
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <AvatarBadge avatar={p.avatar} color={p.color} size="md" />
                <span className="font-semibold text-sm text-ink-primary truncate">
                  {p.nickname} {isSelf ? (isId ? "(Kamu)" : "(You)") : ""}
                </span>
              </div>
              {selected && <Check className="w-5 h-5 text-crimson shrink-0" />}
            </button>
          );
        })}

        {session.mode === "local" && localVoteMode === "group" && (
          <button
            type="button"
            onClick={() => {
              soundFx.play("tap");
              setVoteTarget("NOBODY");
            }}
            className={cn(
              "surface-card min-h-[64px] p-3.5 rounded-2xl flex items-center justify-between gap-3 text-left cursor-pointer sm:col-span-2",
              voteTarget === "NOBODY" && "ring-2 ring-emerald bg-emerald/12"
            )}
          >
            <div>
              <p className="font-semibold text-sm text-emerald">
                {isId
                  ? "Seri Damai — Tidak Ada yang Dieliminasi"
                  : "Peaceful Tie — Eliminate Nobody"}
              </p>
              <p className="text-xs text-ink-secondary">
                {isId
                  ? "Pilih ini jika yakin semua Serigala ada di Kartu Tengah!"
                  : "Pick this if the village thinks every Werewolf is in the Center!"}
              </p>
            </div>
            {voteTarget === "NOBODY" && <Check className="w-5 h-5 text-emerald shrink-0" />}
          </button>
        )}
      </div>

      {/* Bottom Vote Confirm */}
      <div className="shrink-0 surface-card rounded-2xl p-3 flex gap-2">
        {myAlreadyVoted ? (
          <p className="w-full text-center text-sm text-ink-secondary py-2">
            {isId
              ? `Suara terkunci (${state.votedPlayerIds.length}/${state.playerOrder.length})...`
              : `Vote locked (${state.votedPlayerIds.length}/${state.playerOrder.length})...`}
          </p>
        ) : (
          <Button
            variant="danger"
            size="lg"
            disabled={!voteTarget || session.isBusy}
            onClick={() => {
              if (!voteTarget) return;
              soundFx.play("voteLock");
              if (session.mode === "local" && localVoteMode === "group") {
                void session.dispatch({
                  type: "GROUP_ELIMINATE",
                  payload: { targetId: voteTarget },
                });
              } else {
                void session.dispatch({
                  type: "CAST_VOTE",
                  payload: { voterId: activeVoterId, targetId: voteTarget },
                });
              }
              setVoteTarget(null);
              setLocalVoterReady(false);
            }}
            className="flex-1"
          >
            <Vote className="w-4 h-4" />
            {isId ? "Kunci Voting Fajar" : "Lock Dawn Vote"}
          </Button>
        )}
        {session.mode === "online" && session.isHost && state.votedPlayerIds.length > 0 && (
          <Button
            variant="secondary"
            size="lg"
            onClick={() => void session.dispatch({ type: "FORCE_RESOLVE_VOTE" })}
          >
            {isId ? "Hitung" : "Tally"}
          </Button>
        )}
      </div>
    </div>
  );
}
