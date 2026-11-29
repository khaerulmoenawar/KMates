"use client";

import Link from "next/link";
import {
  BookOpen,
  ChevronLeft,
  Dices,
  Gauge,
  Settings,
  Share2,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useSettings } from "@/context/settings-context";
import { cn } from "@/lib/utils";
import type { SessionMode } from "@/types/game";

interface TopBarProps {
  mode: SessionMode;
  roomCode?: string;
  gameName?: string;
  /** Compact match progress pill shown during gameplay (e.g., "Round 2 / 5" or "Best of 3") */
  seriesHudLabel?: string | null;
  connectionStatus: "connected" | "connecting" | "reconnecting" | "offline" | "local";
  canReturnToLobby?: boolean;
  onReturnToLobby?: () => void;
  onOpenRules?: () => void;
  onOpenShare?: () => void;
  onOpenSettings: () => void;
}

export function TopBar({
  mode,
  roomCode,
  gameName,
  seriesHudLabel,
  connectionStatus,
  canReturnToLobby,
  onReturnToLobby,
  onOpenRules,
  onOpenShare,
  onOpenSettings,
}: TopBarProps) {
  const { soundMuted, toggleMute, liteMode, locale, toggleLocale, t } = useSettings();

  return (
    <header className="shrink-0 w-full border-b border-white/8 bg-[#10151d] px-3 sm:px-5 py-2 flex items-center justify-between gap-2 z-30">
      {/* Left: Brand or Return to Lobby */}
      <div className="flex items-center gap-2 min-w-0">
        {canReturnToLobby && onReturnToLobby ? (
          <button
            type="button"
            onClick={onReturnToLobby}
            className="min-h-[44px] px-2.5 -ml-1 inline-flex items-center gap-1.5 rounded-xl text-sm font-medium text-ink-secondary hover:text-ink-primary hover:bg-white/6 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">{t("lobbyLabel")}</span>
          </button>
        ) : (
          <Link
            href="/"
            className="min-h-[44px] px-2 -ml-1 inline-flex items-center gap-2 rounded-xl hover:bg-white/5 transition-colors"
          >
            <div className="w-8 h-8 rounded-lg bg-brass text-[#12161D] flex items-center justify-center font-bold shrink-0">
              <Dices className="w-4 h-4" />
            </div>
            <span className="font-display font-bold tracking-tight text-ink-primary text-base">
              KMates
            </span>
          </Link>
        )}

        {gameName && (
          <div className="hidden md:flex items-center gap-2 min-w-0 pl-2 border-l border-white/10">
            <span className="text-sm font-semibold text-ink-primary truncate">
              {gameName}
            </span>
          </div>
        )}
      </div>

      {/* Center: Match Series Progress HUD + Room Code */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        {seriesHudLabel && (
          <span className="inline-flex items-center px-2.5 py-1.5 rounded-xl bg-brass/15 border border-brass/30 font-mono text-[11px] sm:text-xs font-bold text-brass truncate">
            {seriesHudLabel}
          </span>
        )}
        {mode === "online" && roomCode ? (
          <button
            type="button"
            onClick={onOpenShare}
            className="min-h-[44px] px-3 rounded-xl bg-table-elevated border border-white/10 hover:bg-table-hover flex items-center gap-2 transition-colors cursor-pointer shrink-0"
            title={t("roomInviteCode")}
          >
            <span
              className={cn(
                "w-2 h-2 rounded-full shrink-0",
                connectionStatus === "connected" && "bg-emerald",
                connectionStatus === "connecting" && "bg-brass",
                connectionStatus === "reconnecting" && "bg-brass",
                connectionStatus === "offline" && "bg-crimson"
              )}
            />
            <span className="font-mono text-sm font-bold tracking-widest text-brass">
              {roomCode}
            </span>
            {connectionStatus === "offline" ? (
              <WifiOff className="w-3.5 h-3.5 text-crimson" />
            ) : (
              <Share2 className="w-3.5 h-3.5 text-ink-secondary" />
            )}
          </button>
        ) : !seriesHudLabel ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-table-elevated/80 border border-white/8 text-xs font-medium text-ink-secondary">
            <Wifi className="w-3.5 h-3.5 text-emerald" />
            <span>{t("passAndPlay")}</span>
          </span>
        ) : null}
      </div>

      {/* Right: Quick EN/ID Toggle, Rules, Mute, Settings */}
      <div className="flex items-center gap-1 shrink-0">
        {liteMode && (
          <span
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-brass/15 text-brass text-[11px] font-mono mr-0.5"
            title="Lite Mode active"
          >
            <Gauge className="w-3 h-3" />
            LITE
          </span>
        )}
        <button
          type="button"
          onClick={toggleLocale}
          aria-label="Switch language between English and Bahasa Indonesia"
          title="Switch English / Bahasa Indonesia"
          className="min-h-[44px] min-w-[44px] px-2 inline-flex items-center justify-center rounded-xl text-xs font-mono font-bold text-brass bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
        >
          {locale === "id" ? "ID" : "EN"}
        </button>
        {onOpenRules && (
          <button
            type="button"
            onClick={onOpenRules}
            aria-label={t("howToPlayBtn")}
            title={t("howToPlayBtn")}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-ink-secondary hover:text-ink-primary hover:bg-white/6 transition-colors cursor-pointer"
          >
            <BookOpen className="w-5 h-5" />
          </button>
        )}
        <button
          type="button"
          onClick={toggleMute}
          aria-label={soundMuted ? "Unmute sound effects" : "Mute sound effects"}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-ink-secondary hover:text-ink-primary hover:bg-white/6 transition-colors cursor-pointer"
        >
          {soundMuted ? (
            <VolumeX className="w-5 h-5 text-crimson" />
          ) : (
            <Volume2 className="w-5 h-5" />
          )}
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label={t("settingsTitle")}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-ink-secondary hover:text-ink-primary hover:bg-white/6 transition-colors cursor-pointer"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
}
