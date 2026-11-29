import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { cookies } from "next/headers";

function normalizeSupabaseUrl(raw: string | undefined): string {
  if (!raw) return "";
  return raw
    .trim()
    .replace(/\/rest\/v1\/?$/i, "")
    .replace(/\/+$/, "");
}

export function isServerSupabaseConfigured(): boolean {
  return Boolean(
    normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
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
 * Authoritative secret/service-role client used ONLY in server route handlers
 * to deal isolated per-player private states and validate hidden guesses.
 * Supports both modern `sb_secret_...` keys and legacy `service_role` JWTs.
 */
export function createSupabaseAdminClient(): SupabaseClient {
  if (!isServerSupabaseConfigured()) {
    throw new Error(
      "Server Supabase Secret Key missing. Set SUPABASE_SERVICE_ROLE_KEY (your sb_secret_... or service_role key) in .env.local or Vercel Environment Variables."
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
 * Verifies the authenticated Supabase user from SSR cookies OR Authorization Bearer header.
 * Supporting both prevents first-request race conditions immediately after anonymous sign-in.
 */
export async function getVerifiedRequestUser(request: Request): Promise<User | null> {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) {
      const admin = createSupabaseAdminClient();
      const { data, error } = await admin.auth.getUser(token);
      if (!error && data.user) {
        return data.user;
      }
    }
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}
