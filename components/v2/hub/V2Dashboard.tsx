"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, RefreshCw, Search } from "lucide-react";
import { V2AppShell } from "@/components/v2/shell/V2AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { V2EquipmentProject } from "@/lib/v2/types";
import { V2AddEquipmentCard, V2EquipmentCard } from "./V2EquipmentCard";

const FILTERS = ["All", "In progress", "Complete", "New"] as const;
type Filter = (typeof FILTERS)[number];

function quickLinks(awaitingCount: number) {
  return [
    { href: "/workflows", label: "View all workflows" },
    { href: "/queue", label: "Review queue", badge: awaitingCount || undefined },
    { href: "/downloads", label: "Download completed binders" },
  ] as const;
}

function matchesFilter(project: V2EquipmentProject, filter: Filter): boolean {
  if (filter === "All") return true;
  if (filter === "Complete") return project.status === "signed";
  if (filter === "New") return project.status === "locked";
  return project.status === "awaiting" || project.status === "inprogress" || project.status === "active";
}

export function V2Dashboard({
  projects: initialProjects,
  awaitingCount = 0,
}: {
  projects: V2EquipmentProject[];
  awaitingCount?: number;
}) {
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");

  const projects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialProjects.filter((p) => {
      if (!matchesFilter(p, filter)) return false;
      if (!q) return true;
      return (
        p.equipmentType.toLowerCase().includes(q) ||
        p.nickname.toLowerCase().includes(q) ||
        p.manufacturer.toLowerCase().includes(q) ||
        p.model.toLowerCase().includes(q)
      );
    });
  }, [initialProjects, query, filter]);

  return (
    <V2AppShell>
      <div className="flex-1 overflow-auto px-10 py-[30px]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex max-w-2xl flex-col gap-1.5">
            <h1 className="ui-title text-ink">Equipment</h1>
            <p className="text-[13.5px] text-ink-secondary">
              Your qualification projects. Each runs the URS → IQ → OQ → PQ → RTM → VSR
              binder.
            </p>
          </div>
          <Button variant="primary" asChild>
            <Link href="/intake">
              <Plus strokeWidth={2} aria-hidden />
              New equipment
            </Link>
          </Button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {quickLinks(awaitingCount).map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex items-center gap-2 rounded-sm border border-hairline bg-surface px-3 py-1.5 text-[13px] font-semibold text-ink-secondary transition-colors hover:border-line-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              {link.label}
              {"badge" in link && link.badge != null && (
                <span className="mono-id rounded-sm bg-await-bg px-1.5 py-0.5 text-[10px] text-await-fg">
                  {link.badge}
                </span>
              )}
            </Link>
          ))}
        </div>

        <div className="mb-[18px] mt-[22px] flex flex-wrap items-center gap-2">
          <div className="relative w-full max-w-[280px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.6}
              aria-hidden
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search equipment…"
              className="h-[38px] pl-9"
              aria-label="Search equipment"
            />
          </div>
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-sm px-3 py-1.5 text-[12.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                filter === f
                  ? "bg-primary-tint text-primary"
                  : "border border-hairline bg-surface text-ink-secondary hover:bg-bg-app",
              )}
            >
              {f}
            </button>
          ))}
          <button
            type="button"
            onClick={() => startRefresh(() => router.refresh())}
            disabled={isRefreshing}
            className="ml-auto inline-flex items-center gap-2 rounded-sm border border-hairline bg-surface px-3 py-1.5 text-[12.5px] font-semibold text-ink-secondary transition-colors hover:bg-bg-app focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60"
            aria-label="Refresh equipment feed"
          >
            <RefreshCw
              className={cn("size-4", isRefreshing && "animate-spin")}
              strokeWidth={1.8}
              aria-hidden
            />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <V2EquipmentCard key={p.id} project={p} />
          ))}
          <V2AddEquipmentCard />
        </div>
      </div>
    </V2AppShell>
  );
}
