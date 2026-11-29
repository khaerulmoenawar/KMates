"use client";

import { getSupabaseBrowserClient } from "./client";

export interface AnonymousAuthResult {
  userId: string;
  accessToken: string;
}

/**
 * Ensures the browser holds a valid Supabase Anonymous Auth session.
 * Players join with just a nickname and avatar — zero email or password required.
 */
export async function ensureAnonymousSession(): Promise<AnonymousAuthResult> {
  const supabase = getSupabaseBrowserClient();

  const {
    data: { session: existing },
  } = await supabase.auth.getSession();

  if (existing?.user && existing.access_token) {
    return {
      userId: existing.user.id,
      accessToken: existing.access_token,
    };
  }

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.session || !data.user) {
    throw new Error(
      error?.message ??
        "Anonymous sign-in failed. Make sure Anonymous Sign-Ins are enabled in your Supabase Auth settings."
    );
  }

  return {
    userId: data.user.id,
    accessToken: data.session.access_token,
  };
}
