import { NextResponse } from "next/server";
import { getMyEquipment, createEquipment, appendAudit } from "@/lib/db/queries";
import { getCurrentUser } from "@/lib/auth/currentUser";

export const runtime = "nodejs";

// The multi-equipment dashboard backend. A user owns/sees many equipment ("projects").
//   GET  → list the org's equipment (newest first, each with its latest run id)
//   POST { label, equipmentType? } → create a new equipment

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const equipment = await getMyEquipment(user.userId);
  return NextResponse.json({ ok: true, equipment });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  let label = "";
  let equipmentType: string | undefined;
  try {
    const body = (await req.json()) as { label?: unknown; equipmentType?: unknown };
    label = typeof body.label === "string" ? body.label.trim() : "";
    equipmentType = typeof body.equipmentType === "string" ? body.equipmentType : undefined;
  } catch {
    return NextResponse.json({ error: "Expected JSON body { label }" }, { status: 400 });
  }
  if (!label) return NextResponse.json({ error: "A label is required" }, { status: 400 });

  const { id } = await createEquipment({ createdBy: user.userId, label, equipmentType });
  return NextResponse.json({ ok: true, id });
}
