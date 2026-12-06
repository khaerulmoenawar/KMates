"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpen,
  Check,
  ChevronLeft,
  Copy,
  Gauge,
  Languages,
  LayoutGrid,
  LogIn,
  LogOut,
  MoreVertical,
  QrCode,
  Settings,
  Share2,
  Trophy,
  User,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { AccountPill } from "@/components/account/account-pill";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { CountdownPill } from "@/components/ui/countdown-pill";
import { KMatesLogoMark } from "@/components/ui/kmates-logo";
import { useAuth } from "@/context/auth-context";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { cn } from "@/lib/utils";
import type { SessionMode } from "@/types/game";

type ConnectionStatus = "connected" | "connecting" | "reconnecting" | "offline" | "local";

interface TopBarProps {
  mode: SessionMode;
  roomCode?: string;
  gameName?: string;
  /** Full match progress pill shown on desktop (e.g., "Round 2 / 5" or "Best of 3") */
  seriesHudLabel?: string | null;
  /** Ultra-compact match progress badge shown on mobile (e.g., "R2/5") */
  seriesHudCompactLabel?: string | null;
  /** Active turn deadline (epoch ms) mirrored into the mobile HUD when a timer is enabled */
  turnEndsAt?: number | null;
  connectionStatus: ConnectionStatus;
  canReturnToLobby?: boolean;
  onReturnToLobby?: () => void;
  onOpenRules?: () => void;
  onOpenShare?: () => void;
  onOpenSettings: () => void;
}

const ICON_BTN =
  "shrink-0 w-10 h-10 sm:w-11 sm:h-11 inline-flex items-center justify-center rounded-xl text-ink-secondary hover:text-ink-primary hover:bg-white/6 transition-colors cursor-pointer";

function connectionDotClass(status: ConnectionStatus): string {
  switch (status) {
    case "connected":
      return "bg-emerald";
    case "connecting":
    case "reconnecting":
      return "bg-brass";
    case "offline":
      return "bg-crimson";
    default:
      return "bg-emerald";
  }
}

