import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase clients, constructed lazily so the app boots + typechecks even before
 * keys are set (M1 never queries the DB — the deterministic rulebook lives on
 * disk at data/rulebook.json). Persistence comes online from M2 on.
 *
 * Uses Supabase's new publishable/secret key format:
 *   NEXT_PUBLIC_SUPABASE_URL              project URL
 *   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY  sb_publishable_…  (browser-safe)
 *   SUPABASE_SECRET_KEY                    sb_secret_…       (server only — never exposed)
 */

let _server: SupabaseClient | null = null;
let _browser: SupabaseClient | null = null;

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing env ${name}. Copy .env.local.example → .env.local and fill in the Supabase keys.`,
    );
  }
  return value;
}

/** Server-side client (secret key). Never import this into a Client Component. */
export function getServerClient(): SupabaseClient {
  if (_server) return _server;
  const url = required(
    "NEXT_PUBLIC_SUPABASE_URL",
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  );
  const key = required("SUPABASE_SECRET_KEY", process.env.SUPABASE_SECRET_KEY);
  _server = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return _server;
}

/** Browser/anon client (publishable key). Safe to use from the client. */
export function getBrowserClient(): SupabaseClient {
  if (_browser) return _browser;
  const url = required(
    "NEXT_PUBLIC_SUPABASE_URL",
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  );
  const key = required(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  _browser = createClient(url, key);
  return _browser;
}

/** True when the server env vars are present (used by the /api/health check). */
export function hasServerEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY,
  );
}
