"use client";

import { motion } from "motion/react";
import { Clock } from "lucide-react";
import { useSettings } from "@/context/settings-context";
import { useTurnTimer } from "@/lib/engines/timer";
import { cn, formatClock } from "@/lib/utils";

interface CountdownPillProps {
  endsAt?: number | null;
  onExpire?: () => void;
  remainingSeconds?: number | null;
  isUrgent?: boolean;
  isCritical?: boolean;
  className?: string;
}

/**
 * Turn countdown pill that pulses smoothly during the final 5 seconds
 * using strictly GPU-composited scale/opacity transforms.
 */
export function CountdownPill({
  endsAt,
  onExpire,
  remainingSeconds: explicitSeconds,
  isUrgent: explicitUrgent,
  isCritical: explicitCritical,
  className,
}: CountdownPillProps) {
  const { liteMode } = useSettings();
  const timer = useTurnTimer({
    endsAt: endsAt ?? null,
    onExpire,
  });

  const seconds = explicitSeconds !== undefined ? explicitSeconds : timer.remainingSeconds;
  const urgent = explicitUrgent !== undefined ? explicitUrgent : timer.isUrgent;
  const critical = explicitCritical !== undefined ? explicitCritical : timer.isCritical;

  if (seconds === null) return null;

  return (
    <motion.div
      animate={
        critical && !liteMode
          ? { scale: [1, 1.09, 1] }
          : { scale: 1 }
      }
      transition={
        critical && !liteMode
          ? { duration: 0.7, repeat: Infinity, ease: "easeInOut" }
          : { duration: 0.1 }
      }
      className={cn(
        "px-2.5 py-1 rounded-xl font-mono text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shrink-0 will-change-transform",
        critical
          ? "bg-crimson text-white shadow-sm"
          : urgent
            ? "bg-crimson/20 text-crimson"
            : "bg-table-elevated text-ink-primary",
        className
      )}
    >
      <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
      <span>{formatClock(seconds)}</span>
    </motion.div>
  );
}
