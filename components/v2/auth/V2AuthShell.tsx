import type { ReactNode } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";

export function V2AuthShell({
  children,
  footer,
}: {
  children: ReactNode;
  footer: string;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center overflow-auto bg-bg-app px-4 py-10">
      <div className="flex w-full max-w-[420px] flex-col items-center">
        <Link
          href="/screens"
          className="mb-[22px] flex items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <BrandLogo className="h-12" />
        </Link>

        <div
          id="main"
          className="w-full rounded-md border border-hairline bg-surface px-[30px] pb-[26px] pt-[30px] shadow-[var(--shadow-card)]"
        >
          {children}
        </div>

        <p className="mono-id mt-[18px] max-w-[420px] text-center text-[11.5px] leading-snug text-ink-muted">
          {footer}
        </p>
      </div>
    </div>
  );
}
