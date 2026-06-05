import { NextResponse } from "next/server";
import { getOrgUsers } from "@/lib/db/queries";
import { getCurrentUser } from "@/lib/auth/currentUser";

export const runtime = "nodejs";

// GET → the org's members, for the approver-assignment picker.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const users = await getOrgUsers();
  return NextResponse.json({ ok: true, users });
}
