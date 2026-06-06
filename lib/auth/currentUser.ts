import { getRequestClient } from "../db/supabaseServer";
import { getServerClient } from "../db/supabase";

export interface CurrentUser {
  userId: string;
  email: string | null;
  fullName: string;
  role: string;
  createdAt: string | null;
}

/**
 * The authenticated user for the current request, with their org profile (name +
 * role) joined in. Returns null when unauthenticated — route handlers call
 * requireUser() to 401 instead. The profile is read with the secret client (the
 * JWT already authenticated the user; this just resolves their display fields).
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await getRequestClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  let fullName = (user.user_metadata?.full_name as string) ?? "";
  let role = (user.user_metadata?.role as string) ?? "SME";
  let createdAt: string | null = user.created_at ?? null;
  try {
    const { data: profile } = await getServerClient()
      .from("profiles")
      .select("full_name, role, created_at")
      .eq("id", user.id)
      .maybeSingle();
    if (profile) {
      fullName = profile.full_name || fullName;
      role = profile.role || role;
      createdAt = profile.created_at || createdAt;
    }
  } catch {
    // Profile lookup is best-effort; fall back to auth metadata.
  }

  return { userId: user.id, email: user.email ?? null, fullName, role, createdAt };
}

/** Throws a 401-shaped error when unauthenticated. Use at the top of route handlers. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    const err = new Error("Not authenticated") as Error & { status?: number };
    err.status = 401;
    throw err;
  }
  return user;
}
