"use client";

import { useEffect, useState } from "react";
import { Users, Check } from "lucide-react";

// Minimal approver-assignment control for the active document. Fetches the org roster
// once, lets the SME tick which members must sign (parallel, all-must-sign), and POSTs
// /api/assign-approvers. On success the parent updates workflow state from `state` so the
// Approve & Sign gate becomes usable. Shown only while a doc has NO requiredApprovers yet.

interface OrgUser {
  id: string;
  full_name: string;
  role: string;
}

export function ApproverPicker({
  runId,
  docId,
  onAssigned,
}: {
  runId: string;
  docId: string;
  onAssigned: (state: unknown) => void;
}) {
  const [users, setUsers] = useState<OrgUser[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/users");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to load members");
        if (!cancelled) setUsers((data.users ?? []) as OrgUser[]);
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function assign() {
    if (selected.size === 0 || assigning) return;
    setAssigning(true);
    setError(null);
    try {
      const res = await fetch("/api/assign-approvers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runId, docId, approverIds: Array.from(selected) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to assign approvers");
      onAssigned(data.state);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAssigning(false);
    }
  }

  return (
    <div className="qf-fade-in mt-8 rounded-md border-[1.5px] border-await-fg/60 bg-surface p-4">
      <div className="flex items-center gap-2.5">
        <span
          className="grid size-9 shrink-0 place-items-center rounded-md bg-await-bg text-await-fg"
          aria-hidden
        >
          <Users className="size-[18px]" strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <div className="mono-id text-ink-muted">Assign approvers</div>
          <div className="text-[13.5px] text-ink-secondary">
            Choose who must sign before this document advances.
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-3 rounded-sm border border-return-fg/30 bg-return-bg/50 px-3 py-2 text-[13px] text-return-fg">
          {error}
        </div>
      )}

      {loading ? (
        <p className="mono-id mt-4 text-ink-muted">Loading members…</p>
      ) : users.length === 0 ? (
        <p className="mt-4 text-[13.5px] text-ink-secondary">No members available.</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-1.5">
          {users.map((u) => {
            const checked = selected.has(u.id);
            return (
              <li key={u.id}>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-sm border border-hairline bg-paper px-3 py-2 text-[13.5px] transition-colors hover:bg-bg-app">
                  <span
                    className={`grid size-[18px] shrink-0 place-items-center rounded-[4px] border transition-colors ${
                      checked
                        ? "border-primary bg-primary text-white"
                        : "border-line-strong bg-surface"
                    }`}
                    aria-hidden
                  >
                    {checked && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={checked}
                    onChange={() => toggle(u.id)}
                  />
                  <span className="font-semibold text-ink">{u.full_name}</span>
                  <span className="text-ink-secondary">— {u.role}</span>
                </label>
              </li>
            );
          })}
        </ul>
      )}

      <button
        type="button"
        onClick={assign}
        disabled={assigning || selected.size === 0}
        className="mt-4 inline-flex h-[38px] items-center gap-2 rounded-sm bg-primary px-4 text-[14px] font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30 disabled:opacity-40"
      >
        {assigning ? "Assigning…" : `Assign ${selected.size || ""} approver${selected.size === 1 ? "" : "s"}`.trim()}
      </button>
    </div>
  );
}
