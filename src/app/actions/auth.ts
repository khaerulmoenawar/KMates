"use server";

import { PLAYER_AVATARS, PLAYER_COLORS } from "@/lib/constants";
import {
  computeWinRate,
  normalizeUsername,
  usernameToInternalEmail,
  validateUsername,
} from "@/lib/leaderboard/scoring";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  isPublicSupabaseConfigured,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";
import type { AccountSummary, UserProfile } from "@/types/account";

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  profile?: UserProfile;
  sessionTokens?: {
    accessToken: string;
    refreshToken: string;
  };
}

function mapProfileRow(row: {
  id: string;
  username: string;
  display_name: string;
  avatar_id: string;
  accent_color: string;
  created_at: string;
}): UserProfile {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    avatarId: row.avatar_id,
    accentColor: row.accent_color,
    createdAt: row.created_at,
  };
}

/**
 * Registers a brand-new KMates player using ONLY a Username and Password
 * (internally mapped to <username>@kmates.local with zero email input or verification).
 */
export async function signUpWithUsernameAction(input: {
  username: string;
  password: string;
  avatarId?: string;
  accentColor?: string;
}): Promise<AuthActionResult> {
  if (!isPublicSupabaseConfigured()) {
    return {
      ok: false,
      error: "Supabase is not configured. Add your Supabase environment keys to enable accounts.",
    };
  }

  const check = validateUsername(input.username);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }

  const password = input.password ?? "";
  if (password.length < 6) {
    return { ok: false, error: "Password must be at least 6 characters." };
  }

  const displayName = input.username.trim();
  const normalized = normalizeUsername(displayName);
  const internalEmail = usernameToInternalEmail(normalized);

  const validAvatars = new Set(PLAYER_AVATARS.filter((a) => a.id !== "bot").map((a) => a.id));
  const avatarId =
    input.avatarId && validAvatars.has(input.avatarId) ? input.avatarId : PLAYER_AVATARS[0].id;
  const accentColor =
    input.accentColor && /^#[0-9A-Fa-f]{6}$/.test(input.accentColor)
      ? input.accentColor
      : PLAYER_COLORS[0];

  const supabase = await createSupabaseServerClient();
  const lookupClient = isServerSupabaseConfigured() ? createSupabaseAdminClient() : supabase;

  // Case-insensitive username uniqueness check
  const { data: existingProfile } = await lookupClient
    .from("profiles")
    .select("id")
    .ilike("username", normalized)
    .maybeSingle();

  if (existingProfile) {
    return {
      ok: false,
      error: `Username "@${normalized}" is already taken. Pick another one.`,
    };
  }

  let userId: string | null = null;
  let sessionTokens: { accessToken: string; refreshToken: string } | undefined;

  if (isServerSupabaseConfigured()) {
    const admin = createSupabaseAdminClient();
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email: internalEmail,
      password,
      email_confirm: true,
      user_metadata: {
        username: normalized,
        display_name: displayName,
        avatar_id: avatarId,
        accent_color: accentColor,
      },
    });

    if (createErr || !created.user) {
      const msg = createErr?.message?.toLowerCase().includes("already")
        ? `Username "@${normalized}" is already registered.`
        : createErr?.message ?? "Unable to create account.";
      return { ok: false, error: msg };
    }

    userId = created.user.id;

    // Immediately sign in so SSR auth cookies & browser session are hydrated
    const { data: signedIn, error: signInErr } = await supabase.auth.signInWithPassword({
      email: internalEmail,
      password,
    });

    if (signInErr || !signedIn.session) {
      return {
        ok: false,
        error: signInErr?.message ?? "Account created, please sign in with your username.",
      };
    }

    sessionTokens = {
      accessToken: signedIn.session.access_token,
      refreshToken: signedIn.session.refresh_token,
    };
  } else {
    // Fallback when running with publishable key only (requires Email Confirmations OFF in Supabase)
    const { data: signedUp, error: signUpErr } = await supabase.auth.signUp({
      email: internalEmail,
      password,
      options: {
        data: {
          username: normalized,
          display_name: displayName,
          avatar_id: avatarId,
          accent_color: accentColor,
        },
      },
    });

    if (signUpErr || !signedUp.user) {
      const msg = signUpErr?.message?.toLowerCase().includes("already")
        ? `Username "@${normalized}" is already registered.`
        : signUpErr?.message ?? "Could not create account.";
      return { ok: false, error: msg };
    }

    if (!signedUp.session) {
      return {
        ok: false,
        error:
          "Disable 'Confirm email' in Supabase Auth -> Email settings (or configure SUPABASE_SERVICE_ROLE_KEY) for instant username signup.",
      };
    }

    userId = signedUp.user.id;
    sessionTokens = {
      accessToken: signedUp.session.access_token,
      refreshToken: signedUp.session.refresh_token,
    };
  }

  const profileClient = isServerSupabaseConfigured() ? createSupabaseAdminClient() : supabase;
  const { data: profileRow, error: profileErr } = await profileClient
    .from("profiles")
    .upsert(
      {
        id: userId,
        username: normalized,
        display_name: displayName,
        avatar_id: avatarId,
        accent_color: accentColor,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (profileErr || !profileRow) {
    return {
      ok: false,
      error:
        profileErr?.message ??
        "Account created, but profile table could not be updated. Ensure supabase/schema.sql has been applied.",
    };
  }

  return {
    ok: true,
    profile: mapProfileRow(profileRow),
    sessionTokens,
  };
}

/**
 * Signs in an existing KMates player using ONLY Username + Password.
 */
export async function signInWithUsernameAction(input: {
  username: string;
  password: string;
}): Promise<AuthActionResult> {
  if (!isPublicSupabaseConfigured()) {
    return {
      ok: false,
      error: "Supabase is not configured.",
    };
  }

  const trimmed = input.username.trim();
  if (trimmed.length < 3) {
    return { ok: false, error: "Enter your username." };
  }
  if (!input.password) {
    return { ok: false, error: "Enter your password." };
  }

  const normalized = normalizeUsername(trimmed);
  const internalEmail = usernameToInternalEmail(normalized);
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: internalEmail,
    password: input.password,
  });

  if (error || !data.user || !data.session) {
    return {
      ok: false,
      error: "Invalid username or password.",
    };
  }

  const profileClient = isServerSupabaseConfigured() ? createSupabaseAdminClient() : supabase;
  let { data: profileRow } = await profileClient
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .maybeSingle();

  // Self-heal profile row from auth metadata if missing
  if (!profileRow) {
    const meta = (data.user.user_metadata ?? {}) as Record<string, string | undefined>;
    const { data: repaired } = await profileClient
      .from("profiles")
      .upsert(
        {
          id: data.user.id,
          username: normalized,
          display_name: meta.display_name || trimmed,
          avatar_id: meta.avatar_id || PLAYER_AVATARS[0].id,
          accent_color: meta.accent_color || PLAYER_COLORS[0],
        },
        { onConflict: "id" }
      )
      .select("*")
      .single();
    profileRow = repaired ?? null;
  }

  if (!profileRow) {
    return { ok: false, error: "Could not load your player profile." };
  }

  return {
    ok: true,
    profile: mapProfileRow(profileRow),
    sessionTokens: {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
    },
  };
}

