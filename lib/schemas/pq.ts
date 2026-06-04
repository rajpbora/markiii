// Performance Qualification (PQ) protocol (playbook §4). Verifies the equipment
// consistently makes acceptable product under production conditions. Structured test
// script — shared shape and validator live in lib/schemas/testScript.ts.

import {
  buildProtocolJsonSchema,
  validateProtocol,
  type QualificationProtocol,
} from "./testScript";

/** The required PQ test areas (playbook §4), used to ground the drafter prompt. */
export const PQ_TEST_ITEMS = [
  "runs at min / target / max speed and/or 3 consecutive batches",
  "sampling plan",
  "tablet weight & RSD",
  "hardness",
  "thickness",
  "friability",
  "disintegration",
  "content uniformity (per product spec / USP)",
];

export function buildPqJsonSchema() {
  return buildProtocolJsonSchema("PQ", PQ_TEST_ITEMS.join("; "));
}

export function validatePq(raw: unknown): QualificationProtocol {
  return validateProtocol("pq", raw);
}
