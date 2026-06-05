import { NextResponse } from "next/server";
import { getAwaitingMySignature } from "@/lib/db/queries";
import { getCurrentUser } from "@/lib/auth/currentUser";

export const runtime = "nodejs";

// GET → the documents awaiting MY signature (the in-app approval inbox). Replaces
// per-request approval emails (user decision: auth emails + in-app only).
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const awaiting = await getAwaitingMySignature(user.userId);
  return NextResponse.json({ ok: true, awaiting });
}
