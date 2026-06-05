import { cn } from "@/lib/utils";

/** Six-segment progress bar — matches handoff + v1 workspace top bar. */
export function V2ProgressSegments({
  signed,
  total = 6,
  className,
}: {
  signed: number;
  total?: number;
  className?: string;
}) {
  return (
    <span className={cn("flex gap-[3px]", className)} aria-hidden>
      {Array.from({ length: total }).map((_, i) => (
        <i
          key={i}
          className={cn(
            "h-[5px] w-[18px] rounded-full",
            i < signed ? "bg-signed-fg" : i === signed && signed < total ? "bg-primary" : "bg-hairline",
          )}
        />
      ))}
    </span>
  );
}
