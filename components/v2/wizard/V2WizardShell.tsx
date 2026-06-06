import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { V2TopBar } from "@/components/v2/shell/V2TopBar";
import { V2UserMenu } from "@/components/v2/shell/V2UserMenu";
import { V2_WIZARD_PATHS } from "@/lib/v2/wizard-paths";

const STEPS = [
  { n: 1, label: "Equipment intake" },
  { n: 2, label: "Verify spec" },
  { n: 3, label: "Gaps" },
  { n: 4, label: "Workspace" },
] as const;

function stepHref(step: (typeof STEPS)[number]["n"], runId?: string): string {
  if (!runId) {
    switch (step) {
      case 1:
        return V2_WIZARD_PATHS.intake;
      case 2:
        return "/verify";
      case 3:
        return "/gaps";
      case 4:
        return "/workspace";
      default:
        return V2_WIZARD_PATHS.intake;
    }
  }
  switch (step) {
    case 1:
      return V2_WIZARD_PATHS.intake;
    case 2:
      return V2_WIZARD_PATHS.verify(runId);
    case 3:
      return V2_WIZARD_PATHS.gaps(runId);
    case 4:
      return V2_WIZARD_PATHS.workspace(runId);
    default:
      return V2_WIZARD_PATHS.intake;
  }
}

export function V2WizardShell({
  currentStep,
  children,
  equipmentContext,
  runId,
}: {
  currentStep: 1 | 2 | 3 | 4;
  children: ReactNode;
  equipmentContext?: ReactNode;
  /** When set, wizard step links preserve the active run. */
  runId?: string;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-bg-app">
      <V2TopBar
        equipmentContext={
          equipmentContext ?? (
            <>
              Qualifying{" "}
              <span className="font-semibold text-ink">Sejong GRC-15S Rotary Tablet Press</span>
            </>
          )
        }
        right={<V2UserMenu />}
      />
      <div className="border-b border-hairline bg-surface px-6 py-4">
        <nav aria-label="Wizard progress" className="mx-auto flex max-w-[780px] items-center gap-2">
          {STEPS.map((step, i) => {
            const done = step.n < currentStep;
            const active = step.n === currentStep;
            return (
              <div key={step.n} className="flex min-w-0 flex-1 items-center gap-2">
                <Link
                  href={stepHref(step.n, runId)}
                  className={cn(
                    "flex min-w-0 flex-1 items-center gap-2 rounded-sm px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                    active && "text-primary",
                    !active && !done && "text-ink-muted",
                    done && "text-ink-secondary",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                      active && "bg-primary text-white",
                      done && "bg-signed-bg text-signed-fg",
                      !active && !done && "border border-hairline bg-surface text-ink-muted",
                    )}
                  >
                    {step.n}
                  </span>
                  <span className="truncate text-[12.5px] font-semibold">{step.label}</span>
                </Link>
                {i < STEPS.length - 1 && (
                  <span className="h-px w-3 shrink-0 bg-hairline" aria-hidden />
                )}
              </div>
            );
          })}
        </nav>
      </div>
      <main id="main" className="flex flex-1 flex-col">
        <div className="mx-auto w-full max-w-[780px] flex-1 px-6 py-8">{children}</div>
      </main>
    </div>
  );
}
