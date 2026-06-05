import { redirect } from "next/navigation";
import { V2TeamMemberPage } from "@/components/v2/team/V2TeamMemberPage";
import { loadCurrentUser, loadTeamMembers } from "@/lib/v2/adapters/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Team member — QualForge v2",
};

export default async function V2TeamMemberRoute({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const user = await loadCurrentUser();
  if (!user) redirect("/v2/login");

  const { userId } = await params;
  const team = await loadTeamMembers();
  const member = team.find((m) => m.id === userId) ?? null;
  return <V2TeamMemberPage user={member} />;
}
