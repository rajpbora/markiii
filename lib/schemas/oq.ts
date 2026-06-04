// Operational Qualification (OQ) protocol (playbook §4). Verifies functionality across
// the full operating range, including limits. Structured test script — shared shape and
// validator live in lib/schemas/testScript.ts.

import {
  buildProtocolJsonSchema,
  validateProtocol,
  type QualificationProtocol,
} from "./testScript";

/** The required OQ test areas (playbook §4), used to ground the drafter prompt. */
export const OQ_TEST_ITEMS = [
  "power-up / shutdown sequence",
  "HMI navigation & access roles",
  "turret speed range (min–max RPM)",
  "compression force across range (pre + main)",
  "fill-depth adjustment range",
  "automatic weight control function & reject",
  "alarms / interlocks / E-stop functional challenge",
  "data capture / audit trail (partial — full coverage is the CSV branch)",
  "reproducibility at setpoints",
];

export function buildOqJsonSchema() {
  return buildProtocolJsonSchema("OQ", OQ_TEST_ITEMS.join("; "));
}

export function validateOq(raw: unknown): QualificationProtocol {
  return validateProtocol("oq", raw);
}
