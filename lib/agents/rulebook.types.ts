/** The eight qualification documents (Core-6 + deferred DQ/CSV). */
export type DocId = "urs" | "dq" | "iq" | "oq" | "pq" | "csv" | "rtm" | "vsr";

/** A document node exactly as it appears in data/rulebook.json (playbook §10). */
export interface RuleDocument {
  id: DocId;
  name: string;
  template: string; // "URS_V1" | "RTM_DERIVED" | ...
  depends_on: DocId[]; // prerequisite edges; deferred dashed edges are intentionally NOT here
  mvp: boolean; // true => Core-6; false => deferred (DQ, CSV)
  derived?: boolean; // RTM
  terminal?: boolean; // VSR
}

export interface Activity {
  key: string; // "qualify_equipment"
  label: string;
  domain: string;
  triggers: string[]; // keyword/substring match corpus (deterministic routing)
  standards: string[];
  documents: RuleDocument[];
}

export interface Rulebook {
  activities: Activity[];
}
