"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { V2OrgUser } from "@/lib/v2/types";
import { V2AppShell } from "@/components/v2/shell/V2AppShell";
import { V2TeamMemberProfile } from "./V2TeamMemberProfile";

export function V2TeamMemberPage({ user }: { user: V2OrgUser | null }) {
  if (!user) {
    return (
      <V2AppShell>
        <div className="flex-1 px-10 py-9">
          <p className="ui-body text-ink-secondary">Team member not found.</p>
          <Link href="/v2/team" className="mt-3 inline-flex text-[14px] font-semibold text-primary">
            ← Team roster
          </Link>
        </div>
      </V2AppShell>
    );
  }

  return (
    <V2AppShell>
      <div className="flex-1 overflow-auto px-10 py-[30px]">
        <Link
          href="/v2/team"
          className="mb-6 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <ArrowLeft className="size-4" strokeWidth={1.8} aria-hidden />
          Team roster
        </Link>
        <div className="mx-auto max-w-[520px] rounded-md border border-hairline bg-surface p-6 shadow-[var(--shadow-card)]">
          <V2TeamMemberProfile user={user} />
        </div>
      </div>
    </V2AppShell>
  );
}
