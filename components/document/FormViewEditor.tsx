"use client";

import type { DocumentContent, GeneratedDocId } from "@/lib/schemas/document";
import type {
  FieldEditabilityMap,
  FieldClass,
} from "@/lib/schemas/fieldEditability";
import type { UrsDocument, UrsCategory } from "@/lib/schemas/urs";
import { URS_CATEGORIES } from "@/lib/schemas/urs";
import type { QualificationProtocol } from "@/lib/schemas/testScript";
import type {
  DocStatus,
  CollectedSignature,
  RequiredApprover,
} from "@/lib/workflow/stateMachine";
import { Download } from "lucide-react";
import { StatusBadge } from "@/components/workflow/StatusBadge";
import { DocField, GenBlock } from "./DocField";
import { SignatureBlock } from "./SignatureBlock";
import { RtmView } from "./RtmView";
import { VsrView } from "./VsrView";
import { Citation } from "./Citation";
import { CompliancePanel } from "./CompliancePanel";
import type { ComplianceReview } from "@/lib/schemas/compliance";
import { documentLayoutClass } from "@/lib/document/layout";

// The form-view editor (CLAUDE.md golden rule #11, design-guidelines §7.3 / §5). Renders
// the active document AS the document on --paper, with each field's affordance driven by
// the document's field-editability map. The four classes — editable / locked-from-spec /
// system-generated / signature — are instantly distinguishable. The per-document
// SignatureBlock is the Approve & Sign GATE; signing it advances the workflow.

const DOC_TYPE: Record<GeneratedDocId, string> = {
  urs: "Qualification document",
  iq: "Qualification document",
  oq: "Qualification document",
  pq: "Qualification document",
  rtm: "Derived document",
  vsr: "Terminal document",
};

export interface FormViewEditorProps {
  docId: GeneratedDocId;
  title: string;
  equipmentLabel: string;
  status: DocStatus;
  content: DocumentContent;
  fieldEditability: FieldEditabilityMap;
  role: string;
  signatures: CollectedSignature[];
  requiredApprovers?: RequiredApprover[];
  edits: Record<string, string>;
  onEditChange: (path: string, value: string) => void;
  onEditCommit: (path: string, label: string) => void;
  onSign: () => void;
  signing: boolean;
  review: ComplianceReview | null;
  reviewLoading: boolean;
  reviewError: string | null;
  onRunReview: () => void;
  onExport: () => void;
}

export function FormViewEditor(props: FormViewEditorProps) {
  const {
    docId,
    title,
    equipmentLabel,
    status,
    content,
    fieldEditability,
    role,
    signatures,
    requiredApprovers,
    signing,
    onSign,
    review,
    reviewLoading,
    reviewError,
    onRunReview,
    onExport,
  } = props;

  const classOf = (path: string): FieldClass | undefined =>
    fieldEditability.find((e) => e.path === path)?.class;

  return (
    <article
      className={`qf-fade-in w-full rounded-xs border border-hairline bg-paper p-10 shadow-doc sm:px-14 ${documentLayoutClass(content)}`}
    >
      <header>
        <div className="flex items-center justify-between">
          <span className="ui-micro text-ink-muted">
            {docId.toUpperCase()} · {DOC_TYPE[docId]}
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onExport}
              className="inline-flex h-[30px] items-center gap-1.5 rounded-sm border border-line-strong bg-paper px-2.5 text-[12.5px] font-medium text-ink-secondary transition-colors hover:bg-bg-app hover:text-ink"
            >
              <Download className="size-3.5" strokeWidth={1.9} aria-hidden />
              .docx
            </button>
            <StatusBadge status={status} />
          </div>
        </div>
        <h1 className="doc-title mt-1.5 text-ink">{title}</h1>
        <div className="mt-1.5 flex flex-wrap gap-3.5 text-[12px] text-ink-muted">
          <span>
            Equipment <span className="mono-id text-ink-secondary">{equipmentLabel}</span>
          </span>
          <span>
            Doc <span className="mono-id text-ink-secondary">QF-{docId.toUpperCase()}-001</span>
          </span>
          <span>
            Rev{" "}
            <span className="mono-id text-ink-secondary">
              0.1 ·{" "}
              {requiredApprovers && requiredApprovers.length > 0
                ? signatures.length >= requiredApprovers.length
                  ? "SIGNED"
                  : "DRAFT"
                : signatures.length > 0
                  ? "SIGNED"
                  : "DRAFT"}
            </span>
          </span>
        </div>
        <div className="mt-5 h-px bg-hairline" />
      </header>

      <div className="mt-6">
        {content.kind === "urs" && <UrsBody doc={content} classOf={classOf} {...props} />}
        {content.kind === "protocol" && (
          <ProtocolBody doc={content} classOf={classOf} {...props} />
        )}
        {content.kind === "rtm" && <RtmView doc={content} />}
        {content.kind === "vsr" && <VsrView doc={content} />}
      </div>

      <CompliancePanel
        review={review}
        loading={reviewLoading}
        error={reviewError}
        onRun={onRunReview}
      />

      <SignatureBlock
        role={role}
        signatures={signatures}
        requiredApprovers={requiredApprovers}
        onSign={onSign}
        signing={signing}
      />
    </article>
  );
}

