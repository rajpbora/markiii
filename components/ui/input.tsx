import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "flex h-[36px] w-full rounded-sm border border-line-strong bg-surface px-3 text-[14px] text-ink transition-shadow placeholder:text-ink-muted focus-visible:border-primary focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--primary-ring)] disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
