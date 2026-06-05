import { redirect } from "next/navigation";
import { V2Profile } from "@/components/v2/hub/V2Profile";
import { loadCurrentUser } from "@/lib/v2/adapters/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "My profile — QualForge v2",
};

export default async function V2ProfilePage() {
  const user = await loadCurrentUser();
  if (!user) redirect("/v2/login");

  return (
    <V2Profile
      initial={{
        full_name: user.fullName,
        email: user.email ?? "",
        role: user.role,
      }}
    />
  );
}
