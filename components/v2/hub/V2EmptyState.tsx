import Link from "next/link";
import { Box, Plus, Upload } from "lucide-react";
import { V2TopBar } from "@/components/v2/shell/V2TopBar";
import { V2UserMenu } from "@/components/v2/shell/V2UserMenu";
import { Button } from "@/components/ui/button";

export function V2EmptyState() {
  return (
    <div className="flex min-h-screen flex-col bg-bg-app">
      <V2TopBar right={<V2UserMenu />} />
      <main
        id="main"
        className="flex flex-1 items-center justify-center px-6 py-10"
      >
        <div className="flex max-w-[480px] flex-col items-center text-center">
          <span className="grid size-14 place-items-center rounded-[14px] border border-hairline bg-surface text-primary shadow-[var(--shadow-card)]">
            <Box className="size-[26px]" strokeWidth={1.5} aria-hidden />
          </span>
          <h1 className="ui-title mt-5 text-ink">Tell us what equipment you received</h1>
          <p className="ui-body mt-2.5 text-ink-secondary">
            QualForge will find the manufacturer brochure, extract the specification for you to
            confirm, and draft the full qualification binder — URS, IQ, OQ, PQ, RTM and VSR — in
            dependency order.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <Button variant="primary" asChild>
              <Link href="/v2/intake">
                <Plus className="size-4" strokeWidth={2} aria-hidden />
                New equipment
              </Link>
            </Button>
            <Button variant="secondary" asChild>
              <Link href="/v2/intake">
                <Upload className="size-4" strokeWidth={1.75} aria-hidden />
                Upload a brochure
              </Link>
            </Button>
          </div>
          <span className="mono-id mt-5 text-ink-muted">No active projects yet</span>
        </div>
      </main>
    </div>
  );
}
