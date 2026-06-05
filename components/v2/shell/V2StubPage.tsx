import Link from "next/link";
import { V2AppShell } from "./V2AppShell";

/** Temporary shell until the real screen is built in the v2 page sequence. */
export function V2StubPage({ title }: { title: string }) {
  return (
    <V2AppShell>
      <div className="flex-1 px-10 py-9">
        <h1 className="ui-title text-ink">{title}</h1>
        <p className="ui-body mt-2 text-ink-secondary">
          This screen is next in the v2 build order.
        </p>
        <Link
          href="/v2/dashboard"
          className="mt-4 inline-flex text-[14px] font-semibold text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          ← Back to equipment
        </Link>
      </div>
    </V2AppShell>
  );
}
