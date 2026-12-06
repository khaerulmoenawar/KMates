"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { BookOpen, Check, Clock, Users } from "lucide-react";
import { GameIcon } from "@/components/ui/game-icon";
import { useSettings } from "@/context/settings-context";
import { GAME_CATALOG } from "@/games/catalog";
import { soundFx } from "@/lib/engines/audio";
import { localizeCatalogEntry } from "@/lib/i18n";
import { layoutPositionTransition } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { GameCatalogEntry, PlayModeTag } from "@/types/game";

interface GameBrowserProps {
  selectedGameId?: string;
  onSelectGame?: (game: GameCatalogEntry) => void;
  onOpenRules: (game: GameCatalogEntry) => void;
  compact?: boolean;
}

const CATEGORIES = [
  "all",
  "trivia-quiz",
  "social-deduction",
  "word-clue",
  "drawing",
  "bluffing",
  "board-card",
] as const;

const MODE_TAGS: Array<"All" | PlayModeTag> = ["All", "Online", "Pass & Play", "Bots"];

export function GameBrowser({
  selectedGameId,
  onSelectGame,
  onOpenRules,
  compact = false,
}: GameBrowserProps) {
  const { liteMode, locale, t } = useSettings();
  const [category, setCategory] = useState<string>("all");
  const [modeFilter, setModeFilter] = useState<"All" | PlayModeTag>("All");

  const isId = locale === "id";

  const filtered = useMemo(() => {
    return GAME_CATALOG.filter((game) => {
      if (category !== "all" && game.category !== category) return false;
      if (modeFilter !== "All" && !game.tags.includes(modeFilter)) return false;
      return true;
    }).sort((a, b) => {
      if (a.status === b.status) return 0;
      return a.status === "playable" ? -1 : 1;
    });
  }, [category, modeFilter]);

  return (
    <div className="space-y-4">
      {/* Compact Category & Mode Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  soundFx.play("tap");
                  setCategory(cat);
                }}
                className={cn(
                  "min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer",
                  active
                    ? "bg-brass text-[#0D0F14] font-semibold"
                    : "bg-table-surface text-ink-secondary hover:text-ink-primary border border-white/10"
                )}
              >
                {t(`cat_${cat}`)}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {MODE_TAGS.map((tag) => {
            const active = modeFilter === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  soundFx.play("tap");
                  setModeFilter(tag);
                }}
                className={cn(
                  "min-h-[40px] px-3 rounded-xl text-xs font-medium transition-colors cursor-pointer border",
                  active
                    ? "bg-white/14 text-ink-primary border-white/25"
                    : "bg-transparent text-ink-secondary border-white/10 hover:bg-white/5"
                )}
              >
                {tag === "All" ? t("anyMode") : tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bold Obsidian Game Cards Grid with GPU layout="position" */}
      <div
        className={cn(
          "grid gap-3.5",
          compact
            ? "grid-cols-1 sm:grid-cols-2"
            : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        )}
      >
        {filtered.map((rawGame) => {
          const game = localizeCatalogEntry(rawGame, locale);
          const isSelected = selectedGameId === game.id;
          const isPlayable = game.status === "playable";

          return (
            <motion.div
              key={game.id}
              layout="position"
              transition={layoutPositionTransition(liteMode)}
              className={cn(
                "surface-card rounded-2xl p-4 flex flex-col justify-between gap-3.5 transition-colors hover:border-white/20",
                isSelected && "ring-2 ring-brass",
                !isPlayable && "opacity-70"
              )}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-white/10"
                      style={{
                        backgroundColor: `${game.accentHex}22`,
                        color: game.accentHex,
                      }}
                    >
                      <GameIcon name={game.iconName} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold text-ink-primary leading-tight truncate">
                        {game.name}
                      </h3>
                      <div className="flex items-center gap-2 text-[11px] text-ink-secondary mt-1">
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-ink-primary/90">
                          <Users className="w-3 h-3 text-brass" />
                          {game.minPlayers}–{game.maxPlayers} {isId ? "Pemain" : "Players"}
                        </span>
                        <span className="text-white/20">•</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {game.durationLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-ink-secondary leading-relaxed line-clamp-2">
                  {game.tagline}
                </p>

                {/* Mode Tags (Online / Pass & Play / Bots) */}
                <div className="flex flex-wrap gap-1.5">
                  {game.tags.map((tag) => (
                    <span
                      key={tag}
                      className={cn(
                        "text-[11px] font-medium px-2.5 py-0.5 rounded-lg border",
                        tag === "Online"
                          ? "bg-brass/10 border-brass/25 text-brass"
                          : tag === "Pass & Play"
                            ? "bg-emerald/10 border-emerald/25 text-emerald"
                            : "bg-cobalt/12 border-cobalt/25 text-cobalt"
                      )}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                {onSelectGame && (
                  <button
                    type="button"
                    disabled={!isPlayable}
                    onClick={() => {
                      soundFx.play("tap");
                      onSelectGame(rawGame);
                    }}
                    className={cn(
                      "flex-1 min-h-[44px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed",
                      isSelected
                        ? "bg-brass text-[#0D0F14]"
                        : isPlayable
                          ? "bg-table-elevated hover:bg-table-hover text-ink-primary border border-white/10"
                          : "bg-table-elevated/40 text-ink-muted border border-white/5"
                    )}
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-4 h-4" />
                        {t("btnSelected")}
                      </>
                    ) : isPlayable ? (
                      t("btnSelectGame")
                    ) : (
                      t("btnInQueue")
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    soundFx.play("tap");
                    onOpenRules(rawGame);
                  }}
                  aria-label={`Rules for ${game.name}`}
                  className={cn(
                    "min-h-[44px] min-w-[44px] px-3 rounded-xl text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/10 text-ink-secondary hover:text-ink-primary inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
                    !onSelectGame && "flex-1"
                  )}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>{t("btnRules")}</span>
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="surface-inset rounded-2xl p-8 text-center text-sm text-ink-secondary">
          {t("noGamesMatch")}
        </div>
      )}
    </div>
  );
}
