"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, Check, Copy, Crown, Loader2, LogIn, X } from "lucide-react";
import { joinOnlineRoomAction } from "@/app/actions/rooms";
import { SettingsModal } from "@/components/layout/settings-modal";
import { TopBar } from "@/components/layout/top-bar";
import { ActionHintBar } from "@/components/session/action-hint-bar";
import { FloatingReactions } from "@/components/session/floating-reactions";
import { LobbyView } from "@/components/session/lobby-view";
import { RulesModal } from "@/components/session/rules-modal";
import { AvatarSvg } from "@/components/ui/avatar-svg";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { PhaseStage } from "@/components/ui/phase-stage";
import { QrCode } from "@/components/ui/qr-code";
import { useAuth } from "@/context/auth-context";
import {
  GameSessionProvider,
  useActiveGameSession,
} from "@/context/game-session-context";
import { useSettings } from "@/context/settings-context";
import { getCatalogGame } from "@/games/catalog";
import { getGamePlugin } from "@/games/registry";
import { PLAYER_AVATARS, PLAYER_COLORS } from "@/lib/constants";
import { soundFx } from "@/lib/engines/audio";
import {
  formatSeriesHudCompactLabel,
  formatSeriesHudLabel,
} from "@/lib/session/match-settings";
import { ensureAuthSession } from "@/lib/supabase/auth";
import { cn } from "@/lib/utils";
import type { GameCatalogEntry, SessionMode } from "@/types/game";

interface GameSessionShellProps {
  mode: SessionMode;
  roomCode?: string;
  initialGameId?: string;
}

