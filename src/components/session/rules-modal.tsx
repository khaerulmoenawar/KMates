"use client";

import { Clock, Hand, Target, Trophy, Users } from "lucide-react";
import { GameIcon } from "@/components/ui/game-icon";
import { Modal } from "@/components/ui/modal";
import { useSettings } from "@/context/settings-context";
import { localizeCatalogEntry } from "@/lib/i18n";
import type { GameCatalogEntry } from "@/types/game";

interface RulesModalProps {
  game: GameCatalogEntry | null;
  open: boolean;
  onClose: () => void;
}

interface VisualStepCard {
  id: "goal" | "turn" | "winning";
  badge: string;
  title: string;
  accentClass: string;
  iconBgClass: string;
  points: string[];
  Icon: typeof Target;
}

/**
 * Clean 3-Card Visual "How to Play" breakdown (Goal -> Your Turn -> Winning)
 * with custom tabletop icons so players scan rules in 5 seconds instead of reading walls of text.
 */
export function RulesModal({ game, open, onClose }: RulesModalProps) {
  const { locale, t } = useSettings();
  if (!game) return null;

  const isId = locale === "id";
  const localized = localizeCatalogEntry(game, locale);
  const sections = localized.rules;

  // Map every game's rule sections cleanly onto the 3 visual pillars: Goal, Your Turn, Winning
  const goalSection = sections[0];
  const turnSection = sections.length >= 3 ? sections[1] : sections[0];
  const winSection = sections[sections.length - 1];

  const goalPoints =
    sections.length >= 3
      ? goalSection.points.slice(0, 2)
      : [localized.tagline, ...(goalSection?.points.slice(0, 1) ?? [])];

  const turnPoints =
    sections.length >= 3
      ? turnSection.points.slice(0, 3)
      : (goalSection?.points.slice(0, 3) ?? [localized.tagline]);

  const winPoints =
    sections.length >= 2
      ? winSection.points.slice(0, 2)
      : (goalSection?.points.slice(-1) ?? [localized.tagline]);

  const cards: VisualStepCard[] = [
    {
      id: "goal",
      badge: "01",
      title: isId ? "Tujuan" : "Goal",
      accentClass: "text-brass",
      iconBgClass: "bg-brass/15 text-brass border-brass/30",
      points: goalPoints,
      Icon: Target,
    },
    {
      id: "turn",
      badge: "02",
      title: isId ? "Giliranmu" : "Your Turn",
      accentClass: "text-cobalt",
      iconBgClass: "bg-cobalt/15 text-cobalt border-cobalt/30",
      points: turnPoints,
      Icon: Hand,
    },
    {
      id: "winning",
      badge: "03",
      title: isId ? "Menang" : "Winning",
      accentClass: "text-emerald",
      iconBgClass: "bg-emerald/15 text-emerald border-emerald/30",
      points: winPoints,
      Icon: Trophy,
    },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("howToPlayTitle", { game: localized.name })}
      subtitle={localized.tagline}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Compact Game Facts Strip */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
            style={{
              backgroundColor: `${localized.accentHex}22`,
              color: localized.accentHex,
            }}
          >
            <GameIcon name={localized.iconName} className="w-3.5 h-3.5" />
            <span>
              {localized.minPlayers}–{localized.maxPlayers}{" "}
              {isId ? "Pemain" : "Players"}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-table-elevated border border-white/10 text-xs text-ink-secondary">
            <Clock className="w-3.5 h-3.5" />
            <span>{localized.durationLabel}</span>
          </span>
          {localized.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/8 text-xs text-ink-secondary"
            >
              <Users className="w-3 h-3" />
              {tag}
            </span>
          ))}
        </div>

        {/* 3-Card Visual Breakdown: Goal / Your Turn / Winning */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {cards.map(({ id, badge, title, accentClass, iconBgClass, points, Icon }) => (
            <div
              key={id}
              className="surface-inset rounded-2xl p-4 flex flex-col gap-3 border border-white/10"
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center ${iconBgClass}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="font-mono text-[11px] font-bold text-ink-muted">
                  STEP {badge}
                </span>
              </div>

              <h3 className={`font-display text-base font-bold ${accentClass}`}>
                {title}
              </h3>

              <ul className="space-y-2 text-xs sm:text-[13px] text-ink-secondary leading-relaxed">
                {points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-white/35 shrink-0" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
