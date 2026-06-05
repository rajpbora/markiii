import {
  Lock,
  CircleDot,
  LoaderCircle,
  PenLine,
  CircleCheckBig,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { V2EquipmentProject } from "@/lib/v2/types";

type V2CardStatus = V2EquipmentProject["status"];

const BADGE: Record<
  V2CardStatus,
  { Icon: LucideIcon; cls: string }
> = {
  locked: { Icon: Lock, cls: "text-locked-fg bg-locked-bg" },
  active: { Icon: CircleDot, cls: "text-active-fg bg-active-bg" },
  inprogress: { Icon: LoaderCircle, cls: "text-prog-fg bg-prog-bg" },
  awaiting: { Icon: PenLine, cls: "text-await-fg bg-await-bg" },
  signed: { Icon: CircleCheckBig, cls: "text-signed-fg bg-signed-bg" },
};

export function V2StatusBadge({
  status,
  label,
  className,
}: {
  status: V2CardStatus;
  label: string;
  className?: string;
}) {
  const { Icon, cls } = BADGE[status];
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
