"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Users } from "lucide-react";
import { getBrowserSupabase } from "@/lib/db/supabaseBrowser";
import { MOCK_MEMBER_SINCE, MOCK_ORG_LABEL } from "@/lib/v2/mock-current-user";
import { V2AppShell } from "@/components/v2/shell/V2AppShell";
import { V2Avatar } from "@/components/v2/shell/V2Avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function V2Profile({
  initial,
}: {
  initial: { full_name: string; email: string; role: string };
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initial.full_name);
  const [email, setEmail] = useState(initial.email);
  const [role] = useState(initial.role);
  const [memberSince] = useState(MOCK_MEMBER_SINCE);
  const [saved, setSaved] = useState(false);
  const [loading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void getBrowserSupabase().auth.getUser().then(({ data }) => {
      if (cancelled) return;
      const user = data.user;
      if (user?.email) setEmail(user.email);
      const metaName = user?.user_metadata?.full_name;
      if (typeof metaName === "string" && metaName.trim()) setFullName(metaName);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function onSave(e: React.FormEvent) {
    e.preventDefault();
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  }

  async function signOut() {
    await getBrowserSupabase().auth.signOut();
    router.replace("/v2/login");
    router.refresh();
  }

  const initials = fullName
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <V2AppShell>
      <div className="flex-1 overflow-auto px-10 py-[30px]">
        <div className="mx-auto w-full max-w-[640px]">
          <h1 className="ui-title text-ink">My profile</h1>
          <p className="ui-body mt-1.5 text-ink-secondary">
            Your account in this single-org qualification workspace.
          </p>

          <div className="mt-8 rounded-md border border-hairline bg-surface p-6 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-4 border-b border-hairline pb-5">
              <V2Avatar initials={initials || "QF"} size={48} className="text-[14px]" />
              <div>
                <div className="text-[16px] font-semibold text-ink">{fullName}</div>
                <div className="mono-id text-ink-muted">{role}</div>
              </div>
            </div>

            {loading ? (
              <p className="mono-id mt-5 text-ink-muted">Loading session…</p>
            ) : (
              <form onSubmit={onSave} className="mt-5 flex flex-col gap-4">
                <div>
                  <label htmlFor="v2-profile-name" className="ui-label mb-1.5 block text-ink-secondary">
                    Full name
                  </label>
                  <Input
                    id="v2-profile-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    autoComplete="name"
                    className="h-[38px]"
                  />
                </div>

                <div>
                  <label htmlFor="v2-profile-email" className="ui-label mb-1.5 block text-ink-secondary">
                    Work email
                  </label>
                  <Input
                    id="v2-profile-email"
                    type="email"
                    value={email}
                    readOnly
                    className="h-[38px] bg-bg-app text-ink-secondary"
                    aria-readonly="true"
                  />
                </div>

                <div>
                  <span className="ui-label mb-1.5 block text-ink-secondary">Role</span>
                  <p className="text-[14px] text-ink">{role}</p>
                </div>

                <div>
                  <span className="ui-label mb-1.5 block text-ink-secondary">Organization</span>
                  <p className="text-[14px] text-ink">{MOCK_ORG_LABEL}</p>
                </div>

                <div>
                  <span className="ui-label mb-1.5 block text-ink-secondary">Member since</span>
                  <p className="mono-id text-ink-secondary">{memberSince}</p>
                </div>

                {saved && (
                  <p role="status" className="ui-body text-signed-fg">
                    Profile saved (mock — not persisted yet).
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button type="submit" variant="primary">
                    Save changes
                  </Button>
                  <Button type="button" variant="secondary" asChild>
                    <Link href="/v2/team">
                      <Users strokeWidth={1.75} aria-hidden />
                      Team roster
                    </Link>
                  </Button>
                  <Button type="button" variant="ghost" onClick={signOut}>
                    <LogOut strokeWidth={1.75} aria-hidden />
                    Sign out
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </V2AppShell>
  );
}
