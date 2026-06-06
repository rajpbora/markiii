import Link from "next/link";
import { V2AppShell } from "@/components/v2/shell/V2AppShell";
import { V2Avatar } from "@/components/v2/shell/V2Avatar";
import { V2ProgressSegments } from "@/components/v2/shell/V2ProgressSegments";
import { Button } from "@/components/ui/button";
import { V2_ROUTES } from "@/lib/v2/routes";
import { MOCK_CURRENT_USER, MOCK_ORG_LABEL } from "@/lib/v2/mock-current-user";

export const metadata = {
  title: "QualForge v2 — Screen gallery",
};

export default function V2GalleryPage() {
  const sections = Array.from(new Set(V2_ROUTES.map((r) => r.section)));

  return (
    <V2AppShell showNav={false}>
      <div className="mx-auto w-full max-w-[960px] flex-1 overflow-auto px-10 py-9">
        <div className="mb-8">
          <h1 className="ui-title text-ink">QualForge v2</h1>
          <p className="ui-body mt-2 text-ink-secondary">
            Handoff UI — wired to production{" "}
            <span className="mono-id">/api/*</span> routes and{" "}
            <span className="mono-id">lib/db/queries</span> on the server.
          </p>
          <p className="mono-id mt-2 text-ink-muted">{MOCK_ORG_LABEL}</p>
        </div>

        <section className="mb-10 rounded-md border border-hairline bg-surface p-5 shadow-[var(--shadow-card)]">
          <h2 className="ui-h2 text-ink">Kit smoke</h2>
          <p className="ui-body mt-1 text-ink-secondary">
            Reuses production tokens, type scale, and shadcn Button.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <V2Avatar initials="RB" />
            <V2ProgressSegments signed={2} />
            <span className="mono-id text-ink-muted">
              {MOCK_CURRENT_USER.full_name} · {MOCK_CURRENT_USER.role}
            </span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
          </div>
        </section>

        {sections.map((section) => (
          <section key={section} className="mb-8">
            <h2 className="ui-micro mb-3 text-ink-muted">{section}</h2>
            <ul className="grid gap-2">
              {V2_ROUTES.filter((r) => r.section === section).map((route) => (
                <li key={route.href}>
                  <Link
                    href={route.href}
                    className="flex items-center justify-between rounded-md border border-hairline bg-surface px-4 py-3 text-[14px] font-medium text-ink transition-colors hover:border-line-strong hover:bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  >
                    <span>{route.label}</span>
                    <span className="flex items-center gap-3">
                      {route.note && (
                        <span className="mono-id rounded-sm bg-prog-bg px-2 py-0.5 text-[10.5px] text-prog-fg">
                          {route.note}
                        </span>
                      )}
                      <span className="mono-id text-ink-muted">{route.href}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </V2AppShell>
  );
}
