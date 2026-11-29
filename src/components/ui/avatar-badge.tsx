"use client";

import { motion } from "motion/react";
import { Check } from "lucide-react";
import { AvatarSvg } from "@/components/ui/avatar-svg";
import { useSettings } from "@/context/settings-context";
import { cn } from "@/lib/utils";

export type AvatarStatusTone = "emerald" | "brass" | "cobalt" | "muted";

interface AvatarBadgeProps {
  avatar: string;
  color: string;
  size?: "xs" | "sm" | "md" | "lg";
  isConnected?: boolean;
  showPresence?: boolean;
  isBot?: boolean;
  /** Highlights the active player with a smooth GPU-safe spotlight halo */
  isActiveTurn?: boolean;
  /** Optional real-time social micro-status pill (e.g. "Ready", "Drawing...", "Thinking...", "Voted") */
  statusPill?: string | null;
  statusTone?: AvatarStatusTone;
  /** Show a crisp vector checkmark icon inside the status pill */
  statusChecked?: boolean;
  className?: string;
}

const SIZES = {
  xs: "w-7 h-7 p-1",
  sm: "w-9 h-9 p-1.5",
  md: "w-11 h-11 p-1.5",
  lg: "w-14 h-14 p-2",
};

const TONE_CLASSES: Record<AvatarStatusTone, string> = {
  emerald: "bg-emerald text-[#091510] border-[#0D0F14]",
  brass: "bg-brass text-[#0D0F14] border-[#0D0F14]",
  cobalt: "bg-cobalt text-white border-[#0D0F14]",
  muted: "bg-table-elevated text-ink-secondary border-white/15",
};

export function AvatarBadge({
  avatar,
  color,
  size = "md",
  isConnected = true,
  showPresence = false,
  isBot = false,
  isActiveTurn = false,
  statusPill,
  statusTone = "emerald",
  statusChecked = false,
  className,
}: AvatarBadgeProps) {
  const { liteMode } = useSettings();

  return (
    <div className={cn("relative inline-flex shrink-0", className)}>
      {isActiveTurn && (
        <motion.span
          aria-hidden="true"
          animate={
            liteMode
              ? { opacity: 0.75, scale: 1.12 }
              : { opacity: [0.35, 0.85, 0.35], scale: [1.06, 1.22, 1.06] }
          }
          transition={
            liteMode
              ? { duration: 0.1 }
              : { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
          }
          style={{ borderColor: color }}
          className="absolute inset-0 rounded-full border-2 pointer-events-none"
        />
      )}
      <div
        className={cn(
          "relative rounded-full flex items-center justify-center border-2 select-none shadow-sm",
          SIZES[size]
        )}
        style={{
          backgroundColor: `${color}22`,
          borderColor: color,
        }}
        aria-hidden="true"
      >
        <AvatarSvg avatarId={isBot ? "bot" : avatar} color={color} />
      </div>
      {showPresence && !statusPill && (
        <span
          className={cn(
            "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#151821]",
            isConnected ? "bg-emerald" : "bg-ink-muted"
          )}
          title={isConnected ? "Online" : "Reconnecting"}
        />
      )}
      {statusPill && (
        <span
          className={cn(
            "absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-[1px] rounded-full border text-[9px] font-mono font-bold leading-tight shadow-sm pointer-events-none inline-flex items-center gap-0.5",
            TONE_CLASSES[statusTone]
          )}
        >
          <span>{statusPill}</span>
          {statusChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
        </span>
      )}
    </div>
  );
}
