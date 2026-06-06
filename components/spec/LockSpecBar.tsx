"use client";

import { useEffect, useState } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

interface OrgUser {
  id: string;
  full_name: string;
  role: string;
}

// The SME gate's commit action (golden rule #2). Locking makes the spec the
// single source of truth and is the precondition for ALL downstream generation.
// Sticky so it's always reachable while the SME scrolls the spec.

export function LockSpecBar({
  locked,
  lockedBy,
  busy,
  unknownCount,
  savingDraft,
  savedNote,
  onSaveDraft,
  onLock,
}: {
  locked: boolean;
  lockedBy: string | null;
  busy: boolean;
  unknownCount: number;
  savingDraft?: boolean;
  savedNote?: string | null;
  onSaveDraft?: () => void;
  onLock: (signer: { name: string; role: string }) => void;
}) {
  // Reuse the org roster (same source as the reviewer picker) so the signer is
  // chosen from existing members rather than free-typed.
  const [users, setUsers] = useState<OrgUser[]>([]);
  const [signerId, setSignerId] = useState("");

  useEffect(() => {
    if (locked) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/users");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to load members");
        if (cancelled) return;
        const roster = (data.users ?? []) as OrgUser[];
        setUsers(roster);
        if (roster.length) setSignerId((prev) => prev || roster[0].id);
      } catch {
        // Non-fatal: the lock bar still renders; the picker is just empty.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [locked]);

  const signer = users.find((u) => u.id === signerId) ?? null;

  if (locked) {
    return (
      <div className="sticky bottom-0 mt-8 flex items-center gap-3 rounded-md border border-signed-fg/30 bg-signed-bg px-5 py-4">
        <ShieldCheck className="size-[20px] text-signed-fg" strokeWidth={1.75} aria-hidden />
        <div>
          <div className="ui-h3 text-ink">Specs locked</div>
          <div className="ui-label text-ink-secondary">
            {lockedBy ? `Locked by ${lockedBy}. ` : ""}This verified spec is now the single
            source of truth for every generated document.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="sticky bottom-0 mt-8 rounded-md border border-line-strong bg-surface p-5 shadow-card">
      <div className="flex items-start gap-2">
        <Lock className="mt-0.5 size-[18px] text-ink-secondary" strokeWidth={1.75} aria-hidden />
        <p className="ui-body text-ink-secondary">
          Locked specs are the single source of truth for every document. Nothing is
          drafted until you lock.
          {unknownCount > 0 && (
            <span className="text-ink-muted">
              {" "}
              {unknownCount} field{unknownCount === 1 ? "" : "s"} marked for SME review will
              carry a gap marker — that&apos;s allowed.
            </span>
          )}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="ui-micro text-ink-muted">Signer</span>
          <select
            value={signerId}
            onChange={(e) => setSignerId(e.target.value)}
            className="h-9 w-[260px] rounded-sm border border-line-strong bg-surface px-2 text-[13.5px] text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30"
          >
            {users.length === 0 && <option value="">No members available</option>}
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.full_name} — {u.role}
              </option>
            ))}
          </select>
        </label>
        {onSaveDraft && (
          <Button variant="secondary" onClick={onSaveDraft} disabled={busy || savingDraft}>
            {savingDraft ? "Saving…" : "Save draft"}
          </Button>
        )}
        <Button
          onClick={() => signer && onLock({ name: signer.full_name, role: signer.role })}
          disabled={busy || savingDraft || !signer}
        >
          <Lock aria-hidden />
          {busy ? "Locking…" : "Lock specs"}
        </Button>
        {savedNote && <span className="ui-label text-ink-muted">{savedNote}</span>}
      </div>
    </div>
  );
}
