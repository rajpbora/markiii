"use client";

import { useEffect, useState } from "react";
import { Users, Check } from "lucide-react";
import { fetchOrgUsers } from "@/lib/v2/adapters/api";
import type { V2OrgUser } from "@/lib/v2/types";
import { V2TeamMemberPeek } from "./V2TeamMemberPeek";
import { cn } from "@/lib/utils";

/** Approver assignment with team peek — uses GET /api/users. */
export function V2ApproverAssignPanel({
  selectedIds,
  onChange,
}: {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}) {
  const [team, setTeam] = useState<V2OrgUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [peekUser, setPeekUser] = useState<V2OrgUser | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchOrgUsers()
      .then((users) => {
        if (!cancelled) setTeam(users);
      })
      .catch((e) => {
        if (!cancelled) setError((e as Error).message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function toggle(id: string) {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(Array.from(next));
  }

  return (
    <>
      <div className="rounded-md border border-hairline bg-surface p-4">
        <div className="flex items-center gap-2.5">
          <span
            className="grid size-9 shrink-0 place-items-center rounded-md bg-await-bg text-await-fg"
            aria-hidden
          >
            <Users className="size-[18px]" strokeWidth={1.75} />
          </span>
          <div>
            <div className="mono-id text-ink-muted">Assign approvers</div>
            <div className="text-[13.5px] text-ink-secondary">
              Choose who must sign before this document advances.
            </div>
          </div>
        </div>

        {loading && <p className="mono-id mt-4 text-ink-muted">Loading team…</p>}
        {error && <p className="mt-4 text-[13px] text-return-fg">{error}</p>}

        <ul className="mt-4 flex flex-col gap-1.5">
          {team.map((u) => {
            const checked = selectedIds.includes(u.id);
            return (
              <li key={u.id} className="flex items-center gap-2">
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-sm border border-hairline bg-paper px-3 py-2 text-[13.5px] transition-colors hover:bg-bg-app">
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
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={checked}
                    onChange={() => toggle(u.id)}
                  />
                  <span className="min-w-0 flex-1 font-semibold text-ink">{u.full_name}</span>
                  <span className="text-ink-secondary">— {u.role}</span>
                </label>
                <button
                  type="button"
                  onClick={() => setPeekUser(u)}
                  className="shrink-0 text-[12px] font-semibold text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  View profile →
                </button>
              </li>
            );
          })}
        </ul>

        {selectedIds.length > 0 && (
          <p className="mono-id mt-3 text-ink-muted">
            {selectedIds.length} approver{selectedIds.length === 1 ? "" : "s"} selected
          </p>
        )}
      </div>

      <V2TeamMemberPeek
        user={peekUser}
        open={!!peekUser}
        onClose={() => setPeekUser(null)}
        approverMode
        isSelected={peekUser ? selectedIds.includes(peekUser.id) : false}
        onSelectApprover={() => {
          if (!peekUser) return;
          toggle(peekUser.id);
        }}
      />
    </>
  );
}
