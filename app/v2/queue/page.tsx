import { redirect } from "next/navigation";
import { V2ReviewQueue } from "@/components/v2/cqv/V2ReviewQueue";
import { loadCurrentUser, loadQueueRows } from "@/lib/v2/adapters/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Review queue — QualForge v2",
};

export default async function V2QueuePage() {
  const user = await loadCurrentUser();
  if (!user) redirect("/v2/login");

  const rows = await loadQueueRows(user.userId);
  return <V2ReviewQueue rows={rows} />;
}
