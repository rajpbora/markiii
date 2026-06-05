import { redirect } from "next/navigation";
import { V2TeamRoster } from "@/components/v2/team/V2TeamRoster";
import { loadCurrentUser, loadTeamMembers } from "@/lib/v2/adapters/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Team roster — QualForge v2",
};

export default async function V2TeamPage() {
  const user = await loadCurrentUser();
  if (!user) redirect("/v2/login");

  const team = await loadTeamMembers();
  return <V2TeamRoster team={team} />;
}
