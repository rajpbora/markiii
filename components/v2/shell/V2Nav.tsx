"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { V2_HUB_LINKS } from "@/lib/v2/routes";

export function V2Nav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary" className="flex flex-wrap items-center gap-1 border-b border-hairline bg-surface px-6 py-2">
      {V2_HUB_LINKS.map(({ href, label }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "rounded-sm px-3 py-1.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
              active
                ? "bg-primary-tint text-primary"
                : "text-ink-secondary hover:bg-bg-app hover:text-ink",
            )}
          >
            {label}
          </Link>
        );
      })}
      <Link
        href="/v2/profile"
        className={cn(
          "ml-auto rounded-sm px-3 py-1.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
          pathname === "/v2/profile"
            ? "bg-primary-tint text-primary"
            : "text-ink-secondary hover:bg-bg-app hover:text-ink",
        )}
      >
        Profile
      </Link>
      <Link
        href="/v2"
        className="rounded-sm px-3 py-1.5 text-[13px] font-medium text-ink-muted hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        All screens
      </Link>
    </nav>
  );
}
