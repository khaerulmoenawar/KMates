"use client";

import { getSupabaseBrowserClient } from "./client";

export interface AuthSessionResult {
  userId: string;
  accessToken: string;
  isAnonymous: boolean;
}

/**
 * Ensures the browser holds an active Supabase session.
 * - If the player is already signed in with a KMates Username & Password account,
 *   returns that account session intact.
 * - Otherwise initializes a temporary Supabase Anonymous Guest session so guests
 *   can immediately create or join online rooms without an account.
 */
export async function ensureAuthSession(): Promise<AuthSessionResult> {
  const supabase = getSupabaseBrowserClient();

  const {
    data: { session: existing },
  } = await supabase.auth.getSession();

  if (existing?.user && existing.access_token) {
    return {
      userId: existing.user.id,
      accessToken: existing.access_token,
      isAnonymous: Boolean(existing.user.is_anonymous),
    };
  }

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.session || !data.user) {
    throw new Error(
      error?.message ??
        "Guest sign-in failed. Enable Anonymous Sign-Ins under Supabase Authentication -> Providers."
    );
  }

  return {
    userId: data.user.id,
    accessToken: data.session.access_token,
    isAnonymous: true,
  };
}

/** Backwards-compatible alias for ensureAuthSession */
export const ensureAnonymousSession = ensureAuthSession;
