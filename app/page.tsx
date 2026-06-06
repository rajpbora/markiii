import { redirect } from "next/navigation";

// The hub is the dashboard. Unauthenticated users are bounced to /login by middleware.
export default function HomePage() {
  redirect("/dashboard");
}
