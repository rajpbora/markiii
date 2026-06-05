"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { V2OrgUser } from "@/lib/v2/types";
import { V2AppShell } from "@/components/v2/shell/V2AppShell";
import { V2Avatar } from "@/components/v2/shell/V2Avatar";
import { V2ApproverAssignPanel } from "./V2ApproverAssignPanel";
import { V2TeamMemberPeek } from "./V2TeamMemberPeek";
import { formatLastActive, initialsFor } from "./format";

export function V2TeamRoster({ team }: { team: V2OrgUser[] }) {
  const [peekUser, setPeekUser] = useState<V2OrgUser | null>(null);
  const [demoApprovers, setDemoApprovers] = useState<string[]>([]);

  return (
    <V2AppShell>
      <div className="flex-1 overflow-auto px-10 py-[30px]">
        <div className="max-w-4xl">
          <h1 className="ui-title text-ink">Team roster</h1>
          <p className="mt-1.5 text-[13.5px] text-ink-secondary">
            Org members who can review, execute protocols, and sign qualification documents.
          </p>
        </div>

        <div className="mt-8 overflow-hidden rounded-md border border-hairline bg-surface shadow-[var(--shadow-card)]">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-hairline bg-bg-app">
                <th className="ui-micro px-4 py-3 text-ink-muted">Member</th>
                <th className="ui-micro px-4 py-3 text-ink-muted">Role</th>
                <th className="ui-micro px-4 py-3 text-ink-muted">Email</th>
                <th className="ui-micro px-4 py-3 text-ink-muted">Last active</th>
                <th className="ui-micro px-4 py-3 text-right text-ink-muted">
                  <span className="sr-only">Profile</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {team.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-hairline last:border-b-0 transition-colors hover:bg-bg-app/60"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <V2Avatar initials={initialsFor(user.full_name)} size={28} />
                      <span className="text-[14px] font-semibold text-ink">{user.full_name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-[13px] text-ink-secondary">{user.role}</td>
                  <td className="mono-id px-4 py-3.5 text-ink-muted">{user.email}</td>
                  <td className="mono-id px-4 py-3.5 text-ink-muted">
                    {formatLastActive(user.last_active_at)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setPeekUser(user)}
                      className="mr-3 inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                      View profile
                    </button>
                    <Link
                      href={`/v2/team/${user.id}`}
                      className="inline-flex items-center gap-1 text-[13px] font-semibold text-ink-secondary hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                      Open
                      <ArrowRight className="size-3.5" strokeWidth={1.9} aria-hidden />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <section className="mt-10 max-w-xl">
          <h2 className="ui-h2 text-ink">Approver selection preview</h2>
          <p className="ui-body mt-1 text-ink-secondary">
            Same panel used in the workspace sign-off rail — click View profile to open the peek
            sheet and select approvers.
          </p>
          <div className="mt-4">
            <V2ApproverAssignPanel selectedIds={demoApprovers} onChange={setDemoApprovers} />
          </div>
        </section>
      </div>

      <V2TeamMemberPeek
        user={peekUser}
        open={!!peekUser}
        onClose={() => setPeekUser(null)}
      />
    </V2AppShell>
  );
}
