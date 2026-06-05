import { redirect } from "next/navigation";
import { V2Workflows } from "@/components/v2/hub/V2Workflows";
import { loadCurrentUser, loadWorkflowRows } from "@/lib/v2/adapters/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Workflows — QualForge v2",
};

export default async function V2WorkflowsPage() {
  const user = await loadCurrentUser();
  if (!user) redirect("/v2/login");

  const rows = await loadWorkflowRows(user.userId);
  return <V2Workflows rows={rows} />;
}
