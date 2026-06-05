import { cn } from "@/lib/utils";

export function V2Avatar({
  initials,
  size = 28,
  className,
}: {
  initials: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full bg-[#E4E8EF] text-[11px] font-semibold text-primary",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {initials.slice(0, 2).toUpperCase()}
    </span>
  );
}
