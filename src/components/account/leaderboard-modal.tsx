"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  Award,
  Crown,
  Flame,
  Gamepad2,
  Loader2,
  LogIn,
  Trophy,
  Users,
} from "lucide-react";
import { getLeaderboardAction } from "@/app/actions/leaderboard";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { GameIcon } from "@/components/ui/game-icon";
import { Modal } from "@/components/ui/modal";
import { useSettings } from "@/context/settings-context";
import { GAME_CATALOG, getCatalogGame } from "@/games/catalog";
import { soundFx } from "@/lib/engines/audio";
import { layoutPositionTransition } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { LeaderboardEntry, LeaderboardTab } from "@/types/account";

interface LeaderboardViewProps {
  initialTab?: LeaderboardTab;
  initialGameId?: string;
  isRegistered: boolean;
  currentUserId: string | null;
  onSelectPlayer: (userId: string) => void;
  onOpenSignIn: () => void;
}

export function LeaderboardView({
  initialTab = "overall",
  initialGameId = "mr-white",
  isRegistered,
  currentUserId,
  onSelectPlayer,
  onOpenSignIn,
}: LeaderboardViewProps) {
  const { liteMode, locale } = useSettings();
  const isId = locale === "id";

  const [tab, setTab] = useState<LeaderboardTab>(initialTab);
  const [selectedGameId, setSelectedGameId] = useState<string>(initialGameId);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [myEntry, setMyEntry] = useState<LeaderboardEntry | null>(null);
  const [requiresSignIn, setRequiresSignIn] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      const res = await getLeaderboardAction({
        tab,
        gameId: tab === "game" ? selectedGameId : undefined,
      });
      if (!active) return;
      if (!res.ok) {
        setError(res.error ?? "Unable to load leaderboard.");
        setEntries([]);
        setMyEntry(null);
      } else {
        setEntries(res.entries);
        setMyEntry(res.myEntry);
        setRequiresSignIn(Boolean(res.requiresSignInForRecent));
      }
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [tab, selectedGameId]);

  const playableGames = GAME_CATALOG.filter((g) => g.status === "playable");

  return (
    <div className="flex flex-col h-full min-h-[420px]">
      {/* Filter Tabs */}
      <div className="space-y-3 pb-3 shrink-0">
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl surface-inset">
          <button
            type="button"
            onClick={() => {
              soundFx.play("tap");
              setTab("overall");
            }}
            className={cn(
              "min-h-[44px] px-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
              tab === "overall"
                ? "bg-brass text-[#0D0F14]"
                : "text-ink-secondary hover:text-ink-primary"
            )}
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{isId ? "Keseluruhan" : "Overall"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.play("tap");
              setTab("game");
            }}
            className={cn(
              "min-h-[44px] px-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
              tab === "game"
                ? "bg-brass text-[#0D0F14]"
                : "text-ink-secondary hover:text-ink-primary"
            )}
          >
            <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{isId ? "Per Gim" : "Per Game"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.play("tap");
              setTab("recent");
            }}
            className={cn(
              "min-h-[44px] px-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
              tab === "recent"
                ? "bg-brass text-[#0D0F14]"
                : "text-ink-secondary hover:text-ink-primary"
            )}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{isId ? "Lawan Terbaru" : "Recent"}</span>
          </button>
        </div>

        {/* Per-Game Selector */}
        {tab === "game" && (
          <select
            aria-label={isId ? "Pilih gim" : "Filter leaderboard by game"}
            value={selectedGameId}
            onChange={(e) => {
              soundFx.play("tap");
              setSelectedGameId(e.target.value);
            }}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-table-base border border-white/14 text-sm text-ink-primary focus:outline-none focus:border-brass"
          >
            {playableGames.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        )}

        <p className="text-[11px] text-ink-muted">
          {isId
            ? "Hanya pertandingan Online dengan minimal 2 pemain manusia yang dihitung. Mode lokal & bot tidak memengaruhi peringkat."
            : "Only completed Online matches with 2+ human players count. Local Pass-and-Play and solo bot games are excluded."}
        </p>
      </div>

      {/* Rankings List */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pb-4">
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-ink-secondary text-sm">
            <Loader2 className="w-6 h-6 text-brass animate-spin" />
            <span>{isId ? "Memuat klasemen..." : "Loading rankings..."}</span>
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-crimson/15 border border-crimson/35 p-4 text-xs text-ink-primary text-center">
            {error}
          </div>
        ) : requiresSignIn ? (
          <div className="surface-inset rounded-2xl p-6 text-center space-y-3">
            <Users className="w-8 h-8 text-brass mx-auto" />
            <p className="text-sm font-semibold text-ink-primary">
              {isId ? "Masuk untuk melihat lawan terbaru" : "Sign in to view Recent Opponents"}
            </p>
            <Button variant="primary" size="sm" onClick={onOpenSignIn}>
              <LogIn className="w-4 h-4" />
              {isId ? "Masuk / Daftar" : "Sign In / Register"}
            </Button>
          </div>
        ) : entries.length === 0 ? (
          <div className="surface-inset rounded-2xl p-8 text-center space-y-2">
            <Trophy className="w-8 h-8 text-brass/70 mx-auto" />
            <p className="font-display text-base font-bold text-ink-primary">
              {isId ? "Belum ada data klasemen" : "No ranked matches yet"}
            </p>
            <p className="text-xs text-ink-secondary max-w-xs mx-auto">
              {isId
                ? "Selesaikan pertandingan Online dengan akun terdaftar untuk merebut puncak klasemen!"
                : "Finish an Online match with a registered username to claim the #1 spot!"}
            </p>
          </div>
        ) : (
          entries.map((entry) => {
            const isMe = entry.userId === currentUserId;
            const bestGame = entry.bestGameId ? getCatalogGame(entry.bestGameId) : null;

            return (
              <motion.button
                key={entry.userId}
                type="button"
                layout="position"
                transition={layoutPositionTransition(liteMode)}
                onClick={() => {
                  soundFx.play("tap");
                  onSelectPlayer(entry.userId);
                }}
                className={cn(
                  "w-full text-left flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl border transition-colors cursor-pointer",
                  isMe
                    ? "bg-brass/12 border-brass/40 hover:bg-brass/18"
                    : "bg-table-elevated/70 border-white/10 hover:bg-table-hover"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={cn(
                      "w-7 h-7 rounded-lg font-mono text-xs font-bold inline-flex items-center justify-center shrink-0",
                      entry.rank === 1
                        ? "bg-brass/20 text-brass"
                        : entry.rank === 2
                          ? "bg-white/12 text-ink-primary"
                          : entry.rank === 3
                            ? "bg-amber-700/25 text-amber-400"
                            : "text-ink-muted"
                    )}
                  >
                    {entry.rank === 1 ? (
                      <Crown className="w-4 h-4" />
                    ) : entry.rank <= 3 ? (
                      <Award className="w-4 h-4" />
                    ) : (
                      `#${entry.rank}`
                    )}
                  </span>

                  <AvatarBadge
                    avatar={entry.avatarId}
                    color={entry.accentColor}
                    size="sm"
                  />

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-ink-primary truncate">
                        {entry.displayName}
                      </span>
                      <span className="text-[11px] font-mono text-ink-muted truncate">
                        @{entry.username}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-secondary mt-0.5">
                      <span className="font-mono">
                        {entry.wins}W / {entry.matchesPlayed}G ({entry.winRate}%)
                      </span>
                      {bestGame && tab === "overall" && (
                        <span className="hidden sm:inline-flex items-center gap-1 text-ink-muted">
                          <GameIcon name={bestGame.iconName} className="w-3 h-3 text-brass" />
                          {bestGame.name}
                        </span>
                      )}
                      {entry.currentStreak >= 2 && (
                        <span className="inline-flex items-center gap-0.5 text-brass font-mono font-bold">
                          <Flame className="w-3 h-3" />
                          {entry.currentStreak}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-table-base border border-white/10 shrink-0">
                  <Trophy className="w-3.5 h-3.5 text-brass" />
                  <span className="font-mono text-sm font-bold text-ink-primary">
                    {entry.trophies}
                  </span>
                </div>
              </motion.button>
            );
          })
        )}
      </div>

      {/* Pinned "Your Rank" Footer Bar */}
      <div className="shrink-0 pt-3 border-t border-white/10">
        {isRegistered ? (
          myEntry ? (
            <button
              type="button"
              onClick={() => onSelectPlayer(myEntry.userId)}
              className="w-full surface-inset rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 border border-brass/30 hover:border-brass/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono text-xs font-bold px-2 py-1 rounded-lg bg-brass text-[#0D0F14]">
                  #{myEntry.rank}
                </span>
                <AvatarBadge
                  avatar={myEntry.avatarId}
                  color={myEntry.accentColor}
                  size="xs"
                />
                <div className="text-left min-w-0">
                  <p className="text-xs font-semibold text-ink-primary truncate">
                    {isId ? "Peringkatmu" : "Your Rank"} • @{myEntry.username}
                  </p>
                  <p className="text-[11px] font-mono text-ink-secondary">
                    {myEntry.wins}W / {myEntry.matchesPlayed}G ({myEntry.winRate}%)
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-brass shrink-0">
                <Trophy className="w-4 h-4" />
                <span>{myEntry.trophies}</span>
              </div>
            </button>
          ) : (
            <div className="surface-inset rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-ink-secondary">
              <span>
                {isId
                  ? "Peringkatmu: Belum bermain di kategori ini"
                  : "Your Rank: Unranked in this view yet"}
              </span>
              <span className="font-mono text-brass inline-flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5" />0
              </span>
            </div>
          )
        ) : (
          <div className="surface-inset rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
            <span className="text-xs text-ink-secondary">
              {isId
                ? "Daftar dengan username untuk mengumpulkan trofi."
                : "Register a username to earn trophies & rank up."}
            </span>
            <Button variant="primary" size="sm" onClick={onOpenSignIn}>
              <LogIn className="w-3.5 h-3.5" />
              {isId ? "Masuk" : "Sign In"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

interface LeaderboardModalProps {
  open: boolean;
  initialGameId?: string;
  isRegistered: boolean;
  currentUserId: string | null;
  onClose: () => void;
  onSelectPlayer: (userId: string) => void;
  onOpenSignIn: () => void;
}

export function LeaderboardModal({
  open,
  initialGameId,
  isRegistered,
  currentUserId,
  onClose,
  onSelectPlayer,
  onOpenSignIn,
}: LeaderboardModalProps) {
  const { locale } = useSettings();
  const isId = locale === "id";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isId ? "Papan Peringkat Online" : "Online Leaderboard"}
      subtitle={
        isId
          ? "Pemain teratas dari pertandingan multiplayer online"
          : "Top ranked players across official online multiplayer lobbies"
      }
      maxWidthClass="max-w-xl"
    >
      <LeaderboardView
        initialGameId={initialGameId}
        isRegistered={isRegistered}
        currentUserId={currentUserId}
        onSelectPlayer={onSelectPlayer}
        onOpenSignIn={() => {
          onClose();
          onOpenSignIn();
        }}
      />
    </Modal>
  );
}
