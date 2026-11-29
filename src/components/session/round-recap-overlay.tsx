"use client";

import { useEffect } from "react";
import { motion } from "motion/react";
import { ArrowDown, ArrowRight, ArrowUp, Crown, Sparkles } from "lucide-react";
import { ReactionBar } from "@/components/session/floating-reactions";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { useOptionalGameSession } from "@/context/game-session-context";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { useAnimatedCounter } from "@/lib/engines/motion";
import { layoutPositionTransition, phaseTransition } from "@/lib/motion";
import type { GameOutcome, MatchSeriesState, Player } from "@/types/game";

interface RoundRecapOverlayProps {
  outcome: GameOutcome;
  series: MatchSeriesState;
  players: Player[];
  isHost: boolean;
  isBusy?: boolean;
  onNextRound: () => void;
  onReturnToLobby: () => void;
  extraContent?: React.ReactNode;
}

function AnimatedStandingRow({
  player,
  rank,
  rankDelta,
  prevScore,
  nextScore,
  roundDelta,
  liteMode,
}: {
  player: Player;
  rank: number;
  rankDelta: number; // positive = moved UP
  prevScore: number;
  nextScore: number;
  roundDelta: number;
  liteMode: boolean;
}) {
  const animatedScore = useAnimatedCounter(prevScore, nextScore, liteMode);

  return (
    <motion.div
      layout="position"
      transition={layoutPositionTransition(liteMode)}
      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-table-elevated/70 border border-white/10"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="w-7 text-center font-mono text-xs font-bold text-ink-muted shrink-0">
          {rank === 0 ? <Crown className="w-4 h-4 text-brass inline" /> : `#${rank + 1}`}
        </span>
        <AvatarBadge
          avatar={player.avatar}
          color={player.color}
          size="sm"
          isBot={player.isBot}
        />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink-primary truncate">
            {player.nickname}
          </p>
          {rankDelta !== 0 && (
            <p className="text-[10px] font-mono inline-flex items-center gap-0.5">
              {rankDelta > 0 ? (
                <span className="text-emerald inline-flex items-center gap-0.5">
                  <ArrowUp className="w-3 h-3" />+{rankDelta} rank
                </span>
              ) : (
                <span className="text-crimson inline-flex items-center gap-0.5">
                  <ArrowDown className="w-3 h-3" />
                  {rankDelta} rank
                </span>
              )}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {roundDelta > 0 && (
          <motion.span
            initial={liteMode ? false : { opacity: 0, y: 6, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-emerald/15 text-emerald"
          >
            +{roundDelta}
          </motion.span>
        )}
        <span className="font-mono text-base font-extrabold text-brass min-w-[34px] text-right">
          {animatedScore}
        </span>
      </div>
    </motion.div>
  );
}

export function RoundRecapOverlay({
  outcome,
  series,
  players,
  isHost,
  isBusy = false,
  onNextRound,
  onReturnToLobby,
  extraContent,
}: RoundRecapOverlayProps) {
  const { liteMode, locale } = useSettings();
  const session = useOptionalGameSession();
  const isId = locale === "id";

  useEffect(() => {
    soundFx.play("turnAlert");
  }, []);

  const prevRankOrder = [...players]
    .sort((a, b) => (series.previousScores[b.id] ?? 0) - (series.previousScores[a.id] ?? 0))
    .map((p) => p.id);

  const sortedPlayers = [...players].sort(
    (a, b) => (series.seriesScores[b.id] ?? 0) - (series.seriesScores[a.id] ?? 0)
  );

  const nextRoundNumber = series.currentRound + 1;
  const progressSubtitle =
    series.winCondition === "best_of"
      ? isId
        ? `Best of ${series.bestOf} • Menuju Gim ${nextRoundNumber}`
        : `Best of ${series.bestOf} • Next Up: Game ${nextRoundNumber}`
      : series.winCondition === "target_score"
        ? isId
          ? `Ronde ${series.currentRound} Selesai • Target: ${series.targetScore} Poin`
          : `Round ${series.currentRound} Complete • Goal: ${series.targetScore} Pts`
        : isId
          ? `Ronde ${series.currentRound} / ${series.roundCount} Selesai`
          : `Round ${series.currentRound} / ${series.roundCount} Complete`;

  return (
    <motion.div
      initial={liteMode ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={phaseTransition(liteMode)}
      className="w-full max-w-2xl mx-auto px-4 py-6 space-y-5"
    >
      {/* Round Recap Hero */}
      <div className="surface-card rounded-3xl p-5 sm:p-6 text-center space-y-3.5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brass/15 text-brass font-mono text-xs font-bold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{progressSubtitle}</span>
        </div>

        <div className="space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-primary">
            {outcome.headline}
          </h2>
          <p className="text-sm text-ink-secondary max-w-md mx-auto">
            {outcome.subheadline}
          </p>
        </div>

        {outcome.highlights && outcome.highlights.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
            {outcome.highlights.map((h) => (
              <div key={h.label} className="surface-inset rounded-xl px-3 py-2 text-center">
                <p className="text-[10px] uppercase tracking-wider text-ink-muted font-mono">
                  {h.label}
                </p>
                <p className="font-display text-sm sm:text-base font-bold text-ink-primary mt-0.5 truncate">
                  {h.value}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {extraContent}

      {/* Live Standings with Animated Score Counters & Rank Shifts */}
      <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink-secondary">
            {isId ? "Klasemen Sementara" : "Live Series Standings"}
          </h3>
          <span className="text-[11px] font-mono text-ink-muted">
            {series.winCondition === "best_of"
              ? isId
                ? "KEMENANGAN"
                : "MATCH WINS"
              : isId
                ? "POIN SERI"
                : "SERIES PTS"}
          </span>
        </div>

        <div className="space-y-2">
          {sortedPlayers.map((player, newIdx) => {
            const oldIdx = prevRankOrder.indexOf(player.id);
            const rankDelta = oldIdx >= 0 ? oldIdx - newIdx : 0;
            const prevScore = series.previousScores[player.id] ?? 0;
            const nextScore = series.seriesScores[player.id] ?? 0;
            return (
              <AnimatedStandingRow
                key={player.id}
                player={player}
                rank={newIdx}
                rankDelta={rankDelta}
                prevScore={prevScore}
                nextScore={nextScore}
                roundDelta={Math.max(0, nextScore - prevScore)}
                liteMode={liteMode}
              />
            );
          })}
        </div>
      </div>

      {session && <ReactionBar onSend={session.broadcastReaction} />}

      {/* Next Round / Lobby Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pb-4">
        {isHost ? (
          <>
            <Button
              variant="primary"
              size="lg"
              disabled={isBusy}
              onClick={() => {
                soundFx.play("cardDeal");
                onNextRound();
              }}
              className="sm:col-span-2"
            >
              {series.winCondition === "best_of"
                ? isId
                  ? `Mulai Gim ${nextRoundNumber}`
                  : `Start Game ${nextRoundNumber}`
                : isId
                  ? `Lanjut Ronde ${nextRoundNumber}`
                  : `Start Round ${nextRoundNumber}`}
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button variant="secondary" size="lg" onClick={onReturnToLobby}>
              {isId ? "Ke Lobi" : "Lobby"}
            </Button>
          </>
        ) : (
          <div className="sm:col-span-3 text-center py-3 text-sm text-ink-secondary surface-inset rounded-2xl">
            {isId
              ? `Menunggu host memulai Ronde ${nextRoundNumber}...`
              : `Waiting for the host to launch Round ${nextRoundNumber}...`}
          </div>
        )}
      </div>
    </motion.div>
  );
}
