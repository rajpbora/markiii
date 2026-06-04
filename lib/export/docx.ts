// .docx export (M7). Renders each generated document into a Word file using the `docx`
// library, mirroring the structures the read-only views already encode (RtmView, VsrView,
// TestScriptTable). Gap markers ([GAP: …] / [NEEDS SME REVIEW]) and source citations are
// preserved VERBATIM — the export is a faithful rendering, never a rewrite (golden rule #6).
//
// Pure given a DocumentRow → Buffer, so it is unit-testable and runs under the export
// route's nodejs runtime. The four execution columns of IQ/OQ/PQ stay blank (filled at
// execution), as do the approval signature lines.

import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
} from "docx";
import type { DocumentRow } from "../db/queries";
import type { DocumentContent, GeneratedDocId } from "../schemas/document";
import type { UrsDocument } from "../schemas/urs";
import { URS_CATEGORIES } from "../schemas/urs";
import type { QualificationProtocol, ApprovalSignatory } from "../schemas/testScript";
import type { RtmDocument } from "../schemas/rtm";
import type { VsrDocument } from "../schemas/vsr";

// ── small builders ───────────────────────────────────────────────────────────────────
function heading(text: string, level: (typeof HeadingLevel)[keyof typeof HeadingLevel]) {
  return new Paragraph({ text, heading: level, spacing: { before: 220, after: 110 } });
}
function para(text: string) {
  return new Paragraph({ children: [new TextRun(text)], spacing: { after: 110 } });
}
function label(name: string, value: string) {
  return new Paragraph({
    spacing: { after: 60 },
    children: [new TextRun({ text: `${name}: `, bold: true }), new TextRun(value || "—")],
  });
}
function bullet(text: string) {
  return new Paragraph({ text, bullet: { level: 0 }, spacing: { after: 40 } });
}
function cell(text: string, opts: { bold?: boolean; width?: number } = {}) {
  return new TableCell({
    width: opts.width ? { size: opts.width, type: WidthType.PERCENTAGE } : undefined,
    children: [
      new Paragraph({
        children: [new TextRun({ text: text ?? "", bold: opts.bold, size: 18 })],
      }),
    ],
  });
}
function table(headers: string[], rows: string[][], widths?: number[]): Table {
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) => cell(h, { bold: true, width: widths?.[i] })),
  });
  const bodyRows = rows.map(
    (r) => new TableRow({ children: r.map((c, i) => cell(c, { width: widths?.[i] })) }),
  );
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...bodyRows],
  });
}

function approvalTable(blocks: ApprovalSignatory[], title: string): (Paragraph | Table)[] {
  if (blocks.length === 0) return [];
  return [
    heading(title, HeadingLevel.HEADING_2),
    table(
      ["Role", "Name", "Signature", "Date"],
      blocks.map((b) => [b.role, b.name || "", b.signature || "", b.date || ""]),
    ),
  ];
}

// ── per-document bodies ────────────────────────────────────────────────────────────────
function ursBody(doc: UrsDocument): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [];
  if (doc.purpose) {
    out.push(heading("1. Purpose & scope", HeadingLevel.HEADING_2), para(doc.purpose));
  }
  if (doc.system_description) {
    out.push(heading("2. System description", HeadingLevel.HEADING_2), para(doc.system_description));
  }
  out.push(heading("3. Requirements", HeadingLevel.HEADING_2));
  const used = URS_CATEGORIES.filter((c) => doc.requirements.some((r) => r.category === c));
  for (const cat of used) {
    out.push(heading(cat, HeadingLevel.HEADING_3));
    out.push(
      table(
        ["ID", "Requirement", "Criticality", "Source"],
        doc.requirements
          .filter((r) => r.category === cat)
          .map((r) => [r.id, r.text, r.criticality, r.source]),
        [10, 56, 16, 18],
      ),
    );
  }
  return out;
}

