"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { fluidEase, tactileSpring } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { GameSessionView, ReactionPacket } from "@/types/game";

const TABLE_REACTIONS = ["🔥", "😂", "👏", "😱", "🎲", "❤️"] as const;

interface ActiveReaction extends ReactionPacket {
  driftX: number;
  lanePercent: number;
}

/**
 * Isolated leaf overlay that subscribes to real-time emoji reactions and floats
 * GPU-composited bubbles upward without re-rendering any parent lobby or game board.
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
        {items.map((item) => (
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
                    scale: [0.65, 1.15, 1, 0.95],
                  }
            }
            exit={{ opacity: 0 }}
            transition={{
              duration: liteMode ? 1.1 : 1.95,
              ease: fluidEase,
            }}
            style={{ left: `${item.lanePercent}%` }}
            className="absolute bottom-2 -translate-x-1/2 flex flex-col items-center gap-0.5 will-change-transform"
          >
            <span className="text-3xl sm:text-4xl drop-shadow-[0_6px_12px_rgba(0,0,0,0.55)]">
              {item.emoji}
            </span>
            <span
              className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold text-[#0D0F14] shadow-sm whitespace-nowrap"
              style={{ backgroundColor: item.color }}
            >
              {item.nickname}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/**
 * Compact thumb-friendly reaction bar for Lobby and Between-Round screens.
 */
export function ReactionBar({
  onSend,
  label,
  className,
}: {
  onSend: (emoji: string) => void;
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
        {TABLE_REACTIONS.map((emoji) => (
          <motion.button
            key={emoji}
            type="button"
            whileHover={liteMode ? undefined : { y: -3, scale: 1.14 }}
            whileTap={liteMode ? undefined : { scale: 0.88 }}
            transition={tactileSpring}
            onClick={() => {
              soundFx.play("tap");
              onSend(emoji);
            }}
            aria-label={`Send ${emoji} reaction`}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-table-elevated/80 hover:bg-table-hover border border-white/10 inline-flex items-center justify-center text-xl cursor-pointer select-none will-change-transform"
          >
            {emoji}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
