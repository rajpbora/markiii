"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { getBrowserSupabase } from "@/lib/db/supabaseBrowser";
import { fetchCurrentUser } from "@/lib/v2/adapters/api";
import { initialsFromName } from "@/lib/v2/adapters/mappers";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { V2Avatar } from "./V2Avatar";
import { Button } from "@/components/ui/button";

export function V2UserMenu() {
  const router = useRouter();
  const [name, setName] = useState("…");
  const [role, setRole] = useState("");
  const [initials, setInitials] = useState("?");

  useEffect(() => {
    let cancelled = false;
    void fetchCurrentUser().then((user) => {
      if (cancelled || !user) return;
      setName(user.full_name);
      setRole(user.role);
      setInitials(initialsFromName(user.full_name));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function signOut() {
    await getBrowserSupabase().auth.signOut();
    router.replace("/v2/login");
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2.5">
      <Link
        href="/v2/profile"
        className="flex items-center gap-2 rounded-sm px-1.5 py-1 transition-colors hover:bg-bg-app focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        <V2Avatar initials={initials} />
        <span className="flex flex-col leading-tight">
          <span className="text-[13px] font-semibold text-ink">{name}</span>
          <span className="text-[11px] text-ink-muted">{role}</span>
        </span>
      </Link>
      <ThemeToggle />
      <Button type="button" variant="ghost" size="sm" onClick={() => void signOut()}>
        <LogOut strokeWidth={1.75} aria-hidden />
        Sign out
      </Button>
    </div>
  );
}