function SessionShellContent({
  mode,
  roomCode,
  initialGameId = "mr-white",
}: GameSessionShellProps) {
  const { locale, t } = useSettings();
  const { account } = useAuth();
  const session = useActiveGameSession();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rulesGame, setRulesGame] = useState<GameCatalogEntry | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const [joinNameInput, setJoinNameInput] = useState<string | null>(null);
  const [joinAvatarChoice, setJoinAvatarChoice] = useState<string | null>(null);
  const [joinColorChoice, setJoinColorChoice] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const joinName = joinNameInput ?? account.profile?.displayName ?? "";
  const joinAvatar = joinAvatarChoice ?? account.profile?.avatarId ?? PLAYER_AVATARS[1].id;
  const joinColor = joinColorChoice ?? account.profile?.accentColor ?? PLAYER_COLORS[1];

  const activeGameId = session.room?.activeGameId ?? initialGameId;
  const activeCatalogGame = getCatalogGame(activeGameId) ?? getCatalogGame("mr-white")!;
  const activePlugin = getGamePlugin(activeGameId);
  const isPlaying = Boolean(
    session.room && session.room.status !== "lobby" && session.publicState
  );

  const seriesHudLabel = isPlaying
    ? formatSeriesHudLabel(session.matchSeries, session.publicState, locale)
    : null;
  const seriesHudCompactLabel = isPlaying
    ? formatSeriesHudCompactLabel(session.matchSeries, session.publicState)
    : null;
  const rawTurnEndsAt = (session.publicState as { turnEndsAt?: unknown } | null)?.turnEndsAt;
  const hudTurnEndsAt =
    isPlaying && typeof rawTurnEndsAt === "number" && Number.isFinite(rawTurnEndsAt)
      ? rawTurnEndsAt
      : null;

  const currentInternalRound =
    typeof (session.publicState as { round?: unknown } | null)?.round === "number"
      ? ((session.publicState as { round: number }).round)
      : 1;
  const isFirstRound =
    isPlaying &&
    (session.matchSeries?.currentRound ?? 1) === 1 &&
    currentInternalRound <= 1;

  const shareUrl =
    typeof window !== "undefined" && session.room
      ? `${window.location.origin}/room/${session.room.code.trim().toUpperCase()}`
      : "";

  const handleDirectJoin = async (e: FormEvent) => {
    e.preventDefault();
    if (!roomCode || !joinName.trim()) return;
    setJoining(true);
    setJoinError(null);
    try {
      const auth = await ensureAuthSession();
      const result = await joinOnlineRoomAction({
        code: roomCode.trim().toUpperCase(),
        nickname: joinName.trim(),
        avatar: joinAvatar,
        color: joinColor,
        accessToken: auth.accessToken,
      });
      if (!result.ok) throw new Error(result.error || "Unable to join room.");
      window.location.reload();
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : "Failed to join room.");
      setJoining(false);
    }
  };

  const needsDirectJoin =
    mode === "online" &&
    session.connectionStatus === "connected" &&
    Boolean(session.room) &&
    !session.me;

  const stageKey = isPlaying
    ? `game_${activeGameId}_${session.phase}_${session.matchSeries?.currentRound ?? 1}`
    : needsDirectJoin
      ? "direct_join"
      : "lobby";

  return (
    <div className="h-dvh-safe flex flex-col overflow-hidden">
      <TopBar
        mode={mode}
        roomCode={session.room?.code ?? roomCode}
        gameName={activeCatalogGame.name}
        seriesHudLabel={seriesHudLabel}
        seriesHudCompactLabel={seriesHudCompactLabel}
        turnEndsAt={hudTurnEndsAt}
        connectionStatus={session.connectionStatus}
        canReturnToLobby={isPlaying && session.isHost}
        onReturnToLobby={() => void session.returnToLobby()}
        onOpenRules={() => setRulesGame(activeCatalogGame)}
        onOpenShare={() => setShareModalOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {session.hostHandoffNotice && (
        <div className="hud-safe-x shrink-0 bg-brass/18 border-b border-brass/30 py-2 flex items-center justify-center gap-2 text-xs font-medium text-brass min-w-0">
          <Crown className="w-4 h-4 shrink-0" />
          <span className="min-w-0 truncate">{session.hostHandoffNotice}</span>
        </div>
      )}

      {session.error && (
        <div className="hud-safe-x shrink-0 bg-crimson/15 border-b border-crimson/35 py-2.5 flex items-center justify-between gap-3 text-xs text-ink-primary">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-crimson shrink-0" />
            <span className="truncate">{session.error}</span>
          </div>
          <button
            type="button"
            onClick={session.clearError}
            aria-label="Dismiss error"
            className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <ActionHintBar
        gameId={activeGameId}
        phase={session.phase}
        isFirstRound={isFirstRound}
      />

      <FloatingReactions onReaction={session.onReaction} />

      <main className="flex-1 min-h-0 overflow-hidden relative">
        {mode === "online" && session.connectionStatus === "connecting" && !session.room ? (
          <div className="h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
            <Loader2 className="w-8 h-8 text-brass animate-spin" />
            <p className="text-sm font-medium text-ink-secondary">
              {t("connectingRoom")} <span className="font-mono text-brass">{roomCode}</span>...
            </p>
          </div>
        ) : mode === "online" && !session.room && session.connectionStatus === "offline" ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto gap-4">
            <div className="surface-card rounded-3xl p-6 space-y-4 w-full">
              <AlertCircle className="w-9 h-9 text-crimson mx-auto" />
              <h2 className="font-display text-xl font-bold">{t("roomUnavailable")}</h2>
              <p className="text-sm text-ink-secondary">
                {session.error ?? "Check the 4-letter code or switch to offline Pass & Play."}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <Link href="/" className="w-full">
                  <Button variant="secondary" className="w-full">
                    {t("backHome")}
                  </Button>
                </Link>
                <Link href="/play/local" className="w-full">
                  <Button variant="primary" className="w-full">
                    {t("playLocally")}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <PhaseStage phaseKey={stageKey}>
            {needsDirectJoin ? (
              <div className="h-full overflow-y-auto flex items-center justify-center px-4 py-6">
                <form
                  onSubmit={handleDirectJoin}
                  className="surface-card max-w-md w-full rounded-3xl p-6 space-y-4"
                >
                  <div className="text-center space-y-1">
                    <p className="font-mono text-xs uppercase text-brass">
                      Room {session.room?.code}
                    </p>
                    <h1 className="font-display text-2xl font-bold">{t("pickYourSeat")}</h1>
                    <p className="text-xs text-ink-secondary">{t("joinRoomSubtitle")}</p>
                  </div>

                  {joinError && (
                    <div className="rounded-xl bg-crimson/15 border border-crimson/35 px-3 py-2 text-xs text-crimson">
                      {joinError}
                    </div>
                  )}

                  <input
                    type="text"
                    required
                    maxLength={24}
                    value={joinName}
                    onChange={(e) => setJoinNameInput(e.target.value)}
                    placeholder={t("nicknamePlaceholder")}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-table-base border border-white/14 text-sm text-ink-primary focus:outline-none focus:border-brass"
                  />

                  <div className="flex flex-wrap gap-1.5 justify-center">
                    {PLAYER_AVATARS.filter((a) => a.id !== "bot")
                      .slice(0, 12)
                      .map((av) => (
                        <button
                          key={av.id}
                          type="button"
                          aria-label={av.label}
                          title={av.label}
                          onClick={() => setJoinAvatarChoice(av.id)}
                          className={cn(
                            "w-10 h-10 p-1.5 rounded-xl flex items-center justify-center border cursor-pointer",
                            joinAvatar === av.id
                              ? "bg-brass/20 border-brass"
                              : "bg-table-elevated border-white/10"
                          )}
                        >
                          <AvatarSvg avatarId={av.id} color={joinColor} />
                        </button>
                      ))}
                  </div>

                  <div className="flex flex-wrap gap-2 justify-center">
                    {PLAYER_COLORS.slice(0, 10).map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Color ${hex}`}
                        onClick={() => setJoinColorChoice(hex)}
                        style={{ backgroundColor: hex }}
                        className={cn(
                          "w-7 h-7 rounded-full border-2 cursor-pointer",
                          joinColor === hex
                            ? "border-white scale-110"
                            : "border-transparent opacity-75"
                        )}
                      />
                    ))}
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={joining || !joinName.trim()}
                    className="w-full"
                  >
                    <LogIn className="w-4 h-4" />
                    {joining
                      ? t("joiningBtn")
                      : t("joinRoomBtn", { code: session.room?.code ?? "" })}
                  </Button>
                </form>
              </div>
            ) : isPlaying && activePlugin ? (
              <activePlugin.Component
                session={session}
                onOpenRules={() => setRulesGame(activeCatalogGame)}
              />
            ) : (
              <LobbyView
                session={session}
                onOpenRules={(game) => setRulesGame(game)}
              />
            )}
          </PhaseStage>
        )}
      </main>

      <RulesModal
        game={rulesGame}
        open={Boolean(rulesGame)}
        onClose={() => setRulesGame(null)}
      />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {mode === "online" && session.room && (
        <Modal
          open={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          title={t("inviteTitle", { code: session.room.code })}
          subtitle={t("inviteSubtitle")}
        >
          <div className="flex flex-col items-center gap-4 py-2">
            <p className="font-mono text-4xl font-bold tracking-[0.25em] text-brass">
              {session.room.code}
            </p>
            {shareUrl && <QrCode value={shareUrl} size={184} />}
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(shareUrl);
                  soundFx.play("tap");
                  setCopiedShare(true);
                  setTimeout(() => setCopiedShare(false), 1800);
                } catch {
                  // Ignore
                }
              }}
            >
              {copiedShare ? (
                <>
                  <Check className="w-4 h-4" />
                  {t("inviteCopied")}
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  {t("copyInviteLink")}
                </>
              )}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function GameSessionShell(props: GameSessionShellProps) {
  return (
    <GameSessionProvider
      mode={props.mode}
      roomCode={props.roomCode}
      initialGameId={props.initialGameId}
    >
      <SessionShellContent {...props} />
    </GameSessionProvider>
  );
}
