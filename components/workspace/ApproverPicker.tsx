"use client";

import { useEffect, useState } from "react";
import { Users, Check } from "lucide-react";
import { cn } from "@/lib/utils";

// Modal approver-assignment gate for the active document. Fetches the org roster,
// lets the SME tick who must sign (parallel, all-must-sign), and POSTs
// /api/assign-approvers. Blocks the workspace until at least one approver is assigned.

interface OrgUser {
  id: string;
  full_name: string;
  role: string;
}

export function ApproverPicker({
  runId,
  docId,
  docName,
  onAssigned,
}: {
  runId: string;
  docId: string;
  docName?: string;
  onAssigned: (state: unknown) => void;
}) {
  const [users, setUsers] = useState<OrgUser[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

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

  const title = docName ?? docId.toUpperCase();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
      aria-hidden={false}
      data-testid="approver-picker-overlay"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="approver-picker-title"
        data-testid="approver-picker-dialog"
        className="qf-modal-in flex max-h-[min(90vh,720px)] w-full max-w-[480px] flex-col rounded-[12px] bg-surface shadow-modal"
      >
        <div className="border-b border-hairline px-6 py-5">
          <div className="flex items-center gap-2.5">
            <span
              className="grid size-9 shrink-0 place-items-center rounded-md bg-await-bg text-await-fg"
              aria-hidden
            >
              <Users className="size-[18px]" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <h2 id="approver-picker-title" className="ui-h2 text-ink">
                Assign reviewers — <span className="text-primary">{title}</span>
              </h2>
              <p className="mt-1 text-[13px] text-ink-secondary">
                Choose who must sign before you can review this document.
              </p>
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {error && (
            <div className="mb-3 rounded-sm border border-return-fg/30 bg-return-bg/50 px-3 py-2 text-[13px] text-return-fg">
              {error}
            </div>
          )}

          {loading ? (
            <p className="mono-id text-ink-muted">Loading members…</p>
          ) : users.length === 0 ? (
            <p className="text-[13.5px] text-ink-secondary">No members available.</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {users.map((u) => {
                const checked = selected.has(u.id);
                return (
                  <li key={u.id}>
                    <button
                      type="button"
                      data-testid={`approver-user-${u.id}`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => toggle(u.id)}
                      aria-pressed={checked}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-2.5 rounded-sm border px-3 py-2.5 text-left text-[13.5px] transition-colors",
                        checked
                          ? "border-primary/40 bg-primary-tint"
                          : "border-hairline bg-paper hover:bg-bg-app",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-[18px] shrink-0 place-items-center rounded-[4px] border transition-colors",
                          checked
                            ? "border-primary bg-primary text-white"
                            : "border-line-strong bg-surface",
                        )}
                        aria-hidden
                      >
                        {checked && <Check className="size-3" strokeWidth={3} />}
                      </span>
                      <span className="font-semibold text-ink">{u.full_name}</span>
                      <span className="text-ink-secondary">— {u.role}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-hairline px-6 py-4">
          <button
            type="button"
            data-testid="approver-assign-btn"
            onClick={assign}
            disabled={assigning || selected.size === 0}
            className="inline-flex h-[38px] w-full items-center justify-center gap-2 rounded-sm bg-primary text-[14px] font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30 disabled:opacity-40"
          >
            {assigning
              ? "Assigning…"
              : `Assign ${selected.size || ""} reviewer${selected.size === 1 ? "" : "s"}`.trim()}
          </button>
        </div>
      </div>
    </div>
  );
}
