"use client";

import { useState, type FormEvent } from "react";
import { KeyRound, Lock, LogIn, ShieldCheck, User, UserPlus } from "lucide-react";
import {
  signInWithUsernameAction,
  signUpWithUsernameAction,
} from "@/app/actions/auth";
import { AvatarSvg } from "@/components/ui/avatar-svg";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useSettings } from "@/context/settings-context";
import { PLAYER_AVATARS, PLAYER_COLORS } from "@/lib/constants";
import { soundFx } from "@/lib/engines/audio";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface AuthModalProps {
  open: boolean;
  initialTab?: "signin" | "register";
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
}

export function AuthModal({
  open,
  initialTab = "signin",
  onClose,
  onSuccess,
}: AuthModalProps) {
  const { locale } = useSettings();
  const isId = locale === "id";

  const [tab, setTab] = useState<"signin" | "register">(initialTab);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [avatarId, setAvatarId] = useState(PLAYER_AVATARS[0].id);
  const [accentColor, setAccentColor] = useState(PLAYER_COLORS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const playableAvatars = PLAYER_AVATARS.filter((a) => a.id !== "bot");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result =
        tab === "register"
          ? await signUpWithUsernameAction({
              username,
              password,
              avatarId,
              accentColor,
            })
          : await signInWithUsernameAction({
              username,
              password,
            });

      if (!result.ok) {
        soundFx.play("error");
        setError(result.error ?? "Authentication failed.");
        setSubmitting(false);
        return;
      }

      // Sync browser Supabase client immediately so Realtime & RLS use the new session
      if (result.sessionTokens && isSupabaseConfigured()) {
        const supabase = getSupabaseBrowserClient();
        await supabase.auth.setSession({
          access_token: result.sessionTokens.accessToken,
          refresh_token: result.sessionTokens.refreshToken,
        });
      }

      soundFx.play("winFanfare");
      setUsername("");
      setPassword("");
      setSubmitting(false);
      await onSuccess();
      onClose();
    } catch (err) {
      soundFx.play("error");
      setError(err instanceof Error ? err.message : "Unable to authenticate.");
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        tab === "register"
          ? isId
            ? "Buat Akun KMates"
            : "Create KMates Account"
          : isId
            ? "Masuk ke KMates"
            : "Sign In to KMates"
      }
      subtitle={
        isId
          ? "Hanya username & kata sandi — tanpa email, tanpa Google."
          : "Username & password only — no email or Google account required."
      }
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        {/* Mode Switch Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl surface-inset">
          <button
            type="button"
            onClick={() => {
              soundFx.play("tap");
              setTab("signin");
              setError(null);
            }}
            className={cn(
              "min-h-[44px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
              tab === "signin"
                ? "bg-brass text-[#0D0F14]"
                : "text-ink-secondary hover:text-ink-primary"
            )}
          >
            <LogIn className="w-4 h-4" />
            <span>{isId ? "Masuk" : "Sign In"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.play("tap");
              setTab("register");
              setError(null);
            }}
            className={cn(
              "min-h-[44px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
              tab === "register"
                ? "bg-brass text-[#0D0F14]"
                : "text-ink-secondary hover:text-ink-primary"
            )}
          >
            <UserPlus className="w-4 h-4" />
            <span>{isId ? "Daftar" : "Register"}</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Username Input */}
          <div className="space-y-1.5">
            <label
              htmlFor="auth-username"
              className="text-xs font-semibold text-ink-secondary flex items-center gap-1.5"
            >
              <User className="w-3.5 h-3.5 text-brass" />
              <span>{isId ? "Username" : "Username"}</span>
            </label>
            <input
              id="auth-username"
              type="text"
              autoComplete="username"
              required
              minLength={3}
              maxLength={20}
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ""))}
              placeholder={isId ? "contoh: bintang_99" : "e.g. night_fox"}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-table-base border border-white/14 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brass"
            />
            {tab === "register" && (
              <p className="text-[11px] text-ink-muted">
                {isId
                  ? "3–20 karakter (huruf, angka, garis bawah)."
                  : "3–20 characters (letters, numbers, underscores)."}
              </p>
            )}
          </div>

          {/* Password Input */}
          <div className="space-y-1.5">
            <label
              htmlFor="auth-password"
              className="text-xs font-semibold text-ink-secondary flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5 text-brass" />
              <span>{isId ? "Kata Sandi" : "Password"}</span>
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={tab === "register" ? "new-password" : "current-password"}
              required
              minLength={6}
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isId ? "Minimal 6 karakter" : "Minimum 6 characters"}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-table-base border border-white/14 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brass"
            />
          </div>

          {/* Custom Vector Avatar & Accent Picker on Registration */}
          {tab === "register" && (
            <div className="space-y-3 pt-1">
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary block">
                  {isId ? "Pilih Avatar Vektor" : "Choose Vector Avatar"}
                </span>
                <div className="grid grid-cols-5 gap-1.5">
                  {playableAvatars.slice(0, 10).map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => {
                        soundFx.play("tap");
                        setAvatarId(av.id);
                      }}
                      aria-label={av.label}
                      title={av.label}
                      className={cn(
                        "h-11 rounded-xl p-2 flex items-center justify-center border transition-colors cursor-pointer",
                        avatarId === av.id
                          ? "bg-brass/20 border-brass"
                          : "bg-table-elevated/70 border-white/10 hover:bg-table-elevated"
                      )}
                    >
                      <AvatarSvg avatarId={av.id} color={accentColor} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-ink-secondary block">
                  {isId ? "Warna Aksen" : "Accent Color"}
                </span>
                <div className="flex flex-wrap gap-2">
                  {PLAYER_COLORS.slice(0, 8).map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Color ${hex}`}
                      onClick={() => {
                        soundFx.play("tap");
                        setAccentColor(hex);
                      }}
                      style={{ backgroundColor: hex }}
                      className={cn(
                        "w-8 h-8 rounded-full border-2 cursor-pointer transition-transform",
                        accentColor === hex
                          ? "border-white scale-110"
                          : "border-transparent opacity-75 hover:opacity-100"
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-crimson/15 border border-crimson/35 px-3.5 py-2.5 text-xs text-ink-primary leading-relaxed">
              {error}
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            className="w-full"
          >
            <KeyRound className="w-4 h-4" />
            {submitting
              ? isId
                ? "Memproses..."
                : "Please wait..."
              : tab === "register"
                ? isId
                  ? "Buat Akun & Masuk"
                  : "Create Account & Sign In"
                : isId
                  ? "Masuk Sekarang"
                  : "Sign In"}
          </Button>
        </form>

        <div className="surface-inset rounded-xl px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-ink-secondary leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-emerald shrink-0 mt-0.5" />
          <span>
            {isId
              ? "Akun terdaftar menyimpan trofi & peringkat dari pertandingan Online (minimal 2 pemain manusia). Mode Lokal & Tamu selalu bebas login."
              : "Registered accounts earn trophies & climb the Online Leaderboard (2+ human matches). Guest & Local Pass-and-Play never require login."}
          </span>
        </div>
      </div>
    </Modal>
  );
}
