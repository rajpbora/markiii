import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/currentUser";

export const runtime = "nodejs";

/** GET → authenticated user profile for client shells (v2 user menu, profile). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  return NextResponse.json({
    ok: true,
    user: {
      id: user.userId,
      full_name: user.fullName,
      email: user.email,
      role: user.role,
    },
  });
}
