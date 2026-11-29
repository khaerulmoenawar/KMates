import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export function normalizeSupabaseUrl(raw: string | undefined): string {
  if (!raw) return "";
  return raw
    .trim()
    .replace(/\/rest\/v1\/?$/i, "")
    .replace(/\/+$/, "");
}

export function isPublicSupabaseConfigured(): boolean {
  return Boolean(
    normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  );
}

export function isServerSupabaseConfigured(): boolean {
  return Boolean(
    isPublicSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

/**
 * Cookie-backed Supabase SSR server client bound to the requesting user's session.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies();

  return createServerClient(
    normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim(),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Safe to ignore in Server Component read-only context
          }
        },
      },
    }
  );
}

/**
 * Creates a request-scoped Supabase client authenticated with an explicit user JWT.
 * Useful right after anonymous sign-in before browser cookies propagate.
 */
export function createSupabaseTokenClient(accessToken: string): SupabaseClient {
  return createClient(
    normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim(),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    }
  );
}

/**
 * Authoritative secret/service-role client used ONLY in trusted server handlers
 * to deal isolated per-player private states, confirm username accounts, and record match trophies.
 */
export function createSupabaseAdminClient(): SupabaseClient {
  if (!isServerSupabaseConfigured()) {
    throw new Error(
      "Server Supabase Secret Key missing. Set SUPABASE_SERVICE_ROLE_KEY in .env.local or Vercel Environment Variables."
    );
  }
  return createClient(
    normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
    process.env.SUPABASE_SERVICE_ROLE_KEY!.trim(),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}

/**
 * Verifies the authenticated Supabase user from an explicit Bearer token or SSR cookies.
 */
export async function getVerifiedUserFromTokenOrCookies(
  accessToken?: string | null
): Promise<User | null> {
  if (!isPublicSupabaseConfigured()) return null;

  const trimmed = accessToken?.trim();
  if (trimmed) {
    const client = isServerSupabaseConfigured()
      ? createSupabaseAdminClient()
      : createSupabaseTokenClient(trimmed);
    const { data, error } = await client.auth.getUser(trimmed);
    if (!error && data.user) {
      return data.user;
    }
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}

/**
 * Verifies the authenticated Supabase user from SSR cookies OR Authorization Bearer header.
 */
export async function getVerifiedRequestUser(request: Request): Promise<User | null> {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : null;
  return getVerifiedUserFromTokenOrCookies(token);
}
