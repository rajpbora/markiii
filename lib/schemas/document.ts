// Shared types tying the four generated documents together. A generated document is
// one of the URS / IQ / OQ / PQ structures plus its derived field-editability map.
// Persisted per run in the `generated_documents` table and rendered read-only in the
// M4 workspace preview (the M6 form-view editor consumes the same shape).

import type { UrsDocument } from "./urs";
import type { QualificationProtocol } from "./testScript";
import type { RtmDocument } from "./rtm";
import type { VsrDocument } from "./vsr";
import type { FieldEditabilityMap } from "./fieldEditability";

/** The Core-6 documents the pipeline generates, in dependency order. */
export type GeneratedDocId = "urs" | "iq" | "oq" | "pq" | "rtm" | "vsr";

export const GENERATED_DOC_ORDER: GeneratedDocId[] = ["urs", "iq", "oq", "pq", "rtm", "vsr"];

/** Discriminated union of the structured document content. */
export type DocumentContent =
  | ({ kind: "urs" } & UrsDocument)
  | ({ kind: "protocol" } & QualificationProtocol)
  | ({ kind: "rtm" } & RtmDocument)
  | ({ kind: "vsr" } & VsrDocument);

export interface GeneratedDocument {
  docId: GeneratedDocId;
  content: DocumentContent;
  fieldEditability: FieldEditabilityMap;
  source: "live" | "fixture";
}

export function isGeneratedDocId(v: unknown): v is GeneratedDocId {
  return (
    v === "urs" || v === "iq" || v === "oq" || v === "pq" || v === "rtm" || v === "vsr"
  );
}
