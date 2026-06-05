import { redirect } from "next/navigation";
import { GapForm } from "@/components/gaps/GapForm";
import { V2WizardShell } from "@/components/v2/wizard/V2WizardShell";
import { loadGapsPageData } from "@/lib/v2/adapters/server";
import { V2_WIZARD_PATHS } from "@/lib/v2/wizard-paths";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Gap elicitation — QualForge v2",
};

export default async function V2GapsPage({
  searchParams,
}: {
  searchParams: Promise<{ run?: string }>;
}) {
  const { run: runId } = await searchParams;
  if (!runId) redirect(V2_WIZARD_PATHS.intake);

  const data = await loadGapsPageData(runId);
  if (!data) redirect(V2_WIZARD_PATHS.verify(runId));

  return (
    <V2WizardShell
      currentStep={3}
      equipmentContext={
        <>
          Qualifying{" "}
          <span className="font-semibold text-ink">
            {data.equipmentLabel ?? "equipment"}
          </span>
        </>
      }
    >
      <h1 className="ui-title text-ink">A few details the brochure couldn&apos;t supply</h1>
      <GapForm
        runId={data.runId}
        initial={data.initial}
        workspaceHref={V2_WIZARD_PATHS.workspace}
      />
    </V2WizardShell>
  );
}
