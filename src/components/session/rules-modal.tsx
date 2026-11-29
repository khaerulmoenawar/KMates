"use client";

import { Clock, Users } from "lucide-react";
import { GameIcon } from "@/components/ui/game-icon";
import { Modal } from "@/components/ui/modal";
import type { GameCatalogEntry } from "@/types/game";

interface RulesModalProps {
  game: GameCatalogEntry | null;
  open: boolean;
  onClose: () => void;
}

export function RulesModal({ game, open, onClose }: RulesModalProps) {
  if (!game) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`How to Play: ${game.name}`}
      subtitle={game.tagline}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-5">
        {/* Quick Metadata Strip */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
            style={{
              backgroundColor: `${game.accentHex}22`,
              color: game.accentHex,
            }}
          >
            <GameIcon name={game.iconName} className="w-3.5 h-3.5" />
            <span>
              {game.minPlayers}–{game.maxPlayers} Players
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-table-elevated text-xs text-ink-secondary">
            <Clock className="w-3.5 h-3.5" />
            <span>{game.durationLabel}</span>
          </span>
          {game.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/5 text-xs text-ink-secondary"
            >
              <Users className="w-3 h-3" />
              {tag}
            </span>
          ))}
        </div>

        {/* Rule Sections */}
        <div className="space-y-4">
          {game.rules.map((section, idx) => (
            <div
              key={section.title}
              className="surface-inset rounded-2xl p-4 space-y-2"
            >
              <h3 className="font-display text-sm font-semibold text-brass">
                {idx + 1}. {section.title}
              </h3>
              <ul className="space-y-1.5 text-sm text-ink-secondary leading-relaxed list-disc pl-4">
                {section.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
