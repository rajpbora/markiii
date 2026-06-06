import { redirect } from "next/navigation";
import { V2Profile } from "@/components/v2/hub/V2Profile";
import { loadCurrentUser } from "@/lib/v2/adapters/server";
import { getOrgName } from "@/lib/db/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "My profile — QualForge v2",
};

function formatMemberSince(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

export default async function V2ProfilePage() {
  const user = await loadCurrentUser();
  if (!user) redirect("/login");
  const orgLabel = await getOrgName();

  return (
    <V2Profile
      initial={{
        full_name: user.fullName,
        email: user.email ?? "",
        role: user.role,
        memberSince: formatMemberSince(user.createdAt),
        orgLabel,
      }}
    />
  );
}
