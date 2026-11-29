"use client";

import { getAvatarGlyph } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface AvatarBadgeProps {
  avatar: string;
  color: string;
  size?: "xs" | "sm" | "md" | "lg";
  isConnected?: boolean;
  showPresence?: boolean;
  isBot?: boolean;
  className?: string;
}

const SIZES = {
  xs: "w-7 h-7 text-sm",
  sm: "w-9 h-9 text-base",
  md: "w-11 h-11 text-xl",
  lg: "w-14 h-14 text-2xl",
};

export function AvatarBadge({
  avatar,
  color,
  size = "md",
  isConnected = true,
  showPresence = false,
  isBot = false,
  className,
}: AvatarBadgeProps) {
  return (
    <div className={cn("relative inline-flex shrink-0", className)}>
      <div
        className={cn(
          "rounded-full flex items-center justify-center border-2 select-none shadow-sm",
          SIZES[size]
        )}
        style={{
          backgroundColor: `${color}26`,
          borderColor: color,
        }}
        aria-hidden="true"
      >
        <span>{getAvatarGlyph(isBot ? "bot" : avatar)}</span>
      </div>
      {showPresence && (
        <span
          className={cn(
            "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#141a22]",
            isConnected ? "bg-emerald" : "bg-ink-muted"
          )}
          title={isConnected ? "Online" : "Reconnecting"}
        />
      )}
    </div>
  );
}
