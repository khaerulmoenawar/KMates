"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Dices,
  Flame,
  Heart,
  Laugh,
  Sparkles,
  ThumbsUp,
  Zap,
} from "lucide-react";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { fluidEase, tactileSpring } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { GameSessionView, ReactionPacket } from "@/types/game";

interface VectorReactionDef {
  id: string;
  label: string;
  accentHex: string;
  Icon: typeof Flame;
}

const VECTOR_REACTIONS: VectorReactionDef[] = [
  { id: "flame", label: "Fire", accentHex: "#F59E0B", Icon: Flame },
  { id: "laugh", label: "Laugh", accentHex: "#38B27A", Icon: Laugh },
  { id: "cheer", label: "Nice", accentHex: "#4A90E2", Icon: ThumbsUp },
  { id: "shock", label: "Whoa", accentHex: "#EA7A47", Icon: Zap },
  { id: "dice", label: "Lucky", accentHex: "#26B5B0", Icon: Dices },
  { id: "heart", label: "GG", accentHex: "#E05252", Icon: Heart },
];

const REACTION_MAP = new Map(VECTOR_REACTIONS.map((r) => [r.id, r]));

interface ActiveReaction extends ReactionPacket {
  driftX: number;
  lanePercent: number;
}

/**
 * Isolated leaf overlay that subscribes to real-time vector reactions and floats
 * GPU-composited icon badges upward without re-rendering any parent lobby or game board.
 */
export function FloatingReactions({
  onReaction,
}: {
  onReaction: GameSessionView["onReaction"];
}) {
  const { liteMode } = useSettings();
  const [items, setItems] = useState<ActiveReaction[]>([]);

  useEffect(() => {
    const timers = new Map<string, number>();

    const unsubscribe = onReaction((packet) => {
      const hash = packet.id
        .split("")
        .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      const lanePercent = 12 + (hash % 76);
      const driftX = ((hash % 5) - 2) * 14;

      const enriched: ActiveReaction = {
        ...packet,
        lanePercent,
        driftX,
      };

      setItems((prev) => [...prev.slice(-14), enriched]);

      const tid = window.setTimeout(() => {
        setItems((prev) => prev.filter((item) => item.id !== packet.id));
        timers.delete(packet.id);
      }, liteMode ? 1200 : 2100);
      timers.set(packet.id, tid);
    });

    return () => {
      unsubscribe();
      for (const tid of timers.values()) window.clearTimeout(tid);
      timers.clear();
    };
  }, [onReaction, liteMode]);

  return (
    <div
      aria-live="off"
      className="pointer-events-none fixed inset-x-0 bottom-20 top-16 z-40 overflow-hidden"
    >
      <AnimatePresence>
        {items.map((item) => {
          const def = REACTION_MAP.get(item.emoji) ?? {
            id: item.emoji,
            label: "Reaction",
            accentHex: item.color || "#F59E0B",
            Icon: Sparkles,
          };
          const IconComponent = def.Icon;

          return (
            <motion.div
              key={item.id}
              initial={
                liteMode
                  ? { opacity: 0, y: 0, scale: 0.9 }
                  : { opacity: 0, y: 24, x: 0, scale: 0.6 }
              }
              animate={
                liteMode
                  ? { opacity: [0, 1, 0], y: -90, scale: 1 }
                  : {
                      opacity: [0, 1, 1, 0],
                      y: -210,
                      x: item.driftX,
                      scale: [0.65, 1.12, 1, 0.95],
                    }
              }
              exit={{ opacity: 0 }}
              transition={{
                duration: liteMode ? 1.1 : 1.95,
                ease: fluidEase,
              }}
              style={{ left: `${item.lanePercent}%` }}
              className="absolute bottom-2 -translate-x-1/2 flex flex-col items-center gap-1 will-change-transform"
            >
              <div
                className="w-11 h-11 rounded-2xl bg-[#151821] border flex items-center justify-center shadow-[0_10px_24px_rgba(0,0,0,0.6)]"
                style={{
                  borderColor: `${def.accentHex}70`,
                  color: def.accentHex,
                }}
              >
                <IconComponent className="w-5 h-5" />
              </div>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold text-[#0D0F14] shadow-sm whitespace-nowrap"
                style={{ backgroundColor: item.color }}
              >
                {item.nickname}
              </span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

/**
 * Compact thumb-friendly vector reaction bar for Lobby and Between-Round screens.
 */
export function ReactionBar({
  onSend,
  label,
  className,
}: {
  onSend: (reactionId: string) => void;
  label?: string;
  className?: string;
}) {
  const { liteMode, locale } = useSettings();
  const resolvedLabel =
    label ?? (locale === "id" ? "Reaksi Cepat" : "Quick Reactions");

  return (
    <div
      className={cn(
        "surface-inset rounded-2xl px-3 py-2 flex flex-wrap items-center justify-between gap-2",
        className
      )}
    >
      <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted pl-1">
        {resolvedLabel}
      </span>
      <div className="flex items-center gap-1.5">
        {VECTOR_REACTIONS.map(({ id, label: rLabel, accentHex, Icon }) => (
          <motion.button
            key={id}
            type="button"
            whileHover={liteMode ? undefined : { y: -3, scale: 1.1 }}
            whileTap={liteMode ? undefined : { scale: 0.9 }}
            transition={tactileSpring}
            onClick={() => {
              soundFx.play("tap");
              onSend(id);
            }}
            aria-label={`Send ${rLabel} reaction`}
            title={rLabel}
            style={{ color: accentHex }}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-table-elevated/85 hover:bg-table-hover border border-white/10 inline-flex items-center justify-center cursor-pointer select-none will-change-transform"
          >
            <Icon className="w-4 h-4" />
          </motion.button>
        ))}
      </div>
    </div>
  );
}
