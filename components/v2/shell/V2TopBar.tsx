import type { ReactNode } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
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
        href="/dashboard"
        className="flex items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        <BrandLogo className="h-8" />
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
