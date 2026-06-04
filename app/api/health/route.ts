import { NextResponse } from "next/server";
import { getServerClient, hasServerEnv } from "@/lib/db/supabase";

// Node runtime (Supabase server client needs Node, not edge). Confirms the live
// connection once keys are set and supabase/migrations/0001_init.sql is applied.
export const runtime = "nodejs";

export async function GET() {
  if (!hasServerEnv()) {
    return NextResponse.json(
      { ok: false, reason: "Supabase env not set — fill .env.local." },
      { status: 503 },
    );
  }
  try {
    const supabase = getServerClient();
    const { error } = await supabase.from("runs").select("id").limit(1);
    if (error) {
      return NextResponse.json(
        {
          ok: false,
          reason: error.message,
          hint: "Apply supabase/migrations/0001_init.sql to the project.",
        },
        { status: 502 },
      );
    }
    return NextResponse.json({ ok: true, service: "supabase", table: "runs" });
  } catch (e) {
    return NextResponse.json(
      { ok: false, reason: e instanceof Error ? e.message : String(e) },
      { status: 500 },
    );
  }
}
