import type { DocumentContent } from "@/lib/schemas/document";
import type { UrsDocument, UrsCategory } from "@/lib/schemas/urs";
import { URS_CATEGORIES } from "@/lib/schemas/urs";
import type { QualificationProtocol } from "@/lib/schemas/testScript";
import { TestScriptTable } from "./TestScriptTable";
import { RtmView } from "./RtmView";
import { VsrView } from "./VsrView";
import { Citation, isGapMarker } from "./Citation";

// Read-only render of a generated document (M4 preview). The form-view editor with
// live inputs is M6; here we render the structure faithfully — URS as grouped,
// criticality-tagged requirements; IQ/OQ/PQ as the executable test script plus the
// deviation log and approval blocks — so the demo can show the drafted binder.

export function DocumentPreview({ content }: { content: DocumentContent }) {
  if (content.kind === "urs") return <UrsView doc={content} />;
  if (content.kind === "rtm") return <RtmView doc={content} />;
  if (content.kind === "vsr") return <VsrView doc={content} />;
  return <ProtocolView doc={content} />;
}

function CriticalityTag({ value }: { value: "Critical" | "Non-critical" }) {
  const critical = value === "Critical";
  return (
    <span
      className={`rounded-sm px-1.5 py-0.5 text-[11px] font-medium ${
        critical ? "bg-return-bg text-return-fg" : "bg-locked-bg text-locked-fg"
      }`}
    >
      {value}
    </span>
  );
}

function UrsView({ doc }: { doc: UrsDocument }) {
  const used = URS_CATEGORIES.filter((c) => doc.requirements.some((r) => r.category === c));
  return (
    <article className="flex flex-col gap-6">
      {doc.purpose && (
        <section>
          <h3 className="ui-h3 text-ink">Purpose &amp; scope</h3>
          <p className="ui-body mt-1 text-ink-secondary">{doc.purpose}</p>
        </section>
      )}
      {doc.system_description && (
        <section>
          <h3 className="ui-h3 text-ink">System description</h3>
          <p className="ui-body mt-1 text-ink-secondary">{doc.system_description}</p>
        </section>
      )}
      <section>
        <h3 className="ui-h3 text-ink">Requirements</h3>
        <div className="mt-2 flex flex-col gap-5">
          {used.map((cat) => (
            <UrsCategoryGroup
              key={cat}
              category={cat}
              reqs={doc.requirements.filter((r) => r.category === cat)}
            />
          ))}
        </div>
      </section>
    </article>
  );
}

function UrsCategoryGroup({
  category,
  reqs,
}: {
  category: UrsCategory;
  reqs: UrsDocument["requirements"];
}) {
  return (
    <div>
      <div className="ui-micro text-ink-muted">{category}</div>
      <ul className="mt-1 flex flex-col gap-2">
        {reqs.map((r) => (
          <li key={r.id} className="flex gap-3 border-b border-hairline pb-2 last:border-0">
            <span className="mt-0.5 whitespace-nowrap font-mono text-[11px] text-ink-muted">
              {r.id}
            </span>
            <div className="min-w-0 flex-1">
              <p className="ui-body text-ink">{r.text}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <CriticalityTag value={r.criticality} />
                <Citation source={r.source} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProtocolView({ doc }: { doc: QualificationProtocol }) {
  const sid = doc.system_identification;
  return (
    <article className="flex flex-col gap-6">
      {doc.objective && (
        <section>
          <h3 className="ui-h3 text-ink">Objective</h3>
          <p className="ui-body mt-1 text-ink-secondary">{doc.objective}</p>
        </section>
      )}
      <section className="grid grid-cols-2 gap-x-6 gap-y-2">
        <Field label="Prerequisite" value={doc.prerequisites} />
        <Field label="Scope" value={doc.scope} />
        <Field label="Manufacturer" value={sid.manufacturer} locked />
        <Field label="Model" value={sid.model} locked />
        <Field label="Serial no." value={sid.serial} />
        <Field label="Asset tag" value={sid.asset_tag} />
      </section>

      {doc.references.length > 0 && (
        <section>
          <div className="ui-micro text-ink-muted">References</div>
          <ul className="mt-1 list-disc pl-5">
            {doc.references.map((ref, i) => (
              <li key={i} className="ui-body text-ink-secondary">
                {ref}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h3 className="ui-h3 mb-2 text-ink">Test script</h3>
        <TestScriptTable doc={doc} />
      </section>

      <section>
        <h3 className="ui-h3 text-ink">Deviation log</h3>
        <p className="ui-micro mt-1 text-ink-muted">
          {doc.deviation_log.length} blank rows — completed during execution.
        </p>
      </section>

      <section className="grid grid-cols-2 gap-6">
        <ApprovalBlock title="Pre-approval" rows={doc.pre_approval} />
        <ApprovalBlock title="Post-approval" rows={doc.post_approval} />
      </section>
    </article>
  );
}

function Field({ label, value, locked }: { label: string; value: string; locked?: boolean }) {
  return (
    <div>
      <div className="ui-micro text-ink-muted">
        {label}
        {locked && (
          <span className="ml-1" aria-label="locked from spec">
            🔒
          </span>
        )}
      </div>
      <div className="ui-body text-ink">
        {isGapMarker(value) ? <Citation source={value} /> : value || <span className="text-ink-muted">—</span>}
      </div>
    </div>
  );
}

function ApprovalBlock({ title, rows }: { title: string; rows: { role: string }[] }) {
  return (
    <div className="rounded-sm border border-await-fg/20 bg-await-bg/40 p-3">
      <div className="ui-micro text-await-fg">{title} — signature (M6)</div>
      <div className="mt-2 flex flex-col gap-2">
        {rows.map((r, i) => (
          <div key={i} className="flex items-end justify-between border-b border-line-strong pb-1">
            <span className="ui-body text-ink-secondary">{r.role}</span>
            <span className="ui-micro text-ink-muted">name · signature · date</span>
          </div>
        ))}
      </div>
    </div>
  );
}
