import { redirect } from "next/navigation";
import { V2Dashboard } from "@/components/v2/hub/V2Dashboard";
import {
  loadCurrentUser,
  loadEquipmentProjects,
  loadQueueRows,
} from "@/lib/v2/adapters/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Equipment — QualForge v2",
};

export default async function V2DashboardPage() {
  const user = await loadCurrentUser();
  if (!user) redirect("/v2/login");

  const [projects, queue] = await Promise.all([
    loadEquipmentProjects(user.userId),
    loadQueueRows(user.userId),
  ]);

  return <V2Dashboard projects={projects} awaitingCount={queue.length} />;
}
