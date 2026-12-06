"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogIn, LogOut, Trophy, User } from "lucide-react";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { useAuth } from "@/context/auth-context";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";

interface AccountPillProps {
  /** Hide text labels on ultra-compact in-game TopBar screens */
  compact?: boolean;
}

/**
 * Compact header account pill:
 * - Registered players: SVG Avatar + @username + Vector Trophy count with quick dropdown
 *   for Profile, Leaderboard, and Log Out.
 * - Guests: Clean vector Leaderboard trigger + Sign In / Register trigger.
 */
export function AccountPill({ compact = false }: AccountPillProps) {
  const { locale } = useSettings();
  const isId = locale === "id";
  const {
    account,
    isRegistered,
    openAuthModal,
    openLeaderboardModal,
    openProfileModal,
    signOut,
  } = useAuth();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [menuOpen]);

  if (!isRegistered || !account.profile) {
    return (
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => {
            soundFx.play("tap");
            openLeaderboardModal();
          }}
          aria-label={isId ? "Papan Peringkat" : "Leaderboard"}
          title={isId ? "Papan Peringkat" : "Leaderboard"}
          className="h-10 w-10 sm:h-11 sm:w-auto sm:min-w-[44px] sm:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-brass text-xs font-semibold transition-colors cursor-pointer shrink-0"
        >
          <Trophy className="w-4 h-4 shrink-0" />
          {!compact && (
            <span className="hidden md:inline whitespace-nowrap">
              {isId ? "Peringkat" : "Ranks"}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            soundFx.play("tap");
            openAuthModal("signin");
          }}
          aria-label={isId ? "Masuk" : "Sign In"}
          title={isId ? "Masuk" : "Sign In"}
          className="h-10 w-10 sm:h-11 sm:w-auto sm:px-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-brass/15 hover:bg-brass/25 border border-brass/35 text-brass text-xs font-semibold transition-colors cursor-pointer shrink-0"
        >
          <LogIn className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline whitespace-nowrap">
            {isId ? "Masuk" : "Sign In"}
          </span>
        </button>
      </div>
    );
  }

  const profile = account.profile;

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => {
          soundFx.play("tap");
          setMenuOpen((v) => !v);
        }}
        className="min-h-[44px] pl-1.5 pr-2.5 inline-flex items-center gap-2 rounded-xl bg-table-surface hover:bg-table-elevated border border-white/12 transition-colors cursor-pointer"
      >
        <AvatarBadge
          avatar={profile.avatarId}
          color={profile.accentColor}
          size="xs"
        />
        <span className="hidden sm:inline text-xs font-semibold text-ink-primary max-w-[96px] truncate">
          {profile.username}
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-brass/15 text-brass font-mono text-[11px] font-bold">
          <Trophy className="w-3 h-3" />
          {account.totalTrophies}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-ink-muted hidden sm:inline" />
      </button>

      {menuOpen && (
        <div className="surface-card absolute right-0 mt-2 w-48 rounded-2xl p-1.5 z-50 space-y-0.5">
          <button
            type="button"
            onClick={() => {
              soundFx.play("tap");
              setMenuOpen(false);
              openProfileModal(profile.id);
            }}
            className="w-full min-h-[42px] px-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold text-ink-primary hover:bg-white/8 transition-colors cursor-pointer"
          >
            <User className="w-4 h-4 text-brass" />
            <span>{isId ? "Profil Saya" : "Profile"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.play("tap");
              setMenuOpen(false);
              openLeaderboardModal();
            }}
            className="w-full min-h-[42px] px-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold text-ink-primary hover:bg-white/8 transition-colors cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-brass" />
            <span>{isId ? "Papan Peringkat" : "Leaderboard"}</span>
          </button>

          <div className="my-1 border-t border-white/10" />

          <button
            type="button"
            onClick={async () => {
              soundFx.play("tap");
              setMenuOpen(false);
              await signOut();
            }}
            className="w-full min-h-[42px] px-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold text-crimson hover:bg-crimson/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{isId ? "Keluar" : "Log Out"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
