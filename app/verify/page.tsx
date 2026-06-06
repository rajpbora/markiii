import { redirect } from "next/navigation";
import { SpecGate } from "@/components/spec/SpecGate";
import { V2WizardShell } from "@/components/v2/wizard/V2WizardShell";
import { loadVerifyPageData } from "@/lib/v2/adapters/server";
import { V2_WIZARD_PATHS } from "@/lib/v2/wizard-paths";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Verify spec — QualForge v2",
};

export default async function V2VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ run?: string }>;
}) {
  const { run: runId } = await searchParams;
  if (!runId) redirect(V2_WIZARD_PATHS.intake);

  const data = await loadVerifyPageData(runId);
  if (!data) redirect(V2_WIZARD_PATHS.intake);

  return (
    <V2WizardShell
      currentStep={2}
      equipmentContext={
        <>
          Qualifying{" "}
          <span className="font-semibold text-ink">
            {data.equipmentLabel ?? "equipment"}
          </span>
        </>
      }
    >
      <h1 className="ui-title text-ink">Confirm the extracted specification</h1>
      <p className="ui-body mt-1.5 text-ink-secondary">
        Nothing is drafted until you lock. Review citations, edit values, and mark gaps.
      </p>
      <div className="mt-6">
        <SpecGate
          runId={data.runId}
          initial={data.initial}
          gapsHref={V2_WIZARD_PATHS.gaps}
        />
      </div>
    </V2WizardShell>
  );
}
