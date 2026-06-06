import { AlertTriangle, FileText, PenLine, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { V2QueueRow } from "@/lib/v2/types";

const BADGE: Record<
  V2QueueRow["statusKind"],
  { Icon: LucideIcon; cls: string }
> = {
  review: { Icon: FileText, cls: "text-active-fg bg-active-bg" },
  comments: { Icon: AlertTriangle, cls: "text-prog-fg bg-prog-bg" },
  sign: { Icon: PenLine, cls: "text-await-fg bg-await-bg" },
};

export function V2QueueStatusBadge({
  kind,
  label,
}: {
  kind: V2QueueRow["statusKind"];
  label: string;
}) {
  const { Icon, cls } = BADGE[kind];
  return (
    <span
      className={cn(
        "mono-id inline-flex items-center gap-1.5 rounded-sm px-2 py-[3px] text-[11.5px]",
        cls,
      )}
    >
      <Icon className="size-3" strokeWidth={1.7} aria-hidden />
      {label}
    </span>
  );
}
