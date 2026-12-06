"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Gauge,
  Hash,
  PlusCircle,
  Settings,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { createOnlineRoomAction, joinOnlineRoomAction } from "@/app/actions/rooms";
import { AccountPill } from "@/components/account/account-pill";
import { GameBrowser } from "@/components/catalog/game-browser";
import { SettingsModal } from "@/components/layout/settings-modal";
import { RulesModal } from "@/components/session/rules-modal";
import { AvatarSvg } from "@/components/ui/avatar-svg";
import { Button } from "@/components/ui/button";
import { KMatesLogo } from "@/components/ui/kmates-logo";
import { useAuth } from "@/context/auth-context";
import { useSettings } from "@/context/settings-context";
import { GAME_CATALOG } from "@/games/catalog";
import { PLAYER_AVATARS, PLAYER_COLORS } from "@/lib/constants";
import { soundFx } from "@/lib/engines/audio";
import { ensureAuthSession } from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { GameCatalogEntry } from "@/types/game";

type ActionMode = "create" | "join" | "local";

export default function LandingPage() {
  const router = useRouter();
  const { soundMuted, toggleMute, liteMode, locale, toggleLocale, t } = useSettings();
  const { account, isRegistered, openAuthModal } = useAuth();
  const isId = locale === "id";

  const [actionMode, setActionMode] = useState<ActionMode>("create");
  const [nicknameInput, setNicknameInput] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState("");
  const [avatarChoice, setAvatarChoice] = useState<string | null>(null);
  const [colorChoice, setColorChoice] = useState<string | null>(null);
  const [selectedGameId, setSelectedGameId] = useState("mr-white");
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rulesGame, setRulesGame] = useState<GameCatalogEntry | null>(null);

  const supabaseReady = isSupabaseConfigured();
  const playableGames = GAME_CATALOG.filter((g) => g.status === "playable");
  const selectableAvatars = PLAYER_AVATARS.filter((a) => a.id !== "bot");

  // Automatically default to signed-in profile's name, SVG avatar & accent color when available
  const nickname = nicknameInput ?? account.profile?.displayName ?? "";
  const avatar = avatarChoice ?? account.profile?.avatarId ?? PLAYER_AVATARS[0].id;
  const color = colorChoice ?? account.profile?.accentColor ?? PLAYER_COLORS[0];

  const handleActionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setActionError(null);

    if (actionMode === "local") {
      soundFx.play("cardDeal");
      router.push(`/play/local?game=${selectedGameId}`);
      return;
    }

    if (!supabaseReady) {
      setActionError(`${t("supabaseUnlinkedLead")} ${t("supabaseUnlinkedBody")}`);
      return;
    }

    const cleanName = nickname.trim();
    if (!cleanName) {
      setActionError(t("errEnterNickname"));
      return;
    }

    const normalizedCode = roomCode.trim().toUpperCase();
    if (actionMode === "join" && normalizedCode.length !== 4) {
      setActionError(t("errEnterRoomCode"));
      return;
    }

    setSubmitting(true);
    try {
      // Preserves existing Username/Password account OR initializes anonymous guest session
      const auth = await ensureAuthSession();

      // Strictly await verified DB persistence BEFORE redirecting to /room/[code]
      const result =
        actionMode === "create"
          ? await createOnlineRoomAction({
              nickname: cleanName,
              avatar,
              color,
              activeGameId: selectedGameId,
              accessToken: auth.accessToken,
            })
          : await joinOnlineRoomAction({
              code: normalizedCode,
              nickname: cleanName,
              avatar,
              color,
              accessToken: auth.accessToken,
            });

      if (!result.ok || !result.code) {
        throw new Error(result.error || "Unable to open online room.");
      }

      soundFx.play("cardDeal");
      router.push(`/room/${result.code.trim().toUpperCase()}`);
    } catch (err) {
      soundFx.play("error");
      setActionError(err instanceof Error ? err.message : "Connection failed.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh-safe flex flex-col">
      {/* Compact Brand Header with Vector Account Pill */}
      <header className="hud-safe w-full border-b border-white/10 bg-[#0D0F14]/95 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto h-14 sm:h-16 flex items-center justify-between gap-2 min-w-0">
          <KMatesLogo size={32} subtitle={t("brandSubtitle")} />

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {liteMode && (
              <span className="hidden md:inline-flex shrink-0 items-center gap-1 px-2.5 py-1 rounded-lg bg-brass/15 text-brass text-[11px] font-mono">
                <Gauge className="w-3.5 h-3.5" />
                LITE
              </span>
            )}
            <AccountPill />
            <button
              type="button"
              onClick={toggleLocale}
              aria-label="Switch language between English and Bahasa Indonesia"
              title="English / Bahasa Indonesia"
              className="h-10 min-w-10 sm:h-11 sm:min-w-11 px-2 sm:px-2.5 shrink-0 inline-flex items-center justify-center rounded-xl text-xs font-mono font-bold text-brass bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
            >
              {locale === "id" ? "ID" : "EN"}
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={soundMuted ? "Unmute sound effects" : "Mute sound effects"}
              className="h-10 w-10 sm:h-11 sm:w-11 shrink-0 inline-flex items-center justify-center rounded-xl text-ink-secondary hover:text-ink-primary hover:bg-white/6 transition-colors cursor-pointer"
            >
              {soundMuted ? (
                <VolumeX className="w-5 h-5 text-crimson" />
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={t("settingsTitle")}
              className="h-10 w-10 sm:h-11 sm:w-11 shrink-0 inline-flex items-center justify-center rounded-xl text-ink-secondary hover:text-ink-primary hover:bg-white/6 transition-colors cursor-pointer"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-8">
        {/* Consolidated Instant-Action Primary Deck (Create Room | Join Code | Play Locally) */}
        <section aria-label="Start playing" className="max-w-3xl mx-auto w-full">
          <div className="surface-card rounded-3xl p-4 sm:p-6 space-y-4 border border-brass/25">
            {/* Consolidated 3-Mode Tab Bar */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl surface-inset">
              <button
                type="button"
                onClick={() => {
                  soundFx.play("tap");
                  setActionMode("create");
                  setActionError(null);
                }}
                className={cn(
                  "min-h-[46px] px-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
                  actionMode === "create"
                    ? "bg-brass text-[#0D0F14] shadow-sm"
                    : "text-ink-secondary hover:text-ink-primary"
                )}
              >
                <PlusCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">{t("tabCreateRoom")}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFx.play("tap");
                  setActionMode("join");
                  setActionError(null);
                }}
                className={cn(
                  "min-h-[46px] px-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
                  actionMode === "join"
                    ? "bg-brass text-[#0D0F14] shadow-sm"
                    : "text-ink-secondary hover:text-ink-primary"
                )}
              >
                <Hash className="w-4 h-4 shrink-0" />
                <span className="truncate">{t("tabJoinCode")}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFx.play("tap");
                  setActionMode("local");
                  setActionError(null);
                }}
                className={cn(
                  "min-h-[46px] px-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
                  actionMode === "local"
                    ? "bg-brass text-[#0D0F14] shadow-sm"
                    : "text-ink-secondary hover:text-ink-primary"
                )}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span className="truncate">{t("playLocally")}</span>
              </button>
            </div>

            <form onSubmit={handleActionSubmit} className="space-y-4">
              {actionMode !== "local" ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="online-nickname"
                        className="text-xs font-semibold text-ink-secondary block"
                      >
                        {t("nicknameLabel")}
                      </label>
                      <input
                        id="online-nickname"
                        type="text"
                        maxLength={24}
                        value={nickname}
                        onChange={(e) => setNicknameInput(e.target.value)}
                        placeholder={t("nicknamePlaceholder")}
                        className="w-full min-h-[46px] px-3.5 rounded-xl bg-table-base border border-white/14 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brass"
                      />
                    </div>

                    {actionMode === "join" ? (
                      <div className="space-y-1.5">
                        <label
                          htmlFor="online-room-code"
                          className="text-xs font-semibold text-ink-secondary block"
                        >
                          {t("roomCodeLabel")}
                        </label>
                        <input
                          id="online-room-code"
                          type="text"
                          maxLength={4}
                          value={roomCode}
                          onChange={(e) =>
                            setRoomCode(
                              e.target.value.toUpperCase().replace(/[^A-Z]/g, "")
                            )
                          }
                          placeholder="ABCD"
                          className="w-full min-h-[46px] px-3.5 rounded-xl bg-table-base border border-white/14 font-mono text-base font-bold tracking-[0.28em] uppercase text-brass placeholder:text-ink-muted placeholder:tracking-normal focus:outline-none focus:border-brass"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <label
                          htmlFor="starter-game"
                          className="text-xs font-semibold text-ink-secondary block"
                        >
                          {t("starterGameLabel")}
                        </label>
                        <select
                          id="starter-game"
                          value={selectedGameId}
                          onChange={(e) => setSelectedGameId(e.target.value)}
                          className="w-full min-h-[46px] px-3.5 rounded-xl bg-table-base border border-white/14 text-sm text-ink-primary focus:outline-none focus:border-brass"
                        >
                          {playableGames.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name} ({g.minPlayers}–{g.maxPlayers}p)
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Geometric Vector Avatar & Accent Picker */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {selectableAvatars.slice(0, 10).map((av) => (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => {
                            soundFx.play("tap");
                            setAvatarChoice(av.id);
                          }}
                          aria-label={av.label}
                          title={av.label}
                          className={cn(
                            "w-11 h-11 p-2 rounded-xl flex items-center justify-center border transition-colors cursor-pointer",
                            avatar === av.id
                              ? "bg-brass/20 border-brass"
                              : "bg-table-elevated/70 border-white/10 hover:bg-table-elevated"
                          )}
                        >
                          <AvatarSvg avatarId={av.id} color={color} />
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {PLAYER_COLORS.slice(0, 8).map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Select color ${hex}`}
                          onClick={() => {
                            soundFx.play("tap");
                            setColorChoice(hex);
                          }}
                          style={{ backgroundColor: hex }}
                          className={cn(
                            "w-8 h-8 rounded-full border-2 cursor-pointer transition-transform",
                            color === hex
                              ? "border-white scale-110"
                              : "border-transparent opacity-75 hover:opacity-100"
                          )}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Guest vs Registered Trophy Notice */}
                  {!isRegistered && (
                    <div className="surface-inset rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-secondary">
                      <span className="inline-flex items-center gap-1.5">
                        <Trophy className="w-3.5 h-3.5 text-brass shrink-0" />
                        <span>
                          {isId
                            ? "Bermain sebagai Tamu — hanya akun terdaftar yang meraih trofi & masuk papan peringkat."
                            : "Playing as Guest — only registered accounts earn trophies & rank on the leaderboard."}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => openAuthModal("register")}
                        className="font-semibold text-brass hover:underline cursor-pointer"
                      >
                        {isId ? "Buat Akun" : "Create Account"}
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="local-starter-game"
                      className="text-xs font-semibold text-ink-secondary block"
                    >
                      {t("starterGameLabel")}
                    </label>
                    <select
                      id="local-starter-game"
                      value={selectedGameId}
                      onChange={(e) => setSelectedGameId(e.target.value)}
                      className="w-full min-h-[48px] px-3.5 rounded-xl bg-table-base border border-white/14 text-sm text-ink-primary focus:outline-none focus:border-brass"
                    >
                      {playableGames.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name} ({g.minPlayers}–{g.maxPlayers}p)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="surface-inset rounded-xl px-3.5 py-2.5 text-xs text-ink-secondary leading-snug">
                    {t("localCardDesc")}
                  </div>
                </div>
              )}

              {actionError && (
                <div
                  role="alert"
                  className="rounded-xl bg-crimson/14 border border-crimson/35 px-3.5 py-2.5 flex items-start gap-2 text-xs text-ink-primary leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 text-crimson shrink-0 mt-0.5" />
                  <span>{actionError}</span>
                </div>
              )}

              {actionMode !== "local" && !supabaseReady && (
                <div className="rounded-xl surface-inset px-3.5 py-2.5 text-xs text-ink-secondary leading-relaxed">
                  <span className="font-semibold text-brass">
                    {t("supabaseUnlinkedLead")}
                  </span>{" "}
                  {t("supabaseUnlinkedBody")}
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting}
                className="w-full"
              >
                {submitting
                  ? t("btnConnecting")
                  : actionMode === "create"
                    ? t("btnCreateOnline")
                    : actionMode === "join"
                      ? t("btnJoinOnline")
                      : t("localStartBtn")}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </form>
          </div>
        </section>

        {/* Full Filterable Tabletop Game Catalog */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-ink-primary">
              {t("catalogTitle")}
            </h1>
            <span className="text-xs font-mono text-ink-muted">
              {t("catalogDesc", { count: playableGames.length })}
            </span>
          </div>

          <GameBrowser
            selectedGameId={selectedGameId}
            onSelectGame={(game) => {
              setSelectedGameId(game.id);
              router.push(`/play/local?game=${game.id}`);
            }}
            onOpenRules={(game) => setRulesGame(game)}
          />
        </section>
      </main>

      <footer className="py-6 px-4 text-center text-xs text-slate-500">
        KMates - est. 2026
      </footer>

      <RulesModal
        game={rulesGame}
        open={Boolean(rulesGame)}
        onClose={() => setRulesGame(null)}
      />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
