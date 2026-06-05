"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getBrowserSupabase } from "@/lib/db/supabaseBrowser";

interface EquipmentRow {
  id: string;
  label: string;
  equipment_type: string | null;
  status: string;
  run_id?: string;
}
interface AwaitingRow {
  run_id: string;
  doc_id: string;
  equipment_label: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [equipment, setEquipment] = useState<EquipmentRow[]>([]);
  const [awaiting, setAwaiting] = useState<AwaitingRow[]>([]);
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [me, setMe] = useState<string>("");

  const load = useCallback(async () => {
    const [eq, aw] = await Promise.all([
      fetch("/api/equipment").then((r) => r.json()),
      fetch("/api/awaiting-signatures").then((r) => r.json()),
    ]);
    if (eq.ok) setEquipment(eq.equipment);
    if (aw.ok) setAwaiting(aw.awaiting);
  }, []);

  useEffect(() => {
    load();
    getBrowserSupabase().auth.getUser().then(({ data }) => setMe(data.user?.email ?? ""));
  }, [load]);

  async function createEquipment(e: React.FormEvent) {
    e.preventDefault();
    if (!label.trim()) return;
    setBusy(true);
    const res = await fetch("/api/equipment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label }),
    }).then((r) => r.json());
    setBusy(false);
    if (res.ok) {
      setLabel("");
      // Jump into intake for the new equipment.
      router.push(`/?equipmentId=${res.id}&equipmentLabel=${encodeURIComponent(label)}`);
    }
  }

  async function signOut() {
    await getBrowserSupabase().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div style={{ maxWidth: 880, margin: "40px auto", fontFamily: "system-ui", padding: "0 16px" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
        <h1 style={{ fontSize: 24 }}>QualForge</h1>
        <div style={{ fontSize: 13, color: "var(--ink-secondary)" }}>
          {me} · <button onClick={signOut} style={linkBtn}>Sign out</button>
        </div>
      </header>

      <section style={{ marginBottom: 36 }}>
        <h2 style={h2}>Awaiting my signature {awaiting.length > 0 && <span style={badge}>{awaiting.length}</span>}</h2>
        {awaiting.length === 0 ? (
          <p style={muted}>Nothing pending.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 8 }}>
            {awaiting.map((a) => (
              <li key={`${a.run_id}-${a.doc_id}`} style={card}>
                <span><strong>{a.doc_id.toUpperCase()}</strong> — {a.equipment_label}</span>
                <Link href={`/workspace?run=${a.run_id}&doc=${a.doc_id}`} style={primaryLink}>Review &amp; sign</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 style={h2}>Equipment</h2>
        <form onSubmit={createEquipment} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <input
            placeholder="New equipment (e.g. Bosch capsule filler GKF 1400)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            style={{
              flex: 1,
              padding: "9px 12px",
              border: "1px solid var(--line-strong)",
              borderRadius: 6,
              fontSize: 14,
              background: "var(--surface)",
              color: "var(--ink)",
            }}
          />
          <button type="submit" disabled={busy} style={primaryBtn}>{busy ? "…" : "Add + qualify"}</button>
        </form>
        {equipment.length === 0 ? (
          <p style={muted}>No equipment yet. Add one to start a qualification.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 8 }}>
            {equipment.map((eq) => (
              <li key={eq.id} style={card}>
                <span>
                  <strong>{eq.label}</strong>
                  {eq.equipment_type && <span style={muted}> · {eq.equipment_type}</span>}
                </span>
                {eq.run_id ? (
                  <Link href={`/workspace?run=${eq.run_id}`} style={primaryLink}>Open workspace</Link>
                ) : (
                  <Link href={`/?equipmentId=${eq.id}&equipmentLabel=${encodeURIComponent(eq.label)}`} style={primaryLink}>Start qualification</Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

const h2: React.CSSProperties = { fontSize: 16, marginBottom: 12, display: "flex", alignItems: "center", gap: 8, color: "var(--ink)" };
const muted: React.CSSProperties = { color: "var(--ink-muted)", fontSize: 14 };
const card: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  padding: "12px 14px",
  border: "1px solid var(--hairline)",
  borderRadius: 8,
  fontSize: 14,
  background: "var(--surface)",
  color: "var(--ink)",
};
const badge: React.CSSProperties = { background: "var(--return-fg)", color: "#fff", borderRadius: 10, padding: "1px 8px", fontSize: 12 };
const primaryBtn: React.CSSProperties = { padding: "9px 14px", border: "none", borderRadius: 6, background: "var(--primary)", color: "#fff", fontSize: 14, cursor: "pointer" };
const primaryLink: React.CSSProperties = { color: "var(--primary)", textDecoration: "none", fontSize: 14 };
const linkBtn: React.CSSProperties = { background: "none", border: "none", color: "var(--primary)", cursor: "pointer", fontSize: 13 };
