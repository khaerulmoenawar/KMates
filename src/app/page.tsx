"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Gauge,
  Hash,
  PlusCircle,
  Settings,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { GameBrowser } from "@/components/catalog/game-browser";
import { SettingsModal } from "@/components/layout/settings-modal";
import { RulesModal } from "@/components/session/rules-modal";
import { Button } from "@/components/ui/button";
import { KMatesLogo } from "@/components/ui/kmates-logo";
import { useSettings } from "@/context/settings-context";
import { GAME_CATALOG } from "@/games/catalog";
import { PLAYER_AVATARS, PLAYER_COLORS } from "@/lib/constants";
import { soundFx } from "@/lib/engines/audio";
import { ensureAnonymousSession } from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { GameCatalogEntry } from "@/types/game";

type ActionMode = "create" | "join" | "local";

export default function LandingPage() {
  const router = useRouter();
  const { soundMuted, toggleMute, liteMode, locale, toggleLocale, t } = useSettings();
  const isId = locale === "id";

  const [actionMode, setActionMode] = useState<ActionMode>("create");
  const [nickname, setNickname] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [avatar, setAvatar] = useState(PLAYER_AVATARS[0].id);
  const [color, setColor] = useState(PLAYER_COLORS[0]);
  const [selectedGameId, setSelectedGameId] = useState("mr-white");
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rulesGame, setRulesGame] = useState<GameCatalogEntry | null>(null);

  const supabaseReady = isSupabaseConfigured();
  const playableGames = GAME_CATALOG.filter((g) => g.status === "playable");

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

    if (actionMode === "join" && roomCode.trim().length !== 4) {
      setActionError(t("errEnterRoomCode"));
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
          actionMode === "create"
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
      setActionError(err instanceof Error ? err.message : "Connection failed.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh-safe flex flex-col">
      {/* Compact Brand Header */}
      <header className="w-full border-b border-white/10 bg-[#0D0F14]/95 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <KMatesLogo size={36} subtitle={t("brandSubtitle")} />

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
              className="min-h-[44px] px-3 inline-flex items-center justify-center rounded-xl text-xs font-mono font-bold text-brass bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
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

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-8">
        {/* Instant-Action Launch Deck (Immediately Above the Fold — Zero Marketing Fluff) */}
        <section aria-label="Start playing" className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Primary 3-Mode Selector & Quick Launch Card */}
          <div className="lg:col-span-8 surface-card rounded-3xl p-4 sm:p-5 space-y-4">
            {/* 3 Instant Mode Tabs: Create Room | Join via 4-Letter Code | Play Locally */}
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
                    ? "bg-emerald text-[#091510] shadow-sm"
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
                        onChange={(e) => setNickname(e.target.value)}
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

                  {/* Compact Avatar & Color Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {PLAYER_AVATARS.slice(0, 10).map((av) => (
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
                              : "bg-table-elevated/70 border-white/10 hover:bg-table-elevated"
                          )}
                        >
                          {av.glyph}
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
                      className="w-full min-h-[48px] px-3.5 rounded-xl bg-table-base border border-white/14 text-sm text-ink-primary focus:outline-none focus:border-emerald"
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
                <div className="rounded-xl bg-crimson/14 border border-crimson/35 px-3.5 py-2.5 text-xs text-ink-primary leading-relaxed">
                  {actionError}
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
                variant={actionMode === "local" ? "emerald" : "primary"}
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

          {/* Right Quick-Action Card: Instant One-Tap Pass & Play + Table Snapshot */}
          <div className="lg:col-span-4 surface-card rounded-3xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald/12 border border-emerald/25 text-emerald font-mono text-[11px] font-bold">
                  <Users className="w-3.5 h-3.5" />
                  {t("localCardBadge")}
                </span>
                <span className="font-mono text-xs font-bold text-brass">
                  {playableGames.length} {isId ? "Gim Siap" : "Games Ready"}
                </span>
              </div>

              <h1 className="font-display text-2xl font-bold tracking-tight text-ink-primary leading-tight">
                {t("localCardTitle")}
              </h1>

              <p className="text-xs text-ink-secondary leading-relaxed">
                {t("localCardDesc")}
              </p>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="surface-inset rounded-xl p-2.5 text-center">
                  <p className="font-mono text-sm font-bold text-brass">4-Char</p>
                  <p className="text-[10px] text-ink-muted mt-0.5">
                    {isId ? "Kode Room" : "Room Code"}
                  </p>
                </div>
                <div className="surface-inset rounded-xl p-2.5 text-center">
                  <p className="font-mono text-sm font-bold text-emerald">2–16</p>
                  <p className="text-[10px] text-ink-muted mt-0.5">
                    {isId ? "Pemain" : "Players"}
                  </p>
                </div>
                <div className="surface-inset rounded-xl p-2.5 text-center">
                  <p className="font-mono text-sm font-bold text-cobalt">AI</p>
                  <p className="text-[10px] text-ink-muted mt-0.5">
                    {isId ? "Bot Siap" : "Solo Bots"}
                  </p>
                </div>
              </div>
            </div>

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
        </section>

        {/* Full Filterable Tabletop Game Catalog */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-ink-primary">
              {t("catalogTitle")}
            </h2>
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

      <footer className="border-t border-white/10 py-5 px-4 text-center text-xs text-ink-muted">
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
