import type { ReactNode } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function V2TopBar({
  equipmentContext,
  right,
  className,
}: {
  equipmentContext?: ReactNode;
  right?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex h-[var(--topbar-h)] shrink-0 items-center gap-4 border-b border-hairline bg-surface px-6",
        className,
      )}
    >
      <Link
        href="/v2/dashboard"
        className="flex items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        <span
          aria-hidden
          className="grid size-[22px] place-items-center rounded-sm bg-primary text-white"
        >
          <ShieldCheck className="size-3.5" strokeWidth={2} />
        </span>
        <span className="text-[15px] font-bold tracking-tight text-ink">QualForge</span>
        <span className="mono-id rounded-sm bg-primary-tint px-1.5 py-0.5 text-[10px] font-semibold text-primary">
          v2
        </span>
      </Link>
      {equipmentContext && (
        <span className="border-l border-hairline pl-4 text-[13px] text-ink-secondary">
          {equipmentContext}
        </span>
      )}
      {right && <div className="ml-auto flex items-center gap-3">{right}</div>}
    </header>
  );
}
