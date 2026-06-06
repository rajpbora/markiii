import { cn } from "@/lib/utils";

// The QualForge brand lockup (DNA-helix mark + wordmark + cGMP tagline). Served from
// /public/qualforce.jpeg. Used in every app header and the auth screen so the brand
// reads consistently. Height-driven; width auto-scales to preserve aspect ratio.
export function BrandLogo({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/qualforce.jpeg"
      alt="QualForge — cGMP Qualification Documents"
      className={cn("w-auto select-none", className ?? "h-9")}
    />
  );
}
