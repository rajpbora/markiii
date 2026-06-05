"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import type { V2OrgUser } from "@/lib/v2/types";
import { V2TeamMemberProfile } from "./V2TeamMemberProfile";
import { Button } from "@/components/ui/button";

export function V2TeamMemberPeek({
  user,
  open,
  onClose,
  approverMode = false,
  isSelected = false,
  onSelectApprover,
}: {
  user: V2OrgUser | null;
  open: boolean;
  onClose: () => void;
  approverMode?: boolean;
  isSelected?: boolean;
  onSelectApprover?: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !user) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        className="absolute inset-0 bg-ink/25"
        aria-label="Close profile"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="v2-team-peek-title"
        className="relative flex h-full w-full max-w-[400px] flex-col border-l border-hairline bg-surface shadow-[var(--shadow-modal)] qf-modal-in"
      >
        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
          <h2 id="v2-team-peek-title" className="ui-h3 text-ink">
            Team member
          </h2>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/v2/team/${user.id}`}>Full page</Link>
            </Button>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="grid size-9 place-items-center rounded-sm text-ink-muted transition-colors hover:bg-bg-app hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              aria-label="Close"
            >
              <X className="size-[18px]" strokeWidth={1.75} />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto px-5 py-5">
          <V2TeamMemberProfile
            user={user}
            approverMode={approverMode}
            isSelected={isSelected}
            onSelectApprover={onSelectApprover}
          />
        </div>
      </div>
    </div>
  );
}
