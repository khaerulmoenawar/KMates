"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Dices,
  Gauge,
  Globe,
  Lock,
  Settings,
  Smartphone,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { GameBrowser } from "@/components/catalog/game-browser";
import { SettingsModal } from "@/components/layout/settings-modal";
import { RulesModal } from "@/components/session/rules-modal";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/context/settings-context";
import { GAME_CATALOG } from "@/games/catalog";
import { PLAYER_AVATARS, PLAYER_COLORS } from "@/lib/constants";
import { soundFx } from "@/lib/engines/audio";
import { ensureAnonymousSession } from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { GameCatalogEntry } from "@/types/game";

export default function LandingPage() {
  const router = useRouter();
  const { soundMuted, toggleMute, liteMode, locale, toggleLocale, t } = useSettings();

  const [onlineTab, setOnlineTab] = useState<"create" | "join">("create");
  const [nickname, setNickname] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [avatar, setAvatar] = useState(PLAYER_AVATARS[0].id);
  const [color, setColor] = useState(PLAYER_COLORS[0]);
  const [selectedGameId, setSelectedGameId] = useState("mr-white");
  const [submitting, setSubmitting] = useState(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rulesGame, setRulesGame] = useState<GameCatalogEntry | null>(null);

  const supabaseReady = isSupabaseConfigured();
  const playableGames = GAME_CATALOG.filter((g) => g.status === "playable");

  const handleOnlineSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setOnlineError(null);

    if (!supabaseReady) {
      setOnlineError(`${t("supabaseUnlinkedLead")} ${t("supabaseUnlinkedBody")}`);
      return;
    }

    const cleanName = nickname.trim();
    if (!cleanName) {
      setOnlineError(t("errEnterNickname"));
      return;
    }

    if (onlineTab === "join" && roomCode.trim().length !== 4) {
      setOnlineError(t("errEnterRoomCode"));
      return;
    }

    setSubmitting(true);
    try {
      const auth = await ensureAnonymousSession();
      const res = await fetch("/api/online/room", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.accessToken}`,
        },
        body: JSON.stringify(
          onlineTab === "create"
            ? {
                intent: "create",
                nickname: cleanName,
                avatar,
                color,
                activeGameId: selectedGameId,
              }
            : {
                intent: "join",
                code: roomCode.trim().toUpperCase(),
                nickname: cleanName,
                avatar,
                color,
              }
        ),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to open online room.");
      }

      soundFx.play("cardDeal");
      router.push(`/play/${data.code}`);
    } catch (err) {
      soundFx.play("error");
      setOnlineError(err instanceof Error ? err.message : "Connection failed.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh-safe flex flex-col">
      {/* Compact Header */}
      <header className="w-full border-b border-white/8 bg-[#10151d]/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brass text-[#12161D] flex items-center justify-center shadow-sm">
              <Dices className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-bold text-lg tracking-tight text-ink-primary block leading-none">
                KMates
              </span>
              <span className="text-[11px] text-ink-muted block leading-tight mt-0.5">
                {t("brandSubtitle")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {liteMode && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brass/15 text-brass text-[11px] font-mono">
                <Gauge className="w-3.5 h-3.5" />
                LITE
              </span>
            )}
            <button
              type="button"
              onClick={toggleLocale}
              aria-label="Switch language between English and Bahasa Indonesia"
              title="English / Bahasa Indonesia"
              className="min-h-[44px] px-3 inline-flex items-center justify-center rounded-xl text-xs font-mono font-bold text-brass bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
            >
              {locale === "id" ? "ID • Indo" : "EN • Eng"}
            </button>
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
              onClick={() => setSettingsOpen(true)}
              aria-label={t("settingsTitle")}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-ink-secondary hover:text-ink-primary hover:bg-white/6 transition-colors cursor-pointer"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero + Dual-Mode Launch Deck */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12 sm:space-y-16">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Editorial Intro */}
          <div className="lg:col-span-5 space-y-6 lg:pt-4">
            <div className="space-y-4">
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] text-ink-primary leading-[1.08]">
                {t("heroTitle")}
              </h1>
              <p className="text-base text-ink-secondary leading-relaxed max-w-md">
                {t("heroDesc")}
              </p>
            </div>

            {/* Concrete Capabilities */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 pt-1">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-table-elevated border border-white/8 flex items-center justify-center text-brass shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink-primary">
                    {t("featAntiCheatTitle")}
                  </p>
                  <p className="text-xs text-ink-secondary mt-0.5">
                    {t("featAntiCheatDesc")}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-table-elevated border border-white/8 flex items-center justify-center text-emerald shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink-primary">
                    {t("featOfflineTitle")}
                  </p>
                  <p className="text-xs text-ink-secondary mt-0.5">
                    {t("featOfflineDesc")}
                  </p>
                </div>
              </div>
            </div>

            {/* Direct Local Play Card */}
            <div className="surface-card rounded-3xl p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Users className="w-5 h-5 text-emerald" />
                  <h2 className="font-display text-lg font-bold text-ink-primary">
                    {t("localCardTitle")}
                  </h2>
                </div>
                <span className="text-[11px] font-mono text-emerald uppercase">
                  {t("localCardBadge")}
                </span>
              </div>
              <p className="text-xs text-ink-secondary leading-relaxed">
                {t("localCardDesc")}
              </p>
              <Button
                variant="emerald"
                size="lg"
                className="w-full"
                onClick={() => router.push(`/play/local?game=${selectedGameId}`)}
              >
                {t("localStartBtn")}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Right: Play Online Create / Join Room Card */}
          <div className="lg:col-span-7">
            <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Globe className="w-5 h-5 text-brass" />
                  <h2 className="font-display text-xl font-bold text-ink-primary">
                    {t("onlineCardTitle")}
                  </h2>
                </div>

                <div className="flex rounded-xl bg-table-inset p-1 border border-white/8">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.play("tap");
                      setOnlineTab("create");
                      setOnlineError(null);
                    }}
                    className={cn(
                      "min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                      onlineTab === "create"
                        ? "bg-brass text-[#12161D]"
                        : "text-ink-secondary hover:text-ink-primary"
                    )}
                  >
                    {t("tabCreateRoom")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.play("tap");
                      setOnlineTab("join");
                      setOnlineError(null);
                    }}
                    className={cn(
                      "min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                      onlineTab === "join"
                        ? "bg-brass text-[#12161D]"
                        : "text-ink-secondary hover:text-ink-primary"
                    )}
                  >
                    {t("tabJoinCode")}
                  </button>
                </div>
              </div>

              <form onSubmit={handleOnlineSubmit} className="space-y-4">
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
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder={t("nicknamePlaceholder")}
                      className="w-full min-h-[46px] px-3.5 rounded-xl bg-table-base border border-white/14 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brass"
                    />
                  </div>

                  {onlineTab === "join" ? (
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
                          setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))
                        }
                        placeholder="ABCD"
                        className="w-full min-h-[46px] px-3.5 rounded-xl bg-table-base border border-white/14 font-mono text-base font-bold tracking-[0.25em] uppercase text-brass placeholder:text-ink-muted placeholder:tracking-normal focus:outline-none focus:border-brass"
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

                {/* Avatar Picker */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-ink-secondary block">
                    {t("avatarColorLabel")}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PLAYER_AVATARS.slice(0, 12).map((av) => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => {
                          soundFx.play("tap");
                          setAvatar(av.id);
                        }}
                        aria-label={av.label}
                        className={cn(
                          "w-11 h-11 rounded-xl flex items-center justify-center text-lg border transition-colors cursor-pointer",
                          avatar === av.id
                            ? "bg-brass/20 border-brass"
                            : "bg-table-elevated/60 border-white/8 hover:bg-table-elevated"
                        )}
                      >
                        {av.glyph}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {PLAYER_COLORS.slice(0, 10).map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Select color ${hex}`}
                        onClick={() => {
                          soundFx.play("tap");
                          setColor(hex);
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

                {onlineError && (
                  <div className="rounded-xl bg-crimson/14 border border-crimson/35 px-3.5 py-2.5 text-xs text-ink-primary leading-relaxed">
                    {onlineError}
                  </div>
                )}

                {!supabaseReady && (
                  <div className="rounded-xl bg-table-inset border border-white/8 px-3.5 py-2.5 text-xs text-ink-secondary leading-relaxed">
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
                    : onlineTab === "create"
                      ? t("btnCreateOnline")
                      : t("btnJoinOnline")}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </form>
            </div>
          </div>
        </section>

        {/* Full Curated Game Library Browser */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink-primary">
                {t("catalogTitle")}
              </h2>
              <p className="text-sm text-ink-secondary mt-1">
                {t("catalogDesc", { count: playableGames.length })}
              </p>
            </div>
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

      <footer className="border-t border-white/8 py-6 px-4 text-center text-xs text-ink-muted">
        {t("footerText")}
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
