import { redirect } from "next/navigation";
import { V2Downloads } from "@/components/v2/hub/V2Downloads";
import { loadCompletedBinders, loadCurrentUser } from "@/lib/v2/adapters/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Downloads — QualForge v2",
};

export default async function V2DownloadsPage() {
  const user = await loadCurrentUser();
  if (!user) redirect("/v2/login");

  const binders = await loadCompletedBinders();
  return <V2Downloads binders={binders} />;
}
