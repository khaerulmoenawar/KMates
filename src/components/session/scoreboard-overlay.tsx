"use client";

import { useEffect } from "react";
import confetti from "canvas-confetti";
import { motion } from "motion/react";
import { Crown, LayoutGrid, RotateCcw, Trophy } from "lucide-react";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import type { GameOutcome, Player } from "@/types/game";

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
  const { liteMode, prefersReducedMotion, t } = useSettings();

  useEffect(() => {
    soundFx.play("winFanfare");

    if (liteMode || prefersReducedMotion) return;

    const timer = window.setTimeout(() => {
      void confetti({
        particleCount: 70,
        spread: 68,
        origin: { y: 0.62 },
        colors: ["#E5A93C", "#38B27A", "#E05252", "#4A90E2", "#F5F2EB"],
      });
    }, 180);

    return () => window.clearTimeout(timer);
  }, [liteMode, prefersReducedMotion]);

  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const winners = players.filter((p) => outcome.winnerIds.includes(p.id));

  return (
    <motion.div
      initial={liteMode ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={
        liteMode ? { duration: 0.1 } : { type: "spring", stiffness: 280, damping: 26 }
      }
      className="w-full max-w-2xl mx-auto px-4 py-6 space-y-5"
    >
      {/* Winner Hero Card */}
      <div className="surface-card rounded-3xl p-6 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-brass/18 text-brass flex items-center justify-center">
          <Trophy className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink-primary">
            {outcome.headline}
          </h2>
          <p className="text-sm text-ink-secondary max-w-md mx-auto">
            {outcome.subheadline}
          </p>
        </div>

        {/* Winner Avatars */}
        {winners.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {winners.map((w) => (
              <div
                key={w.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-table-elevated border border-white/10"
              >
                <AvatarBadge avatar={w.avatar} color={w.color} size="xs" isBot={w.isBot} />
                <span className="text-sm font-semibold text-ink-primary">{w.nickname}</span>
                {(outcome.scoreDeltas[w.id] ?? 0) > 0 && (
                  <span className="font-mono text-xs font-bold text-emerald">
                    +{outcome.scoreDeltas[w.id]}
                  </span>
                )}
              </div>
            ))}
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
          <span className="text-xs text-ink-muted font-mono">{t("cumulativePts")}</span>
        </div>
        <div className="space-y-2">
          {sortedPlayers.map((player, index) => {
            const delta = outcome.scoreDeltas[player.id] ?? 0;
            return (
              <div
                key={player.id}
                className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-table-elevated/60 border border-white/6"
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
                  {delta > 0 && (
                    <span className="font-mono text-xs font-semibold text-emerald">
                      +{delta}
                    </span>
                  )}
                  <span className="font-mono text-sm font-bold text-ink-primary min-w-[36px] text-right">
                    {player.score}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4">
        {isHost ? (
          <>
            <Button variant="primary" size="lg" onClick={onPlayAgain}>
              <RotateCcw className="w-4 h-4" />
              {t("playAgain")}
            </Button>
            <Button variant="secondary" size="lg" onClick={onReturnToLobby}>
              <LayoutGrid className="w-4 h-4" />
              {t("switchGameLobby")}
            </Button>
          </>
        ) : (
          <div className="sm:col-span-2 text-center py-3 text-sm text-ink-secondary surface-inset rounded-2xl">
            {t("waitingForHostNext")}
          </div>
        )}
      </div>
    </motion.div>
  );
}