export function TopBar({
  mode,
  roomCode,
  gameName,
  seriesHudLabel,
  seriesHudCompactLabel,
  turnEndsAt,
  connectionStatus,
  canReturnToLobby,
  onReturnToLobby,
  onOpenRules,
  onOpenShare,
  onOpenSettings,
}: TopBarProps) {
  const {
    soundMuted,
    toggleMute,
    liteMode,
    toggleLiteMode,
    locale,
    toggleLocale,
    t,
  } = useSettings();
  const {
    account,
    isRegistered,
    openAuthModal,
    openLeaderboardModal,
    openProfileModal,
    signOut,
  } = useAuth();
  const isId = locale === "id";

  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const normalizedCode = roomCode?.trim().toUpperCase() ?? "";
  const isOnlineRoom = mode === "online" && normalizedCode.length > 0;
  const compactBadge = seriesHudCompactLabel ?? seriesHudLabel ?? null;

  // Close the mobile utility sheet on outside tap, Escape, or when crossing to desktop width
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    const mq = window.matchMedia("(min-width: 640px)");
    const onBreakpoint = (e: MediaQueryListEvent) => {
      if (e.matches) setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    mq.addEventListener("change", onBreakpoint);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onBreakpoint);
    };
  }, [menuOpen]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const runAndClose = (fn?: () => void) => {
    soundFx.play("tap");
    setMenuOpen(false);
    fn?.();
  };

  const copyInviteLink = async () => {
    if (!isOnlineRoom) return;
    const url = `${window.location.origin}/room/${normalizedCode}`;
    try {
      await navigator.clipboard.writeText(url);
      soundFx.play("tap");
      setCopied(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be blocked (insecure context / permissions): fall back to the QR invite sheet
      runAndClose(onOpenShare);
    }
  };

  const leaveLabel = canReturnToLobby
    ? t("lobbyLabel")
    : isId
      ? "Keluar ke Beranda"
      : "Leave to Home";

  return (
    <header
      ref={headerRef}
      className="hud-safe relative shrink-0 w-full border-b border-white/10 bg-[#0D0F14]/95 z-40"
    >
      <div className="h-14 sm:h-16 flex items-center gap-2 sm:gap-3 min-w-0">
        {/* ================= LEFT: Leave + Title + Round ================= */}
        <div className="flex-1 min-w-0 flex items-center gap-1.5 sm:gap-2.5">
          {canReturnToLobby && onReturnToLobby ? (
            <button
              type="button"
              onClick={onReturnToLobby}
              aria-label={leaveLabel}
              title={leaveLabel}
              className="shrink-0 h-10 min-w-10 sm:h-11 sm:px-2.5 -ml-1 inline-flex items-center justify-center gap-1.5 rounded-xl text-sm font-medium text-ink-secondary hover:text-ink-primary hover:bg-white/6 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5 shrink-0" />
              <span className="hidden sm:inline">{t("lobbyLabel")}</span>
            </button>
          ) : (
            <Link
              href="/"
              aria-label={leaveLabel}
              title={leaveLabel}
              className="shrink-0 h-10 w-10 sm:h-11 sm:w-auto sm:px-2 -ml-1 inline-flex items-center justify-center gap-2 rounded-xl hover:bg-white/5 transition-colors"
            >
              <KMatesLogoMark size={30} />
              <span className="hidden sm:inline font-display font-bold tracking-tight text-ink-primary text-base leading-none whitespace-nowrap">
                K<span className="text-brass">Mates</span>
              </span>
            </Link>
          )}

          {gameName && (
            <div className="min-w-0 flex-1 sm:flex-initial flex items-center sm:pl-3 sm:border-l sm:border-white/10">
              <h1
                className="min-w-0 truncate font-display text-sm sm:text-base font-semibold text-ink-primary leading-tight"
                title={gameName}
              >
                {gameName}
              </h1>
            </div>
          )}

          {compactBadge && (
            <span
              className="sm:hidden shrink-0 inline-flex items-center h-7 px-2 rounded-lg bg-brass/15 border border-brass/30 font-mono text-[11px] font-bold text-brass whitespace-nowrap"
              title={seriesHudLabel ?? compactBadge}
            >
              {compactBadge}
            </span>
          )}
          {seriesHudLabel && (
            <span className="hidden sm:inline-flex shrink-0 items-center h-8 px-2.5 rounded-xl bg-brass/15 border border-brass/30 font-mono text-xs font-bold text-brass whitespace-nowrap">
              {seriesHudLabel}
            </span>
          )}
        </div>

        {/* ================= RIGHT (Mobile): Timer + Utility Menu ================= */}
        <div className="sm:hidden shrink-0 flex items-center gap-1">
          {typeof turnEndsAt === "number" && (
            <CountdownPill endsAt={turnEndsAt} className="h-8 px-2 text-xs" />
          )}
          <button
            type="button"
            onClick={() => {
              soundFx.play("tap");
              setMenuOpen((v) => !v);
            }}
            aria-label={isId ? "Menu room" : "Room menu"}
            aria-expanded={menuOpen}
            aria-haspopup="dialog"
            className={cn(ICON_BTN, "relative", menuOpen && "bg-white/8 text-ink-primary")}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <MoreVertical className="w-5 h-5" />}
            {isOnlineRoom && (
              <span
                className={cn(
                  "absolute top-2 right-2 w-2 h-2 rounded-full ring-2 ring-[#0D0F14]",
                  connectionDotClass(connectionStatus)
                )}
              />
            )}
          </button>
        </div>

        {/* ================= RIGHT (Desktop): Inline Secondary Controls ================= */}
        <div className="hidden sm:flex shrink-0 items-center gap-1">
          {isOnlineRoom ? (
            <button
              type="button"
              onClick={onOpenShare}
              className="shrink-0 h-11 px-3 rounded-xl bg-table-elevated border border-white/10 hover:bg-table-hover inline-flex items-center gap-2 transition-colors cursor-pointer mr-1"
              title={t("roomInviteCode")}
            >
              <span
                className={cn("w-2 h-2 rounded-full shrink-0", connectionDotClass(connectionStatus))}
              />
              <span className="font-mono text-sm font-bold tracking-widest text-brass">
                {normalizedCode}
              </span>
              {connectionStatus === "offline" ? (
                <WifiOff className="w-3.5 h-3.5 text-crimson shrink-0" />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-ink-secondary shrink-0" />
              )}
            </button>
          ) : mode === "local" && !seriesHudLabel ? (
            <span className="hidden lg:inline-flex shrink-0 items-center gap-1.5 h-8 px-3 rounded-xl bg-table-elevated/80 border border-white/8 text-xs font-medium text-ink-secondary mr-1">
              <Wifi className="w-3.5 h-3.5 text-emerald" />
              <span>{t("passAndPlay")}</span>
            </span>
          ) : null}

          {liteMode && (
            <span
              className="hidden md:inline-flex shrink-0 items-center gap-1 px-2 py-1 rounded-lg bg-brass/15 text-brass text-[11px] font-mono"
              title="Lite Mode active"
            >
              <Gauge className="w-3 h-3" />
              LITE
            </span>
          )}
          <div className="shrink-0">
            <AccountPill compact />
          </div>
          <button
            type="button"
            onClick={toggleLocale}
            aria-label="Switch language between English and Bahasa Indonesia"
            title="Switch English / Bahasa Indonesia"
            className="shrink-0 h-11 min-w-11 px-2 inline-flex items-center justify-center rounded-xl text-xs font-mono font-bold text-brass bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
          >
            {locale === "id" ? "ID" : "EN"}
          </button>
          {onOpenRules && (
            <button
              type="button"
              onClick={onOpenRules}
              aria-label={t("howToPlayBtn")}
              title={t("howToPlayBtn")}
              className={ICON_BTN}
            >
              <BookOpen className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={toggleMute}
            aria-label={soundMuted ? "Unmute sound effects" : "Mute sound effects"}
            className={ICON_BTN}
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
            className={ICON_BTN}
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ================= MOBILE SLIDE-DOWN UTILITY SHEET ================= */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              key="hud-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: liteMode ? 0.08 : 0.18 }}
              onClick={() => setMenuOpen(false)}
              className="sm:hidden fixed inset-0 -z-10 bg-black/55"
              aria-hidden="true"
            />
            <motion.div
              key="hud-sheet"
              role="dialog"
              aria-label={isId ? "Menu room" : "Room menu"}
              initial={liteMode ? { opacity: 0 } : { opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={liteMode ? { opacity: 0 } : { opacity: 0, y: -10 }}
              transition={
                liteMode
                  ? { duration: 0.08 }
                  : { type: "spring", stiffness: 420, damping: 34 }
              }
              className="sm:hidden absolute left-0 right-0 top-full z-50 border-b border-white/10 bg-[#11141B] shadow-2xl will-change-transform"
            >
              <div className="hud-safe-x">
                <div className="py-3 space-y-3 max-h-[min(72dvh,560px)] overflow-y-auto overscroll-contain">
                  {/* Room code / mode status */}
                  {isOnlineRoom ? (
                    <div className="surface-inset rounded-2xl p-3 flex items-center gap-2.5">
                      <span
                        className={cn(
                          "w-2.5 h-2.5 rounded-full shrink-0",
                          connectionDotClass(connectionStatus)
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-mono uppercase tracking-wider text-ink-muted">
                          {t("roomInviteCode")}
                        </p>
                        <p className="font-mono text-xl font-bold tracking-[0.25em] text-brass leading-tight">
                          {normalizedCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void copyInviteLink()}
                        aria-label={isId ? "Salin tautan undangan" : "Copy invite link"}
                        className="shrink-0 h-10 px-3 rounded-xl bg-brass text-[#0D0F14] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        {copied ? (isId ? "Tersalin" : "Copied") : isId ? "Salin" : "Copy"}
                      </button>
                      <button
                        type="button"
                        onClick={() => runAndClose(onOpenShare)}
                        aria-label={isId ? "Tampilkan QR undangan" : "Show invite QR"}
                        className="shrink-0 w-10 h-10 rounded-xl bg-table-elevated border border-white/10 inline-flex items-center justify-center text-ink-secondary cursor-pointer"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="surface-inset rounded-2xl px-3 py-2.5 flex items-center gap-2 text-xs font-medium text-ink-secondary">
                      <Wifi className="w-4 h-4 text-emerald shrink-0" />
                      <span className="truncate">{t("passAndPlay")}</span>
                      {seriesHudLabel && (
                        <span className="ml-auto shrink-0 font-mono text-[11px] font-bold text-brass">
                          {seriesHudLabel}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Quick toggles */}
                  <div className="grid grid-cols-2 gap-2">
                    {onOpenRules && (
                      <button
                        type="button"
                        onClick={() => runAndClose(onOpenRules)}
                        className="min-h-[46px] px-3 rounded-xl bg-table-elevated border border-white/8 inline-flex items-center gap-2 text-xs font-semibold text-ink-primary cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4 text-brass shrink-0" />
                        <span className="truncate">{t("howToPlayBtn")}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        toggleMute();
                        soundFx.play("tap");
                      }}
                      aria-pressed={!soundMuted}
                      className="min-h-[46px] px-3 rounded-xl bg-table-elevated border border-white/8 inline-flex items-center gap-2 text-xs font-semibold text-ink-primary cursor-pointer"
                    >
                      {soundMuted ? (
                        <VolumeX className="w-4 h-4 text-crimson shrink-0" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-brass shrink-0" />
                      )}
                      <span className="truncate">
                        {soundMuted
                          ? isId
                            ? "Suara Mati"
                            : "Sound Off"
                          : isId
                            ? "Suara Nyala"
                            : "Sound On"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.play("tap");
                        toggleLiteMode();
                      }}
                      aria-pressed={liteMode}
                      className={cn(
                        "min-h-[46px] px-3 rounded-xl border inline-flex items-center gap-2 text-xs font-semibold cursor-pointer",
                        liteMode
                          ? "bg-brass/15 border-brass/40 text-brass"
                          : "bg-table-elevated border-white/8 text-ink-primary"
                      )}
                    >
                      <Gauge className="w-4 h-4 text-brass shrink-0" />
                      <span className="truncate">
                        {liteMode
                          ? isId
                            ? "Mode Lite: Nyala"
                            : "Lite Mode: On"
                          : isId
                            ? "Mode Lite: Mati"
                            : "Lite Mode: Off"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.play("tap");
                        toggleLocale();
                      }}
                      className="min-h-[46px] px-3 rounded-xl bg-table-elevated border border-white/8 inline-flex items-center gap-2 text-xs font-semibold text-ink-primary cursor-pointer"
                    >
                      <Languages className="w-4 h-4 text-brass shrink-0" />
                      <span className="truncate">
                        {locale === "id" ? "Bahasa: ID" : "Language: EN"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => runAndClose(onOpenSettings)}
                      className="col-span-2 min-h-[46px] px-3 rounded-xl bg-table-elevated border border-white/8 inline-flex items-center gap-2 text-xs font-semibold text-ink-primary cursor-pointer"
                    >
                      <Settings className="w-4 h-4 text-brass shrink-0" />
                      <span className="truncate">{t("settingsTitle")}</span>
                    </button>
                  </div>

                  {/* Account */}
                  {isRegistered && account.profile ? (
                    <div className="surface-inset rounded-2xl p-2.5 space-y-2">
                      <div className="flex items-center gap-2.5 min-w-0 px-0.5">
                        <AvatarBadge
                          avatar={account.profile.avatarId}
                          color={account.profile.accentColor}
                          size="xs"
                        />
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink-primary">
                          {account.profile.username}
                        </span>
                        <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-brass/15 text-brass font-mono text-[11px] font-bold">
                          <Trophy className="w-3 h-3" />
                          {account.totalTrophies}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            runAndClose(() => openProfileModal(account.profile?.id))
                          }
                          className="min-h-[42px] rounded-xl bg-table-elevated border border-white/8 inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-ink-primary cursor-pointer"
                        >
                          <User className="w-3.5 h-3.5 text-brass shrink-0" />
                          <span className="truncate">{isId ? "Profil" : "Profile"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => runAndClose(() => openLeaderboardModal())}
                          className="min-h-[42px] rounded-xl bg-table-elevated border border-white/8 inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-ink-primary cursor-pointer"
                        >
                          <Trophy className="w-3.5 h-3.5 text-brass shrink-0" />
                          <span className="truncate">{isId ? "Peringkat" : "Ranks"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => runAndClose(() => void signOut())}
                          className="min-h-[42px] rounded-xl bg-table-elevated border border-white/8 inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-crimson cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{isId ? "Keluar" : "Log Out"}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => runAndClose(() => openLeaderboardModal())}
                        className="min-h-[44px] px-3 rounded-xl bg-table-elevated border border-white/8 inline-flex items-center justify-center gap-2 text-xs font-semibold text-ink-primary cursor-pointer"
                      >
                        <Trophy className="w-4 h-4 text-brass shrink-0" />
                        <span className="truncate">{isId ? "Peringkat" : "Leaderboard"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => runAndClose(() => openAuthModal("signin"))}
                        className="min-h-[44px] px-3 rounded-xl bg-brass/15 border border-brass/35 inline-flex items-center justify-center gap-2 text-xs font-semibold text-brass cursor-pointer"
                      >
                        <LogIn className="w-4 h-4 shrink-0" />
                        <span className="truncate">{isId ? "Masuk" : "Sign In"}</span>
                      </button>
                    </div>
                  )}

                  {/* Host & leave actions */}
                  <div className="space-y-2 pt-1 border-t border-white/8">
                    {canReturnToLobby && onReturnToLobby && (
                      <button
                        type="button"
                        onClick={() => runAndClose(onReturnToLobby)}
                        className="w-full min-h-[46px] px-3 rounded-xl bg-table-elevated border border-white/8 inline-flex items-center gap-2 text-xs font-semibold text-ink-primary cursor-pointer mt-2"
                      >
                        <LayoutGrid className="w-4 h-4 text-brass shrink-0" />
                        <span className="truncate">
                          {isId
                            ? "Akhiri Pertandingan & Ganti Game (Host)"
                            : "End Match & Switch Game (Host)"}
                        </span>
                      </button>
                    )}
                    <Link
                      href="/"
                      onClick={() => setMenuOpen(false)}
                      className="w-full min-h-[46px] px-3 rounded-xl border border-crimson/30 bg-crimson/10 inline-flex items-center gap-2 text-xs font-semibold text-crimson mt-2"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {mode === "online"
                          ? isId
                            ? "Tinggalkan Room"
                            : "Leave Room"
                          : isId
                            ? "Keluar ke Beranda"
                            : "Exit to Home"}
                      </span>
                    </Link>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
