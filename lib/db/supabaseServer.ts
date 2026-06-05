import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Per-request, RLS-respecting Supabase client for the App Router (server side).
 * Built on @supabase/ssr with the publishable (anon) key + the user's JWT from
 * cookies, so Postgres RLS (migration 0011) enforces single-org tenancy on every
 * read. Use this for USER-FACING reads in route handlers / server components.
 *
 * System writes that must succeed regardless of the caller (audit log, workflow
 * state) still go through lib/db/supabase.ts getServerClient() (secret key, which
 * bypasses RLS) WITH explicit ownership assertions in queries.ts.
 */
export async function getRequestClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing Supabase env. Copy .env.local.example → .env.local and fill in the Supabase keys.",
    );
  }
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // setAll called from a Server Component — safe to ignore; the session
          // is refreshed by middleware.ts on the next request.
        }
      },
    },
  });
}