export async function signOutAction(): Promise<{ ok: boolean }> {
  if (!isPublicSupabaseConfigured()) return { ok: true };
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  return { ok: true };
}

export async function updateProfileAction(input: {
  displayName: string;
  avatarId: string;
  accentColor: string;
}): Promise<AuthActionResult> {
  if (!isPublicSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.is_anonymous) {
    return { ok: false, error: "Sign in to edit your profile." };
  }

  const displayName = input.displayName.trim().slice(0, 24);
  if (!displayName) {
    return { ok: false, error: "Display name cannot be empty." };
  }

  const validAvatars = new Set(PLAYER_AVATARS.filter((a) => a.id !== "bot").map((a) => a.id));
  const avatarId = validAvatars.has(input.avatarId) ? input.avatarId : PLAYER_AVATARS[0].id;
  const accentColor = /^#[0-9A-Fa-f]{6}$/.test(input.accentColor)
    ? input.accentColor
    : PLAYER_COLORS[0];

  const { data: updated, error } = await supabase
    .from("profiles")
    .update({
      display_name: displayName,
      avatar_id: avatarId,
      accent_color: accentColor,
    })
    .eq("id", user.id)
    .select("*")
    .single();

  if (error || !updated) {
    return { ok: false, error: error?.message ?? "Could not save profile changes." };
  }

  return { ok: true, profile: mapProfileRow(updated) };
}

export async function getCurrentAccountAction(): Promise<AccountSummary> {
  const empty: AccountSummary = {
    status: "anonymous",
    userId: null,
    profile: null,
    totalTrophies: 0,
    totalWins: 0,
    matchesPlayed: 0,
    winRate: 0,
    bestGameId: null,
  };

  if (!isPublicSupabaseConfigured()) return empty;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return empty;
  if (user.is_anonymous) {
    return { ...empty, status: "guest", userId: user.id };
  }

  const [{ data: profileRow }, { data: statRows }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("player_stats").select("*").eq("user_id", user.id),
  ]);

  if (!profileRow) {
    return { ...empty, status: "guest", userId: user.id };
  }

  const stats = statRows ?? [];
  let totalTrophies = 0;
  let totalWins = 0;
  let matchesPlayed = 0;
  let bestGameId: string | null = null;
  let bestGameTrophies = -1;

  for (const s of stats) {
    totalTrophies += s.trophies ?? 0;
    totalWins += s.wins ?? 0;
    matchesPlayed += s.matches_played ?? 0;
    if ((s.trophies ?? 0) > bestGameTrophies) {
      bestGameTrophies = s.trophies ?? 0;
      bestGameId = s.game_id;
    }
  }

  return {
    status: "registered",
    userId: user.id,
    profile: mapProfileRow(profileRow),
    totalTrophies,
    totalWins,
    matchesPlayed,
    winRate: computeWinRate(totalWins, matchesPlayed),
    bestGameId,
  };
}