// ── URS body ───────────────────────────────────────────────────────────────────────
function UrsBody({
  doc,
  classOf,
  edits,
  onEditChange,
  onEditCommit,
}: {
  doc: UrsDocument;
  classOf: (path: string) => FieldClass | undefined;
} & Pick<FormViewEditorProps, "edits" | "onEditChange" | "onEditCommit">) {
  const used = URS_CATEGORIES.filter((c) => doc.requirements.some((r) => r.category === c));
  return (
    <div className="flex flex-col gap-6">
      {doc.purpose && (
        <section>
          <h3 className="doc-h text-ink">1. Purpose &amp; scope</h3>
          <div className="mt-2">
            <GenBlock>{doc.purpose}</GenBlock>
          </div>
        </section>
      )}
      {doc.system_description && (
        <section>
          <h3 className="doc-h text-ink">2. System description</h3>
          <div className="mt-2">
            <GenBlock>{doc.system_description}</GenBlock>
          </div>
        </section>
      )}
      <section>
        <h3 className="doc-h text-ink">3. Requirements</h3>
        <div className="mt-3 flex flex-col gap-5">
          {used.map((cat) => (
            <div key={cat}>
              <div className="ui-micro text-ink-muted">{cat}</div>
              <ul className="mt-1.5 flex flex-col gap-2.5">
                {doc.requirements.map((r, i) =>
                  r.category !== cat ? null : (
                    <li
                      key={r.id}
                      className="flex gap-3 border-b border-hairline pb-2.5 last:border-0"
                    >
                      <span className="mono-id mt-0.5 whitespace-nowrap text-ink-muted">
                        {r.id}
                      </span>
                      <div className="min-w-0 flex-1">
                        <EditableText
                          path={`requirements[${i}].text`}
                          original={r.text}
                          fieldClass={classOf(`requirements[${i}].text`) ?? "system-generated"}
                          label={r.id}
                          edits={edits}
                          onEditChange={onEditChange}
                          onEditCommit={onEditCommit}
                        />
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <CriticalityTag value={r.criticality} />
                          <Citation source={r.source} />
                        </div>
                      </div>
                    </li>
                  ),
                )}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// ── Protocol (IQ/OQ/PQ) body ─────────────────────────────────────────────────────────
function ProtocolBody({
  doc,
  classOf,
  edits,
  onEditChange,
  onEditCommit,
}: {
  doc: QualificationProtocol;
  classOf: (path: string) => FieldClass | undefined;
} & Pick<FormViewEditorProps, "edits" | "onEditChange" | "onEditCommit">) {
  const sid = doc.system_identification;
  return (
    <div className="flex flex-col gap-6">
      {doc.objective && (
        <section>
          <h3 className="doc-h text-ink">Objective</h3>
          <div className="mt-2">
            <GenBlock>{doc.objective}</GenBlock>
          </div>
        </section>
      )}

      <section className="grid grid-cols-2 gap-x-6 gap-y-4">
        <DocField
          label="Manufacturer"
          value={sid.manufacturer}
          fieldClass={classOf("system_identification.manufacturer") ?? "locked-from-spec"}
        />
        <DocField
          label="Model"
          value={sid.model}
          fieldClass={classOf("system_identification.model") ?? "locked-from-spec"}
        />
        <SidEditable
          path="system_identification.serial"
          label="Serial no."
          original={sid.serial}
          fieldClass={classOf("system_identification.serial") ?? "editable"}
          placeholder="Recorded at installation"
          edits={edits}
          onEditChange={onEditChange}
          onEditCommit={onEditCommit}
        />
        <SidEditable
          path="system_identification.asset_tag"
          label="Asset tag"
          original={sid.asset_tag}
          fieldClass={classOf("system_identification.asset_tag") ?? "editable"}
          placeholder="Site asset ID"
          edits={edits}
          onEditChange={onEditChange}
          onEditCommit={onEditCommit}
        />
      </section>

      <section>
        <h3 className="doc-h mb-2 text-ink">Test script</h3>
        <EditableTestTable
          doc={doc}
          edits={edits}
          onEditChange={onEditChange}
          onEditCommit={onEditCommit}
        />
        <p className="mono-id mt-2 text-ink-muted">
          Execution columns (Actual · P/F · By · Date) are filled when the protocol is run
          — blank at draft.
        </p>
      </section>

      <section>
        <h3 className="doc-h text-ink">Deviation log</h3>
        <p className="mono-id mt-1 text-ink-muted">
          {doc.deviation_log.length} blank rows — completed during execution.
        </p>
      </section>
    </div>
  );
}

const EXEC_COLS: { key: string; label: string; w: string; type?: string }[] = [
  { key: "actual_result", label: "Actual result", w: "min-w-[140px]" },
  { key: "pass_fail", label: "P / F", w: "min-w-[56px]" },
  { key: "performed_by", label: "By", w: "min-w-[100px]" },
  { key: "date", label: "Date", w: "min-w-[140px]", type: "date" },
];

function EditableTestTable({
  doc,
  edits,
  onEditChange,
  onEditCommit,
}: {
  doc: QualificationProtocol;
} & Pick<FormViewEditorProps, "edits" | "onEditChange" | "onEditCommit">) {
  return (
    <div className="overflow-x-auto rounded-sm border border-hairline">
      <table className="w-full min-w-[1100px] border-collapse text-left text-[12.5px]">
        <thead>
          <tr className="border-b border-line-strong bg-bg-app">
            <th className="w-[72px] px-2 py-2 font-mono text-[11px] font-medium text-ink-muted">
              ID
            </th>
            <th className="min-w-[200px] px-2 py-2 font-medium text-ink-secondary">
              Test step
            </th>
            <th className="min-w-[180px] px-2 py-2 font-medium text-ink-secondary">
              Acceptance
            </th>
            {EXEC_COLS.map((c) => (
              <th key={c.key} className="px-2 py-2 font-medium text-ink-muted">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {doc.test_cases.map((tc, i) => (
            <tr key={tc.id} className="border-b border-hairline align-top last:border-0">
              <td className="whitespace-nowrap px-2 py-2 font-mono text-[11px] text-primary">
                {tc.id}
                {tc.urs_trace.length > 0 && (
                  <div className="mt-1 text-[10px] text-ink-muted">
                    {tc.urs_trace.join(", ")}
                  </div>
                )}
              </td>
              <td className="px-2 py-2 text-ink">
                {tc.test_step}
                <div className="mt-1 text-ink-secondary">{tc.method}</div>
              </td>
              <td className="px-2 py-2 text-ink-secondary">
                {tc.acceptance_criteria}
                {tc.source && (
                  <div className="mt-1">
                    <Citation source={tc.source} />
                  </div>
                )}
              </td>
              {EXEC_COLS.map((c) => {
                const path = `test_cases[${i}].${c.key}`;
                return (
                  <td key={c.key} className="px-2 py-2">
                    <input
                      type={c.type ?? "text"}
                      value={edits[path] ?? ""}
                      onChange={(e) => onEditChange(path, e.target.value)}
                      onBlur={() => onEditCommit(path, `${tc.id} · ${c.label}`)}
                      aria-label={`${tc.id} ${c.label}`}
                      className={`${c.w} h-7 w-full rounded-sm border border-field-editable-line bg-field-editable-bg px-1.5 text-[12px] text-ink focus:border-primary focus:outline-none focus:ring-[2px] focus:ring-primary/15`}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Editable text that may downgrade to read-only when the map says system-generated.
function EditableText({
  path,
  original,
  fieldClass,
  label,
  edits,
  onEditChange,
  onEditCommit,
}: {
  path: string;
  original: string;
  fieldClass: FieldClass;
  label: string;
} & Pick<FormViewEditorProps, "edits" | "onEditChange" | "onEditCommit">) {
  if (fieldClass !== "editable") {
    return <p className="font-serif text-[15px] leading-[1.6] text-ink">{original}</p>;
  }
  return (
    <DocField
      value={edits[path] ?? original}
      fieldClass="editable"
      onChange={(v) => onEditChange(path, v)}
      onCommit={() => onEditCommit(path, label)}
    />
  );
}

function SidEditable({
  path,
  label,
  original,
  fieldClass,
  placeholder,
  edits,
  onEditChange,
  onEditCommit,
}: {
  path: string;
  label: string;
  original: string;
  fieldClass: FieldClass;
  placeholder?: string;
} & Pick<FormViewEditorProps, "edits" | "onEditChange" | "onEditCommit">) {
  // The drafter emits [GAP: …] for serial/asset; show that as the placeholder hint.
  const startsBlank = /\[GAP:/i.test(original);
  return (
    <DocField
      label={label}
      value={edits[path] ?? (startsBlank ? "" : original)}
      fieldClass={fieldClass}
      placeholder={startsBlank ? placeholder : undefined}
      onChange={(v) => onEditChange(path, v)}
      onCommit={() => onEditCommit(path, label)}
    />
  );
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
