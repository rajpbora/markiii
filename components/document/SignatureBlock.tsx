"use client";

import { PenLine, CircleCheckBig } from "lucide-react";
import type {
  CollectedSignature,
  RequiredApprover,
} from "@/lib/workflow/stateMachine";
import { cn } from "@/lib/utils";

// The in-document Approve & Sign block (design-guidelines §7.4). Awaiting: teal outline +
// pen, "Sign here". Signed: green outline + check, lists each approver · role · timestamp
// (mono). This is the per-document signature GATE — under all-must-sign, the doc advances
// only once EVERY required approver has signed.

function formatTs(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function SignatureBlock({
  role,
  signatures,
  requiredApprovers,
  onSign,
  signing,
}: {
  role: string;
  signatures: CollectedSignature[];
  requiredApprovers?: RequiredApprover[];
  onSign?: () => void;
  signing?: boolean;
}) {
  const total = requiredApprovers?.length ?? 0;
  const fullySigned = total > 0 && signatures.length >= total;
  // With no roster yet, fall back to "any signature = approved" so the block still reads.
  const signed = total > 0 ? fullySigned : signatures.length > 0;

  // Merge the assigned roster with collected signatures so each required approver shows
  // up by name with a per-person status (pending vs signed timestamp) — not just a count.
  const sigByUser = new Map(signatures.map((s) => [s.userId, s]));
  const roster =
    total > 0
      ? requiredApprovers!.map((a) => ({
          userId: a.userId,
          name: a.name,
          role: a.role,
          signedAt: sigByUser.get(a.userId)?.signedAt ?? null,
        }))
      : signatures.map((s) => ({
          userId: s.userId,
          name: s.name,
          role: s.role,
          signedAt: s.signedAt,
        }));

  return (
    <div
      className={cn(
        "qf-sign mt-8 flex items-center gap-4 rounded-md border-[1.5px] bg-surface p-4",
        signed ? "border-signed-fg" : "border-await-fg",
      )}
    >
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-md",
          signed ? "bg-signed-bg text-signed-fg" : "bg-await-bg text-await-fg",
        )}
        aria-hidden
      >
        {signed ? (
          <CircleCheckBig className="size-[18px]" strokeWidth={1.75} />
        ) : (
          <PenLine className="size-[18px]" strokeWidth={1.75} />
        )}
      </span>

      <div className="min-w-0 flex-1">
        <div className="mono-id text-ink-muted">
          {signed ? "Approved" : "Pending approval"} · {role}
          {total > 0 && (
            <> · {signatures.length} of {total} signed</>
          )}
        </div>
        {roster.length > 0 ? (
          <ul className="mt-0.5 flex flex-col gap-0.5">
            {roster.map((a) => (
              <li key={a.userId} className="flex items-center text-[13.5px] text-ink">
                <span className="font-semibold">{a.name}</span>
                <span className="text-ink-secondary"> — {a.role}</span>
                {a.signedAt ? (
                  <span className="mono-id ml-2 text-ink-muted">
                    {formatTs(a.signedAt)}
                  </span>
                ) : (
                  <span className="mono-id ml-2 rounded-sm bg-await-bg px-1.5 py-0.5 text-[10.5px] text-await-fg">
                    Pending
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-0.5 text-[13.5px] text-ink-secondary">
            Awaiting signature to advance the workflow
          </div>
        )}
      </div>

      {!signed && (
        <button
          type="button"
          onClick={onSign}
          disabled={signing}
          className="inline-flex h-[38px] shrink-0 items-center gap-2 rounded-sm bg-primary px-4 text-[14px] font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30 disabled:opacity-40"
        >
          <PenLine className="size-4" strokeWidth={2} aria-hidden />
          Approve &amp; Sign
        </button>
      )}
    </div>
  );
}
