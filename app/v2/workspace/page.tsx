import { redirect } from "next/navigation";
import { V2WorkspaceClient } from "@/components/v2/workspace/V2WorkspaceClient";
import { loadWorkspaceProps } from "@/lib/v2/adapters/server";
import { V2_WIZARD_PATHS } from "@/lib/v2/wizard-paths";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Workspace — QualForge v2",
};

export default async function V2WorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ run?: string }>;
}) {
  const { run: runId } = await searchParams;
  if (!runId) redirect(V2_WIZARD_PATHS.dashboard);

  const props = await loadWorkspaceProps(runId);
  if (!props) redirect(V2_WIZARD_PATHS.verify(runId));

  return <V2WorkspaceClient {...props} />;
}
