import type { VsrDocument } from "@/lib/schemas/vsr";
import { Citation, isGapMarker } from "./Citation";

// Read-only render of the terminal Validation Summary Report. The narrative sections are
// LLM-drafted but grounded on the derived facts (RTM coverage, counts, gap markers); the
// release recommendation and approval block close the binder. Signing is M6.

export function VsrView({ doc }: { doc: VsrDocument }) {
  return (
    <article className="flex flex-col gap-6">
      <Section title="1. Scope" body={doc.scope} />
      <Section title="2. Summary of qualification activities" body={doc.activity_summary} />
      <Section title="3. Deviations & resolutions" body={doc.deviations} />
      <Section title="4. RTM coverage statement" body={doc.rtm_coverage_statement} highlight />

      <section>
        <h3 className="ui-h3 text-ink">5. Outstanding items</h3>
        {doc.outstanding_items.length === 0 ? (
          <p className="ui-body mt-1 text-ink-secondary">None.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-1.5">
            {doc.outstanding_items.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-return-fg/60" />
                {isGapMarker(item) ? (
                  <Citation source={item} />
                ) : (
                  <span className="ui-body text-ink">{item}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-sm border border-line-strong bg-surface p-3">
        <h3 className="ui-h3 text-ink">6. Release recommendation</h3>
        <p className="ui-body mt-1 text-ink">{doc.release_recommendation}</p>
      </section>

      <section>
        <h3 className="ui-h3 text-ink">Approval</h3>
        <div className="mt-2 rounded-sm border border-await-fg/20 bg-await-bg/40 p-3">
          <div className="ui-micro text-await-fg">Signature (M6)</div>
          <div className="mt-2 flex flex-col gap-2">
            {doc.approval.map((a, i) => (
              <div
                key={i}
                className="flex items-end justify-between border-b border-line-strong pb-1"
              >
                <span className="ui-body text-ink-secondary">{a.role}</span>
                <span className="ui-micro text-ink-muted">name · signature · date</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </article>
  );
}

function Section({
  title,
  body,
  highlight,
}: {
  title: string;
  body: string;
  highlight?: boolean;
}) {
  if (!body) return null;
  return (
    <section>
      <h3 className="ui-h3 text-ink">{title}</h3>
      <p
        className={`ui-body mt-1 ${
          highlight ? "rounded-sm bg-signed-bg/40 p-2 text-ink" : "text-ink-secondary"
        }`}
      >
        {body}
      </p>
    </section>
  );
}