function protocolBody(doc: QualificationProtocol): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [];
  if (doc.objective) out.push(heading("Objective", HeadingLevel.HEADING_2), para(doc.objective));
  if (doc.scope) out.push(heading("Scope", HeadingLevel.HEADING_2), para(doc.scope));
  if (doc.prerequisites) out.push(label("Prerequisites", doc.prerequisites));
  if (doc.references.length) {
    out.push(heading("References", HeadingLevel.HEADING_2));
    out.push(...doc.references.map(bullet));
  }

  const sid = doc.system_identification;
  out.push(heading("System identification", HeadingLevel.HEADING_2));
  out.push(
    table(
      ["Manufacturer", "Model", "Serial no.", "Asset tag"],
      [[sid.manufacturer, sid.model, sid.serial, sid.asset_tag]],
    ),
  );

  out.push(heading("Test script", HeadingLevel.HEADING_2));
  out.push(
    table(
      ["ID", "Test step", "Method", "Acceptance criteria", "Expected", "Actual", "P/F", "By", "Date", "Source / trace"],
      doc.test_cases.map((t) => [
        t.id,
        t.test_step,
        t.method,
        t.acceptance_criteria,
        t.expected_result,
        "", // actual_result — blank for execution
        "", // pass_fail
        "", // performed_by
        "", // date
        // provenance preserved verbatim (golden rule #6): citation + the URS IDs traced
        [t.source, t.urs_trace.length ? `trace: ${t.urs_trace.join(", ")}` : ""]
          .filter(Boolean)
          .join("  "),
      ]),
      [6, 16, 16, 18, 13, 7, 4, 5, 4, 11],
    ),
  );
  out.push(
    para("Execution columns (Actual · P/F · By · Date) are completed when the protocol is run."),
  );

  out.push(heading("Deviation log", HeadingLevel.HEADING_2));
  out.push(
    table(
      ["ID", "Description", "Impact", "Resolution"],
      doc.deviation_log.map((d) => [d.id, "", "", ""]),
    ),
  );

  out.push(...approvalTable(doc.pre_approval, "Pre-approval"));
  out.push(...approvalTable(doc.post_approval, "Post-approval"));
  return out;
}

function rtmBody(doc: RtmDocument): (Paragraph | Table)[] {
  const c = doc.coverage;
  const banner = c.all_critical_traced
    ? `All ${c.critical_total} critical requirements traced.`
    : `${c.critical_total - c.critical_traced} critical requirement(s) untraced: ${c.untraced.join(", ")}.`;
  return [
    para(doc.purpose),
    new Paragraph({
      spacing: { after: 140 },
      children: [new TextRun({ text: `Coverage — ${banner}`, bold: true })],
    }),
    table(
      ["URS-ID", "Requirement", "Crit", "Spec ref", "DQ", "IQ", "OQ", "PQ", "CSV", "Status"],
      doc.rows.map((r) => [
        r.urs_id,
        r.requirement,
        r.criticality,
        r.spec_ref,
        r.dq_ref,
        r.iq_refs.join(", "),
        r.oq_refs.join(", "),
        r.pq_refs.join(", "),
        r.csv_ref,
        r.status,
      ]),
      [9, 28, 8, 14, 8, 7, 7, 7, 8, 8],
    ),
    para("DQ and CSV columns are reserved for the deferred branches (modeled only)."),
  ];
}

function vsrBody(doc: VsrDocument): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [
    heading("1. Scope", HeadingLevel.HEADING_2),
    para(doc.scope),
    heading("2. Activity summary", HeadingLevel.HEADING_2),
    para(doc.activity_summary),
    heading("3. Deviations", HeadingLevel.HEADING_2),
    para(doc.deviations),
    heading("4. RTM coverage", HeadingLevel.HEADING_2),
    para(doc.rtm_coverage_statement),
    heading("5. Outstanding items", HeadingLevel.HEADING_2),
  ];
  if (doc.outstanding_items.length) out.push(...doc.outstanding_items.map(bullet));
  else out.push(para("None recorded at draft."));
  out.push(heading("6. Release recommendation", HeadingLevel.HEADING_2), para(doc.release_recommendation));
  out.push(...approvalTable(doc.approval, "Approval"));
  return out;
}

function body(content: DocumentContent): (Paragraph | Table)[] {
  switch (content.kind) {
    case "urs":
      return ursBody(content);
    case "protocol":
      return protocolBody(content);
    case "rtm":
      return rtmBody(content);
    case "vsr":
      return vsrBody(content);
  }
}

function titleOf(content: DocumentContent): string {
  return "title" in content && content.title ? content.title : "Document";
}

// ── public API ─────────────────────────────────────────────────────────────────────────
export async function buildDocx(doc: DocumentRow, equipmentLabel: string): Promise<Buffer> {
  const children: (Paragraph | Table)[] = [
    new Paragraph({
      heading: HeadingLevel.TITLE,
      children: [new TextRun({ text: titleOf(doc.content) })],
    }),
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: `Equipment: ${equipmentLabel}   ·   Doc: QF-${doc.docId.toUpperCase()}-001   ·   Rev 0.1`,
          color: "6B7280",
          size: 18,
        }),
      ],
    }),
    ...body(doc.content),
  ];

  const out = new Document({ sections: [{ children }] });
  return Packer.toBuffer(out);
}

/** A safe, descriptive download filename, e.g. QualForge-Sejong-GRC-S-OQ.docx */
export function docxFilename(equipmentLabel: string, docId: GeneratedDocId): string {
  const slug = (equipmentLabel || "equipment")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `QualForge-${slug}-${docId.toUpperCase()}.docx`;
}

/** Binder zip filename. */
export function binderFilename(equipmentLabel: string): string {
  const slug = (equipmentLabel || "equipment")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `QualForge-${slug}-binder.zip`;
}
