"use client";

import { useState } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// The SME gate's commit action (golden rule #2). Locking makes the spec the
// single source of truth and is the precondition for ALL downstream generation.
// Sticky so it's always reachable while the SME scrolls the spec.

export function LockSpecBar({
  locked,
  lockedBy,
  busy,
  unknownCount,
  onLock,
}: {
  locked: boolean;
  lockedBy: string | null;
  busy: boolean;
  unknownCount: number;
  onLock: (signer: { name: string; role: string }) => void;
}) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("Validation Engineer");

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
          <span className="ui-micro text-ink-muted">Signer name</span>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. A. Rivera"
            className="w-[200px]"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="ui-micro text-ink-muted">Role</span>
          <Input
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-[200px]"
          />
        </label>
        <Button
          onClick={() => onLock({ name: name.trim(), role: role.trim() })}
          disabled={busy || !name.trim()}
        >
          <Lock aria-hidden />
          {busy ? "Locking…" : "Lock specs"}
        </Button>
      </div>
    </div>
  );
}
