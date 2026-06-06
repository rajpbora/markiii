import Link from "next/link";
import { Box, ChevronRight, Plus } from "lucide-react";
import type { V2EquipmentProject } from "@/lib/v2/types";
import { manufacturerModelLabel } from "@/lib/v2/adapters/mappers";
import { V2Avatar } from "@/components/v2/shell/V2Avatar";
import { V2ProgressSegments } from "@/components/v2/shell/V2ProgressSegments";
import { V2StatusBadge } from "./V2StatusBadge";

function projectHref(project: V2EquipmentProject): string {
  if (project.runId) {
    return `/workspace?run=${encodeURIComponent(project.runId)}`;
  }
  const q = new URLSearchParams({
    equipmentId: project.id,
    equipmentLabel: project.nickname,
  });
  return `/intake?${q.toString()}`;
}

export function V2EquipmentCard({ project }: { project: V2EquipmentProject }) {
  return (
    <Link
      href={projectHref(project)}
      className="flex flex-col gap-3.5 rounded-md border border-hairline bg-surface p-5 shadow-[var(--shadow-card)] transition-colors hover:border-line-strong hover:bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
    >
      <div className="flex items-start justify-between gap-2">
        <span
          aria-hidden
          className="grid size-9 place-items-center rounded-md border border-hairline bg-bg-app text-ink-secondary"
        >
          <Box className="size-[19px]" strokeWidth={1.5} />
        </span>
        <V2StatusBadge status={project.status} label={project.statusLabel} />
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[16px] font-semibold tracking-tight text-ink">
          {project.equipmentType}
        </span>
        <span className="mono-id text-ink-secondary">
          {manufacturerModelLabel(project.manufacturer, project.model)}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <V2ProgressSegments signed={project.signed} total={project.totalSteps} />
        <span className="mono-id text-[11px] text-ink-muted">
          {project.signed} of {project.totalSteps} signed
        </span>
      </div>

      <div className="flex items-center justify-between border-t border-hairline pt-3">
        <div className="flex items-center gap-2">
          <V2Avatar initials={project.ownerInitials} size={24} />
          <span className="text-[12px] text-ink-muted">
            Started {project.started} · Updated {project.updated}
          </span>
        </div>
        <ChevronRight className="size-4 text-ink-muted" strokeWidth={1.8} aria-hidden />
      </div>
    </Link>
  );
}

export function V2AddEquipmentCard() {
  return (
    <Link
      href="/intake"
      className="flex min-h-[188px] flex-col items-center justify-center gap-2.5 rounded-md border border-dashed border-line-strong bg-transparent p-5 text-ink-secondary transition-colors hover:border-primary hover:bg-surface/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
    >
      <span
        aria-hidden
        className="grid size-[38px] place-items-center rounded-full border border-hairline bg-surface text-primary"
      >
        <Plus className="size-5" strokeWidth={2} />
      </span>
      <span className="text-[14px] font-semibold text-ink-secondary">Add new equipment</span>
      <span className="text-[12px] text-ink-muted">Start a qualification run</span>
    </Link>
  );
}
