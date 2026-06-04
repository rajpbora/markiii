import {
  Lock,
  CircleDot,
  LoaderCircle,
  PenLine,
  CircleCheckBig,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import type { DocStatus } from "@/lib/workflow/stateMachine";
import { cn } from "@/lib/utils";

// design-guidelines §7.1: small pill, mono-id 12px, icon + label (never color-only).
const BADGE: Record<DocStatus, { label: string; Icon: LucideIcon; cls: string }> = {
  Locked: { label: "Locked", Icon: Lock, cls: "text-locked-fg bg-locked-bg" },
  Active: { label: "Active", Icon: CircleDot, cls: "text-active-fg bg-active-bg" },
  InProgress: {
    label: "In progress",
    Icon: LoaderCircle,
    cls: "text-prog-fg bg-prog-bg",
  },
  AwaitingSignature: {
    label: "Awaiting signature",
    Icon: PenLine,
    cls: "text-await-fg bg-await-bg",
  },
  Signed: {
    label: "Signed",
    Icon: CircleCheckBig,
    cls: "text-signed-fg bg-signed-bg",
  },
  Returned: { label: "Returned", Icon: Undo2, cls: "text-return-fg bg-return-bg" },
};

export function StatusBadge({
  status,
  className,
}: {
  status: DocStatus;
  className?: string;
}) {
  const { label, Icon, cls } = BADGE[status];
  return (
    <span
      className={cn(
        "mono-id inline-flex items-center gap-1.5 rounded-sm px-2 py-[3px]",
        cls,
        className,
      )}
    >
      <Icon className="size-[13px]" strokeWidth={1.75} aria-hidden />
      {label}
    </span>
  );
}
