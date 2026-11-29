"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Check,
  Edit3,
  Flame,
  Loader2,
  LogOut,
  Percent,
  Trophy,
  X,
} from "lucide-react";
import { updateProfileAction } from "@/app/actions/auth";
import { getPlayerProfileAction } from "@/app/actions/leaderboard";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { AvatarSvg } from "@/components/ui/avatar-svg";
import { Button } from "@/components/ui/button";
import { GameIcon } from "@/components/ui/game-icon";
import { Modal } from "@/components/ui/modal";
import { useSettings } from "@/context/settings-context";
import { getCatalogGame } from "@/games/catalog";
import { PLAYER_AVATARS, PLAYER_COLORS } from "@/lib/constants";
import { soundFx } from "@/lib/engines/audio";
import { cn } from "@/lib/utils";
import type { PlayerProfileDetails } from "@/types/account";

interface ProfileModalProps {
  userId: string | null;
  currentUserId: string | null;
  onClose: () => void;
  onProfileUpdated: () => Promise<void> | void;
  onSignOut: () => Promise<void> | void;
}

export function ProfileModal({
  userId,
  currentUserId,
  onClose,
  onProfileUpdated,
  onSignOut,
}: ProfileModalProps) {
  const { locale } = useSettings();
  const isId = locale === "id";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<PlayerProfileDetails | null>(null);

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editAvatar, setEditAvatar] = useState(PLAYER_AVATARS[0].id);
  const [editColor, setEditColor] = useState(PLAYER_COLORS[0]);
  const [saving, setSaving] = useState(false);

  const isOwnProfile = Boolean(userId && currentUserId && userId === currentUserId);
  const playableAvatars = PLAYER_AVATARS.filter((a) => a.id !== "bot");

  useEffect(() => {
    if (!userId) return;
    let active = true;

    const load = async () => {
      setLoading(true);
      setError(null);
      setEditing(false);
      const res = await getPlayerProfileAction(userId);
      if (!active) return;
      if (!res.ok || !res.data) {
        setError(res.error ?? "Profile not found.");
        setDetails(null);
      } else {
        setDetails(res.data);
        setEditName(res.data.profile.displayName);
        setEditAvatar(res.data.profile.avatarId);
        setEditColor(res.data.profile.accentColor);
      }
      setLoading(false);
    };
    void load();

    return () => {
      active = false;
    };
  }, [userId]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await updateProfileAction({
      displayName: editName,
      avatarId: editAvatar,
      accentColor: editColor,
    });
    if (!res.ok || !res.profile) {
      soundFx.play("error");
      setError(res.error ?? "Could not save profile.");
      setSaving(false);
      return;
    }

    soundFx.play("voteLock");
    setDetails((prev) => (prev ? { ...prev, profile: res.profile! } : prev));
    setEditing(false);
    setSaving(false);
    await onProfileUpdated();
  };

  const bestGame = details?.bestGameId ? getCatalogGame(details.bestGameId) : null;

  return (
    <Modal
      open={Boolean(userId)}
      onClose={onClose}
      title={isId ? "Profil Pemain" : "Player Profile"}
      subtitle={details ? `@${details.profile.username}` : undefined}
      maxWidthClass="max-w-lg"
    >
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-2 text-ink-secondary text-sm">
          <Loader2 className="w-6 h-6 text-brass animate-spin" />
          <span>{isId ? "Memuat profil..." : "Loading profile..."}</span>
        </div>
      ) : error && !details ? (
        <div className="rounded-2xl bg-crimson/15 border border-crimson/35 p-4 text-xs text-center text-ink-primary">
          {error}
        </div>
      ) : details ? (
        <div className="space-y-4">
          {/* Header Identity Card */}
          <div className="surface-inset rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <AvatarBadge
                avatar={details.profile.avatarId}
                color={details.profile.accentColor}
                size="lg"
              />
              <div className="min-w-0">
                <h3 className="font-display text-lg font-bold text-ink-primary truncate">
                  {details.profile.displayName}
                </h3>
                <p className="font-mono text-xs text-ink-muted truncate">
                  @{details.profile.username}
                  {details.overallRank ? ` • #${details.overallRank} Overall` : ""}
                </p>
              </div>
            </div>

            {isOwnProfile && !editing && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setEditing(true)}
              >
                <Edit3 className="w-3.5 h-3.5" />
                {isId ? "Edit" : "Edit"}
              </Button>
            )}
          </div>

          {/* Inline Edit Form (Self Only) */}
          {editing && isOwnProfile && (
            <form
              onSubmit={handleSave}
              className="surface-inset rounded-2xl p-4 space-y-3 border border-brass/30"
            >
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-secondary block">
                  {isId ? "Nama Tampilan" : "Display Name"}
                </label>
                <input
                  type="text"
                  maxLength={24}
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-table-base border border-white/14 text-sm text-ink-primary focus:outline-none focus:border-brass"
                />
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {playableAvatars.slice(0, 10).map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setEditAvatar(av.id)}
                    aria-label={av.label}
                    className={cn(
                      "h-11 rounded-xl p-2 flex items-center justify-center border cursor-pointer",
                      editAvatar === av.id
                        ? "bg-brass/20 border-brass"
                        : "bg-table-elevated/70 border-white/10"
                    )}
                  >
                    <AvatarSvg avatarId={av.id} color={editColor} />
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {PLAYER_COLORS.slice(0, 8).map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Accent ${hex}`}
                    onClick={() => setEditColor(hex)}
                    style={{ backgroundColor: hex }}
                    className={cn(
                      "w-7 h-7 rounded-full border-2 cursor-pointer",
                      editColor === hex ? "border-white scale-110" : "border-transparent opacity-75"
                    )}
                  />
                ))}
              </div>

              {error && (
                <p className="text-xs text-crimson">{error}</p>
              )}

              <div className="flex items-center gap-2 pt-1">
                <Button type="submit" variant="primary" size="sm" disabled={saving} className="flex-1">
                  <Check className="w-4 h-4" />
                  {saving ? (isId ? "Menyimpan..." : "Saving...") : isId ? "Simpan" : "Save"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditing(false)}
                >
                  <X className="w-4 h-4" />
                  {isId ? "Batal" : "Cancel"}
                </Button>
              </div>
            </form>
          )}

          {/* Core Competitive Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="surface-inset rounded-xl p-3 text-center">
              <Trophy className="w-4 h-4 text-brass mx-auto mb-1" />
              <p className="font-mono text-lg font-bold text-ink-primary">
                {details.totalTrophies}
              </p>
              <p className="text-[10px] uppercase font-mono text-ink-muted">
                {isId ? "Trofi" : "Trophies"}
              </p>
            </div>
            <div className="surface-inset rounded-xl p-3 text-center">
              <Percent className="w-4 h-4 text-emerald mx-auto mb-1" />
              <p className="font-mono text-lg font-bold text-ink-primary">
                {details.winRate}%
              </p>
              <p className="text-[10px] uppercase font-mono text-ink-muted">
                {details.totalWins}W / {details.matchesPlayed}G
              </p>
            </div>
            <div className="surface-inset rounded-xl p-3 text-center">
              <Flame className="w-4 h-4 text-brass mx-auto mb-1" />
              <p className="font-mono text-lg font-bold text-ink-primary">
                {details.bestStreak}
              </p>
              <p className="text-[10px] uppercase font-mono text-ink-muted">
                {isId ? "Beruntun" : "Streak"}
              </p>
            </div>
            <div className="surface-inset rounded-xl p-3 text-center">
              {bestGame ? (
                <GameIcon name={bestGame.iconName} className="w-4 h-4 text-cobalt mx-auto mb-1" />
              ) : (
                <Trophy className="w-4 h-4 text-ink-muted mx-auto mb-1" />
              )}
              <p className="font-display text-xs font-bold text-ink-primary truncate mt-1">
                {bestGame?.name ?? "—"}
              </p>
              <p className="text-[10px] uppercase font-mono text-ink-muted mt-0.5">
                {isId ? "Gim Terbaik" : "Best Game"}
              </p>
            </div>
          </div>

          {/* Per-Game Breakdown */}
          <div className="space-y-2">
            <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-ink-secondary">
              {isId ? "Statistik Online per Gim" : "Online Stats by Game"}
            </h4>
            {details.gameStats.length === 0 ? (
              <div className="surface-inset rounded-xl p-4 text-center text-xs text-ink-muted">
                {isId
                  ? "Belum ada pertandingan online yang selesai."
                  : "No completed online matches recorded yet."}
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-0.5">
                {details.gameStats.map((g) => {
                  const catalog = getCatalogGame(g.gameId);
                  return (
                    <div
                      key={g.gameId}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-table-elevated/70 border border-white/8 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {catalog && (
                          <GameIcon
                            name={catalog.iconName}
                            className="w-4 h-4 text-brass shrink-0"
                          />
                        )}
                        <span className="font-semibold text-ink-primary truncate">
                          {catalog?.name ?? g.gameId}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-mono shrink-0">
                        <span className="text-ink-secondary">
                          {g.wins}W/{g.matchesPlayed}G ({g.winRate}%)
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-brass">
                          <Trophy className="w-3.5 h-3.5" />
                          {g.trophies}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sign Out Button for Self */}
          {isOwnProfile && (
            <div className="pt-2 border-t border-white/10">
              <Button
                variant="secondary"
                size="md"
                className="w-full text-crimson hover:bg-crimson/10 border-crimson/25"
                onClick={async () => {
                  await onSignOut();
                  onClose();
                }}
              >
                <LogOut className="w-4 h-4" />
                {isId ? "Keluar Akun" : "Log Out"}
              </Button>
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
