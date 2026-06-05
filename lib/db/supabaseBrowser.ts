"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

// Browser Supabase client for the App Router (cookie-based session so the server
// can read the JWT). Used by the login/signup pages and any client component that
// needs the current session. Reads the publishable (anon) key only.

let _client: SupabaseClient | null = null;

export function getBrowserSupabase(): SupabaseClient {
  if (_client) return _client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
  _client = createBrowserClient(url, key);
  return _client;
}
