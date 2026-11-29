"use client";

import { useState, type FormEvent } from "react";
import { motion } from "motion/react";
import {
  BookOpen,
  Bot,
  Check,
  Copy,
  Crown,
  LayoutGrid,
  Play,
  Plus,
  QrCode as QrIcon,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { GameBrowser } from "@/components/catalog/game-browser";
import { ReactionBar } from "@/components/session/floating-reactions";
import { MatchSettingsPanel } from "@/components/session/match-settings-panel";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { AvatarSvg } from "@/components/ui/avatar-svg";
import { Button } from "@/components/ui/button";
import { GameIcon } from "@/components/ui/game-icon";
import { Modal } from "@/components/ui/modal";
import { QrCode } from "@/components/ui/qr-code";
import { useAuth } from "@/context/auth-context";
import { useSettings } from "@/context/settings-context";
import { getCatalogGame } from "@/games/catalog";
import { PLAYER_AVATARS, PLAYER_COLORS } from "@/lib/constants";
import { soundFx } from "@/lib/engines/audio";
import { localizeCatalogEntry } from "@/lib/i18n";
import { layoutPositionTransition } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { GameCatalogEntry, GameSessionView } from "@/types/game";

interface LobbyViewProps {
  session: GameSessionView;
  onOpenRules: (game: GameCatalogEntry) => void;
}

export function LobbyView({ session, onOpenRules }: LobbyViewProps) {
  const { liteMode, locale, t } = useSettings();
  const { openProfileModal } = useAuth();
  const [gamePickerOpen, setGamePickerOpen] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [newPlayerAvatar, setNewPlayerAvatar] = useState(PLAYER_AVATARS[4].id);
  const [newPlayerColor, setNewPlayerColor] = useState(PLAYER_COLORS[4]);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showQr, setShowQr] = useState(true);

  const rawActiveGame =
    getCatalogGame(session.room?.activeGameId ?? "mr-white") ??
    getCatalogGame("mr-white")!;
  const activeGame = localizeCatalogEntry(rawActiveGame, locale);

  const roomCode = (session.room?.code ?? "LOCL").trim().toUpperCase();
  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/room/${roomCode}`
      : `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/room/${roomCode}`;

  const playerCount = session.players.length;
  const needsMorePlayers = playerCount < activeGame.minPlayers;
  const tooManyPlayers = playerCount > activeGame.maxPlayers;
  const canStart =
    session.isHost &&
    !needsMorePlayers &&
    !tooManyPlayers &&
    activeGame.status === "playable" &&
    !session.isBusy;

  const handleCopy = async (text: string, type: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(text);
      soundFx.play("tap");
      if (type === "code") {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 1800);
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 1800);
      }
    } catch {
      // Clipboard fallback not needed
    }
  };

  const handleAddLocalPlayer = (e: FormEvent) => {
    e.preventDefault();
    if (playerCount >= 16) return;
    soundFx.play("tap");
    session.addLocalPlayer(newPlayerName, newPlayerAvatar, newPlayerColor, false);
    setNewPlayerName("");
    const nextIdx = (playerCount + 1) % (PLAYER_AVATARS.length - 1);
    setNewPlayerAvatar(PLAYER_AVATARS[nextIdx].id);
    setNewPlayerColor(PLAYER_COLORS[(playerCount + 1) % PLAYER_COLORS.length]);
  };

  return (
    <div className="h-full overflow-y-auto px-3 sm:px-5 py-4 sm:py-6">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 pb-8">
        {/* Left/Main Column: Active Game + Settings + Roster */}
        <div className="lg:col-span-8 space-y-4">
          {/* Active Game Hero Card */}
          <div className="surface-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `${activeGame.accentHex}22`,
                    color: activeGame.accentHex,
                  }}
                >
                  <GameIcon name={activeGame.iconName} className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-brass font-semibold">
                    {t("selectedGameLabel")}
                  </p>
                  <h1 className="font-display text-xl sm:text-2xl font-bold text-ink-primary leading-tight">
                    {activeGame.name}
                  </h1>
                  <p className="text-xs sm:text-sm text-ink-secondary mt-1">
                    {activeGame.tagline}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onOpenRules(rawActiveGame)}
                  className="flex-1 sm:flex-initial"
                >
                  <BookOpen className="w-4 h-4" />
                  {t("howToPlayBtn")}
                </Button>
                {session.isHost && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setGamePickerOpen(true)}
                    className="flex-1 sm:flex-initial"
                  >
                    <LayoutGrid className="w-4 h-4 text-brass" />
                    {t("switchGameBtn")}
                  </Button>
                )}
              </div>
            </div>

            {/* Dynamic Per-Game Match Format, Round Count & Timer Settings */}
            {session.room && (
              <MatchSettingsPanel
                game={rawActiveGame}
                settings={session.room.settings}
                editable={session.isHost}
                onChange={(patch) => void session.updateSettings(patch)}
              />
            )}
          </div>

          {/* Player Roster Panel */}
          <div className="surface-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-brass" />
                <h2 className="font-display text-base font-bold text-ink-primary">
                  {t("playersHeader", { count: playerCount, max: activeGame.maxPlayers })}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {activeGame.supportsBots &&
                  session.isHost &&
                  playerCount < activeGame.maxPlayers && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => session.addLocalPlayer("", "bot", undefined, true)}
                    >
                      <Bot className="w-4 h-4 text-teal" />
                      {t("addAiBot")}
                    </Button>
                  )}
                <span className="text-xs font-mono text-ink-muted">
                  {t("minPlayersLabel", { min: activeGame.minPlayers })}
                </span>
              </div>
            </div>

            {/* Roster List with Live Social Micro-Statuses */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {session.players.map((player) => {
                const statusLabel = player.isBot
                  ? "Bot"
                  : !player.isConnected
                    ? locale === "id"
                      ? "Putus"
                      : "Away"
                    : player.isHost
                      ? "Host"
                      : locale === "id"
                        ? "Siap"
                        : "Ready";
                const statusTone = player.isBot
                  ? "cobalt"
                  : !player.isConnected
                    ? "muted"
                    : player.isHost
                      ? "brass"
                      : "emerald";

                return (
                  <motion.div
                    key={player.id}
                    layout="position"
                    transition={layoutPositionTransition(liteMode)}
                    className="flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-2xl bg-table-elevated/70 border border-white/10"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarBadge
                        avatar={player.avatar}
                        color={player.color}
                        size="sm"
                        isBot={player.isBot}
                        showPresence={session.mode === "online"}
                        isConnected={player.isConnected}
                        statusPill={statusLabel}
                        statusTone={statusTone}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {session.mode === "online" && !player.isBot ? (
                            <button
                              type="button"
                              onClick={() => openProfileModal(player.userId)}
                              className="text-sm font-semibold text-ink-primary hover:text-brass truncate transition-colors cursor-pointer text-left"
                            >
                              {player.nickname}
                            </button>
                          ) : (
                            <p className="text-sm font-semibold text-ink-primary truncate">
                              {player.nickname}
                            </p>
                          )}
                          {player.isHost && (
                            <Crown className="w-3.5 h-3.5 text-brass shrink-0" />
                          )}
                          {player.isBot && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-teal/15 text-teal">
                              BOT
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-ink-muted font-mono">
                          {player.score} pts
                          {session.mode === "online" && session.me?.id === player.id
                            ? locale === "id"
                              ? " • Kamu"
                              : " • You"
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {session.mode === "local" && !player.isBot && (
                        <button
                          type="button"
                          title="Cycle avatar"
                          onClick={() => {
                            const curIdx = PLAYER_AVATARS.findIndex(
                              (a) => a.id === player.avatar
                            );
                            const next =
                              PLAYER_AVATARS[(curIdx + 1) % (PLAYER_AVATARS.length - 1)];
                            soundFx.play("tap");
                            session.updateLocalPlayer(player.id, { avatar: next.id });
                          }}
                          className="min-h-[38px] min-w-[38px] rounded-lg text-xs text-ink-secondary hover:text-ink-primary hover:bg-white/6 cursor-pointer"
                        >
                          Next
                        </button>
                      )}
                      {((session.mode === "local" && playerCount > 2) ||
                        (session.mode === "online" && session.isHost && !player.isHost)) && (
                        <button
                          type="button"
                          aria-label={`Remove ${player.nickname}`}
                          onClick={() => {
                            soundFx.play("tap");
                            session.removeLocalPlayer(player.id);
                          }}
                          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-ink-muted hover:text-crimson hover:bg-crimson/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Live Tabletop Vector Reactions in Lobby */}
            <ReactionBar onSend={session.broadcastReaction} />

            {/* Add Local Player Form (Local Mode Only) */}
            {session.mode === "local" && playerCount < 16 && (
              <form
                onSubmit={handleAddLocalPlayer}
                className="surface-inset rounded-2xl p-3.5 space-y-3"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-ink-secondary">
                  <UserPlus className="w-4 h-4 text-brass" />
                  <span>{t("addLocalHeader")}</span>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newPlayerName}
                    onChange={(e) => setNewPlayerName(e.target.value)}
                    maxLength={24}
                    placeholder={
                      locale === "id"
                        ? `Nama Pemain ${playerCount + 1}...`
                        : `Player ${playerCount + 1} nickname...`
                    }
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-table-base border border-white/12 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brass"
                  />
                  <Button type="submit" variant="secondary" size="sm">
                    <Plus className="w-4 h-4" />
                    {t("addPlayerBtn")}
                  </Button>
                </div>

                {/* Compact Vector Avatar & Color Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1 overflow-x-auto">
                    {PLAYER_AVATARS.filter((a) => a.id !== "bot")
                      .slice(0, 10)
                      .map((av) => (
                        <button
                          key={av.id}
                          type="button"
                          aria-label={av.label}
                          title={av.label}
                          onClick={() => setNewPlayerAvatar(av.id)}
                          className={cn(
                            "w-9 h-9 p-1.5 rounded-lg flex items-center justify-center cursor-pointer border transition-colors",
                            newPlayerAvatar === av.id
                              ? "bg-brass/20 border-brass"
                              : "bg-table-elevated/50 border-white/10"
                          )}
                        >
                          <AvatarSvg avatarId={av.id} color={newPlayerColor} />
                        </button>
                      ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {PLAYER_COLORS.slice(0, 8).map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Color ${hex}`}
                        onClick={() => setNewPlayerColor(hex)}
                        style={{ backgroundColor: hex }}
                        className={cn(
                          "w-6 h-6 rounded-full cursor-pointer border-2",
                          newPlayerColor === hex
                            ? "border-white scale-110"
                            : "border-transparent opacity-75"
                        )}
                      />
                    ))}
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right Column: Share Invite (Online) + Start CTA */}
        <div className="lg:col-span-4 space-y-4">
          {session.mode === "online" && (
            <div className="surface-card rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-mono uppercase text-ink-muted">
                    {t("roomInviteCode")}
                  </p>
                  <p className="font-mono text-3xl font-bold tracking-[0.22em] text-brass mt-0.5">
                    {roomCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQr((v) => !v)}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-table-elevated border border-white/10 inline-flex items-center justify-center text-ink-secondary hover:text-ink-primary cursor-pointer"
                  title="Toggle QR code"
                >
                  <QrIcon className="w-5 h-5" />
                </button>
              </div>

              {showQr && (
                <div className="flex justify-center py-1">
                  <QrCode value={shareUrl} size={156} />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleCopy(roomCode, "code")}
                >
                  {copiedCode ? (
                    <Check className="w-4 h-4 text-emerald" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  {copiedCode ? t("copied") : t("copyCode")}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleCopy(shareUrl, "link")}
                >
                  {copiedLink ? (
                    <Check className="w-4 h-4 text-emerald" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  {copiedLink ? t("copied") : t("copyLink")}
                </Button>
              </div>
            </div>
          )}

          {/* Start Match Card */}
          <div className="surface-card rounded-3xl p-5 space-y-3.5">
            <div className="space-y-1">
              <h3 className="font-display text-base font-bold text-ink-primary">
                {t("readyToDeal")}
              </h3>
              <p className="text-xs text-ink-secondary leading-relaxed">
                {activeGame.supportsHiddenRoles && session.mode === "local"
                  ? t("localShieldHint")
                  : session.mode === "online"
                    ? t("onlineRlsHint")
                    : t("localBoardHint")}
              </p>
            </div>

            {needsMorePlayers && (
              <div className="rounded-xl bg-brass/12 border border-brass/30 px-3 py-2 text-xs text-brass">
                {t("needMorePlayers", {
                  n: activeGame.minPlayers - playerCount,
                  game: activeGame.name,
                })}
              </div>
            )}

            {tooManyPlayers && (
              <div className="rounded-xl bg-crimson/12 border border-crimson/30 px-3 py-2 text-xs text-crimson">
                {t("tooManyPlayers", {
                  game: activeGame.name,
                  max: activeGame.maxPlayers,
                  n: playerCount - activeGame.maxPlayers,
                })}
              </div>
            )}

            {session.isHost ? (
              <Button
                variant="primary"
                size="lg"
                disabled={!canStart}
                onClick={() => {
                  soundFx.play("cardDeal");
                  void session.startGame(activeGame.id);
                }}
                className="w-full"
              >
                <Play className="w-5 h-5" />
                {session.isBusy
                  ? t("startingBtn")
                  : t("startGameBtn", { game: activeGame.name })}
              </Button>
            ) : (
              <div className="surface-inset rounded-xl p-3.5 text-center text-xs text-ink-secondary">
                {t("waitingForHostStart", { game: activeGame.name })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Host Game Switcher Modal */}
      <Modal
        open={gamePickerOpen}
        onClose={() => setGamePickerOpen(false)}
        title={t("switchGameModalTitle")}
        subtitle={t("switchGameModalSubtitle")}
        maxWidthClass="max-w-4xl"
      >
        <GameBrowser
          compact
          selectedGameId={activeGame.id}
          onSelectGame={(game) => {
            void session.switchGame(game.id);
            setGamePickerOpen(false);
          }}
          onOpenRules={(game) => {
            setGamePickerOpen(false);
            onOpenRules(game);
          }}
        />
      </Modal>
    </div>
  );
}
