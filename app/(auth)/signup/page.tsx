"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getBrowserSupabase } from "@/lib/db/supabaseBrowser";

const ROLES = ["Validation Engineer", "QA", "SME", "Engineering", "Manager"];

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState(ROLES[0]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    const supabase = getBrowserSupabase();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, role } },
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    // If email confirmation is OFF, a session is returned → go straight in.
    if (data.session) {
      router.replace("/dashboard");
      router.refresh();
    } else {
      setInfo("Check your email to confirm your account, then sign in.");
    }
  }

  return (
    <div style={{ maxWidth: 360, margin: "8vh auto", fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 22, marginBottom: 4 }}>Create your account</h1>
      <p style={{ color: "var(--ink-secondary)", marginBottom: 20 }}>QualForge workspace</p>
      <form onSubmit={onSubmit} style={{ display: "grid", gap: 10 }}>
        <input placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} required style={inputStyle} />
        <select value={role} onChange={(e) => setRole(e.target.value)} style={inputStyle}>
          {ROLES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required style={inputStyle} />
        <input type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} style={inputStyle} />
        {error && <p style={{ color: "var(--return-fg)", fontSize: 13 }}>{error}</p>}
        {info && <p style={{ color: "var(--signed-fg)", fontSize: 13 }}>{info}</p>}
        <button type="submit" disabled={busy} style={buttonStyle}>
          {busy ? "Creating…" : "Create account"}
        </button>
      </form>
      <p style={{ marginTop: 16, fontSize: 14 }}>
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  padding: "10px 12px",
  border: "1px solid var(--line-strong)",
  borderRadius: 6,
  fontSize: 14,
  background: "var(--surface)",
  color: "var(--ink)",
};
const buttonStyle: React.CSSProperties = {
  padding: "10px 12px",
  border: "none",
  borderRadius: 6,
  background: "var(--primary)",
  color: "#fff",
  fontSize: 14,
  cursor: "pointer",
};
