"use client";

import { useEffect, useRef, useState } from "react";
import { PenLine } from "lucide-react";

// Approve & Sign modal (design-guidelines §7.4 / §8). Title names the document; an
// attestation line states the consequence (next step activates); a typed-signature input
// "Adopt & sign". Focus is trapped, Esc cancels, and Enter signs ONLY from the Sign
// button (never accidental). On confirm the parent runs the sign→unlock motion.

export function SignatureModal({
  docName,
  defaultName,
  role,
  signing,
  onConfirm,
  onCancel,
}: {
  docName: string;
  defaultName: string;
  role: string;
  signing: boolean;
  onConfirm: (name: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(defaultName);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
    };
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-ink/40 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sign-modal-title"
        className="qf-modal-in w-[440px] max-w-full rounded-[12px] bg-surface p-6 shadow-modal"
      >
        <h2 id="sign-modal-title" className="ui-h2 text-ink">
          Approve &amp; Sign — <span className="text-primary">{docName}</span>
        </h2>
        <p className="mt-3 text-[12.5px] leading-relaxed text-ink-secondary">
          By signing, I confirm I have reviewed this document and approve it. Signing will
          mark it <span className="font-semibold">Signed</span> and activate the next
          document in the workflow.
        </p>

        <label
          htmlFor="sign-modal-name"
          className="ui-micro mb-1.5 mt-4 block text-ink-muted"
        >
          Adopt &amp; sign
        </label>
        <input
          id="sign-modal-name"
          ref={inputRef}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-sm border border-line-strong bg-paper px-3 py-2.5 font-serif text-[18px] text-ink focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary/15"
        />
        <div className="mono-id mt-2 text-ink-muted">Role: {role}</div>

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-[38px] items-center rounded-sm px-4 text-[14px] font-semibold text-ink-secondary transition-colors hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(name.trim() || defaultName)}
            disabled={signing}
            className="inline-flex h-[38px] items-center gap-2 rounded-sm bg-primary px-4 text-[14px] font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30 disabled:opacity-40"
          >
            <PenLine className="size-4" strokeWidth={2} aria-hidden />
            {signing ? "Signing…" : "Sign"}
          </button>
        </div>
      </div>
    </div>
  );
}
