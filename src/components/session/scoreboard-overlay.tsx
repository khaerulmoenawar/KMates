"use client";

import { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { motion } from "motion/react";
import { Crown, LayoutGrid, RotateCcw, SlidersHorizontal, Trophy } from "lucide-react";
import { ReactionBar } from "@/components/session/floating-reactions";
import { MatchSettingsPanel } from "@/components/session/match-settings-panel";
import { RoundRecapOverlay } from "@/components/session/round-recap-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useAuth } from "@/context/auth-context";
import { useOptionalGameSession } from "@/context/game-session-context";
import { useSettings } from "@/context/settings-context";
import { getCatalogGame } from "@/games/catalog";
import { soundFx } from "@/lib/engines/audio";
import { layoutPositionTransition, phaseTransition, tactileSpring } from "@/lib/motion";
import type { GameOutcome, Player, RoomSettings } from "@/types/game";

interface ScoreboardOverlayProps {
  outcome: GameOutcome;
  players: Player[];
  isHost: boolean;
  onPlayAgain: () => void;
  onReturnToLobby: () => void;
  extraContent?: React.ReactNode;
}

export function ScoreboardOverlay({
  outcome,
  players,
  isHost,
  onPlayAgain,
  onReturnToLobby,
  extraContent,
}: ScoreboardOverlayProps) {
  const { liteMode, prefersReducedMotion, locale, t } = useSettings();
  const { account, openLeaderboardModal, openProfileModal, refreshAccount } = useAuth();
  const session = useOptionalGameSession();
  const isId = locale === "id";

  const [changeRoundsOpen, setChangeRoundsOpen] = useState(false);

  const matchSeries = session?.matchSeries ?? null;
  const isBetweenRounds = Boolean(matchSeries && !matchSeries.isSeriesComplete);
  const activeGame = session?.room
    ? getCatalogGame(session.room.activeGameId)
    : undefined;
  const isOnlineMatch = session?.mode === "online";
  const trophyDeltas = outcome.trophyDeltas ?? {};
  const myTrophyDelta =
    isOnlineMatch && account.profile
      ? trophyDeltas[account.profile.id]
      : undefined;

  useEffect(() => {
    if (isBetweenRounds) return;
    soundFx.play("winFanfare");

    if (isOnlineMatch) {
      void refreshAccount();
    }

    if (liteMode || prefersReducedMotion) return;

    const timer = window.setTimeout(() => {
      void confetti({
        particleCount: 75,
        spread: 72,
        origin: { y: 0.6 },
        colors: ["#F59E0B", "#38B27A", "#E05252", "#4A90E2", "#F5F2EB"],
      });
    }, 180);

    return () => window.clearTimeout(timer);
  }, [isBetweenRounds, isOnlineMatch, liteMode, prefersReducedMotion, refreshAccount]);

  // If this match is multi-round / Best-of-3 and NOT finished yet, show animated Between-Round Recap!
  if (isBetweenRounds && matchSeries && session) {
    return (
      <RoundRecapOverlay
        outcome={outcome}
        series={matchSeries}
        players={players}
        isHost={isHost}
        isBusy={session.isBusy}
        onNextRound={() => void session.startNextSeriesRound()}
        onReturnToLobby={onReturnToLobby}
        extraContent={extraContent}
      />
    );
  }

  // Final Podium View (determines overall series champion if multi-round!)
  const useSeriesStandings = Boolean(
    matchSeries && !matchSeries.managedInternally && matchSeries.roundHistory.length > 1
  );

  const sortedPlayers = [...players].sort((a, b) =>
    useSeriesStandings
      ? (matchSeries?.seriesScores[b.id] ?? 0) - (matchSeries?.seriesScores[a.id] ?? 0)
      : b.score - a.score
  );

  const topSeriesScore = useSeriesStandings
    ? Math.max(0, ...players.map((p) => matchSeries?.seriesScores[p.id] ?? 0))
    : 0;

  const winners = useSeriesStandings
    ? players.filter((p) => (matchSeries?.seriesScores[p.id] ?? 0) === topSeriesScore)
    : players.filter((p) => outcome.winnerIds.includes(p.id));

  const podiumHeadline = useSeriesStandings
    ? `${winners.map((w) => w.nickname).join(" & ")} ${isId ? "Juara Seri!" : "Wins the Series!"}`
    : outcome.headline;

  const podiumSubheadline = useSeriesStandings
    ? isId
      ? `Selesai setelah ${matchSeries?.roundHistory.length} ronde (${outcome.headline}).`
      : `Crowned overall champion after ${matchSeries?.roundHistory.length} rounds (${outcome.headline}).`
    : outcome.subheadline;

  const handleUpdateAndReplay = async (patch: Partial<RoomSettings>) => {
    if (!session) return;
    await session.updateSettings(patch);
  };

  return (
    <motion.div
      initial={liteMode ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={phaseTransition(liteMode)}
      className="w-full max-w-2xl mx-auto px-4 py-6 space-y-5"
    >
      {/* Winner Hero Card */}
      <div className="surface-card rounded-3xl p-6 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-brass/18 text-brass flex items-center justify-center">
          <Trophy className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink-primary">
            {podiumHeadline}
          </h2>
          <p className="text-sm text-ink-secondary max-w-md mx-auto">
            {podiumSubheadline}
          </p>
        </div>

        {/* Animated Personal Online Trophy Payout Badge */}
        {typeof myTrophyDelta === "number" && (
          <motion.div
            initial={liteMode ? { opacity: 0 } : { opacity: 0, scale: 0.72, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={liteMode ? { duration: 0.1 } : tactileSpring}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl border bg-table-elevated/90"
            style={{
              borderColor:
                myTrophyDelta > 0
                  ? "rgba(56, 178, 122, 0.45)"
                  : myTrophyDelta < 0
                    ? "rgba(224, 82, 82, 0.45)"
                    : "rgba(255, 255, 255, 0.12)",
            }}
          >
            <Trophy className="w-4 h-4 text-brass" />
            <span
              className={
                myTrophyDelta > 0
                  ? "font-mono text-sm font-bold text-emerald"
                  : myTrophyDelta < 0
                    ? "font-mono text-sm font-bold text-crimson"
                    : "font-mono text-sm font-bold text-ink-secondary"
              }
            >
              {myTrophyDelta > 0 ? `+${myTrophyDelta}` : myTrophyDelta}{" "}
              {isId ? "Trofi Online" : "Online Trophies"}
            </span>
          </motion.div>
        )}

        {/* Winner Avatars */}
        {winners.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {winners.map((w) => {
              const tDelta = isOnlineMatch ? trophyDeltas[w.userId] : undefined;
              return (
                <div
                  key={w.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-table-elevated border border-white/10"
                >
                  <AvatarBadge
                    avatar={w.avatar}
                    color={w.color}
                    size="xs"
                    isBot={w.isBot}
                    isActiveTurn
                  />
                  <span className="text-sm font-semibold text-ink-primary">{w.nickname}</span>
                  {(outcome.scoreDeltas[w.id] ?? 0) > 0 && (
                    <span className="font-mono text-xs font-bold text-emerald">
                      +{outcome.scoreDeltas[w.id]}
                    </span>
                  )}
                  {typeof tDelta === "number" && tDelta !== 0 && (
                    <span className="inline-flex items-center gap-0.5 font-mono text-xs font-bold text-brass">
                      <Trophy className="w-3 h-3" />
                      {tDelta > 0 ? `+${tDelta}` : tDelta}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Highlights Strip */}
        {outcome.highlights && outcome.highlights.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
            {outcome.highlights.map((h) => (
              <div key={h.label} className="surface-inset rounded-xl px-3 py-2.5 text-center">
                <p className="text-[11px] uppercase tracking-wider text-ink-muted font-medium">
                  {h.label}
                </p>
                <p className="font-display text-base font-bold text-ink-primary mt-0.5 truncate">
                  {h.value}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Optional Game-Specific Reveal Breakdown */}
      {extraContent}

      {/* Session Leaderboard */}
      <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink-secondary">
            {t("tabletopStandings")}
          </h3>
          <span className="text-xs text-ink-muted font-mono">
            {useSeriesStandings
              ? isId
                ? "POIN SERI / TOTAL"
                : "SERIES / TOTAL"
              : t("cumulativePts")}
          </span>
        </div>
        <div className="space-y-2">
          {sortedPlayers.map((player, index) => {
            const delta = outcome.scoreDeltas[player.id] ?? 0;
            const seriesPts = matchSeries?.seriesScores[player.id] ?? 0;
            const tDelta = isOnlineMatch ? trophyDeltas[player.userId] : undefined;
            const canViewProfile = isOnlineMatch && !player.isBot && typeof tDelta === "number";

            return (
              <motion.div
                key={player.id}
                layout="position"
                transition={layoutPositionTransition(liteMode)}
                onClick={
                  canViewProfile ? () => openProfileModal(player.userId) : undefined
                }
                className={
                  canViewProfile
                    ? "flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-table-elevated/60 border border-white/10 hover:border-brass/40 transition-colors cursor-pointer"
                    : "flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-table-elevated/60 border border-white/10"
                }
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 text-center font-mono text-xs font-bold text-ink-muted">
                    {index === 0 ? (
                      <Crown className="w-4 h-4 text-brass inline" />
                    ) : (
                      `#${index + 1}`
                    )}
                  </span>
                  <AvatarBadge
                    avatar={player.avatar}
                    color={player.color}
                    size="sm"
                    isBot={player.isBot}
                  />
                  <span className="text-sm font-semibold text-ink-primary truncate">
                    {player.nickname}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {typeof tDelta === "number" && (
                    <motion.span
                      initial={liteMode ? false : { opacity: 0, y: 6, scale: 0.85 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={tactileSpring}
                      className={
                        tDelta > 0
                          ? "inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald/15 text-emerald font-mono text-xs font-bold"
                          : tDelta < 0
                            ? "inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-crimson/15 text-crimson font-mono text-xs font-bold"
                            : "inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/6 text-ink-muted font-mono text-xs font-bold"
                      }
                    >
                      <Trophy className="w-3 h-3 text-brass" />
                      {tDelta > 0 ? `+${tDelta}` : tDelta}
                    </motion.span>
                  )}
                  {delta > 0 && (
                    <span className="font-mono text-xs font-semibold text-emerald">
                      +{delta}
                    </span>
                  )}
                  <span className="font-mono text-sm font-bold text-ink-primary min-w-[44px] text-right">
                    {useSeriesStandings ? `${seriesPts} (${player.score})` : player.score}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {session && <ReactionBar onSend={session.broadcastReaction} />}

      {/* Frictionless Replay & Leaderboard Bar */}
      <div className="space-y-2.5 pb-4">
        {isHost ? (
          <>
            <Button variant="primary" size="lg" onClick={onPlayAgain} className="w-full">
              <RotateCcw className="w-4 h-4" />
              {isId ? "Main Lagi (Setelan Sama)" : "Play Again (Same Settings)"}
            </Button>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {session && activeGame && (
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setChangeRoundsOpen(true)}
                >
                  <SlidersHorizontal className="w-4 h-4 text-brass" />
                  {isId ? "Ubah Ronde" : "Rounds"}
                </Button>
              )}
              <Button
                variant="secondary"
                size="md"
                onClick={() => openLeaderboardModal(activeGame?.id)}
              >
                <Trophy className="w-4 h-4 text-brass" />
                {isId ? "Peringkat" : "View Leaderboard"}
              </Button>
              <Button
                variant="secondary"
                size="md"
                onClick={onReturnToLobby}
                className={!session || !activeGame ? "sm:col-span-2" : undefined}
              >
                <LayoutGrid className="w-4 h-4" />
                {t("switchGameLobby")}
              </Button>
            </div>
          </>
        ) : (
          <div className="space-y-2.5">
            <Button
              variant="secondary"
              size="lg"
              className="w-full"
              onClick={() => openLeaderboardModal(activeGame?.id)}
            >
              <Trophy className="w-4 h-4 text-brass" />
              {isId ? "Lihat Papan Peringkat" : "View Leaderboard"}
            </Button>
            <div className="text-center py-3 text-sm text-ink-secondary surface-inset rounded-2xl">
              {t("waitingForHostNext")}
            </div>
          </div>
        )}
      </div>

      {/* Inline "Change Round Count" Modal */}
      {session && activeGame && session.room && (
        <Modal
          open={changeRoundsOpen}
          onClose={() => setChangeRoundsOpen(false)}
          title={isId ? "Ubah Format & Jumlah Ronde" : "Change Match Format & Rounds"}
          subtitle={activeGame.name}
        >
          <div className="space-y-4">
            <MatchSettingsPanel
              game={activeGame}
              settings={session.room.settings}
              editable
              onChange={(patch) => void handleUpdateAndReplay(patch)}
            />
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => {
                setChangeRoundsOpen(false);
                onPlayAgain();
              }}
            >
              <RotateCcw className="w-4 h-4" />
              {isId ? "Mulai Ulang dengan Setelan Baru" : "Start Match with New Settings"}
            </Button>
          </div>
        </Modal>
      )}
    </motion.div>
  );
}
