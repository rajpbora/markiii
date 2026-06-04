// Installation Qualification (IQ) protocol (playbook §4). Verifies correct physical
// installation, utilities, documentation and components. Structured test script —
// see lib/schemas/testScript.ts for the shared shape and validator.

import {
  buildProtocolJsonSchema,
  validateProtocol,
  type QualificationProtocol,
} from "./testScript";

/** The required IQ test areas (playbook §4), used to ground the drafter prompt. */
export const IQ_TEST_ITEMS = [
  "documentation & certificates (manuals, drawings, calibration certs, material/316L certs)",
  "component & installation (turret stations, tooling/punch type, feeder, AWC sensor, dust extraction)",
  "utilities connection (voltage/phase, compressed air, exhaust)",
  "instrument calibration status",
  "installed software/firmware version",
  "safety features (guards, interlocks, E-stop)",
];

export function buildIqJsonSchema() {
  return buildProtocolJsonSchema("IQ", IQ_TEST_ITEMS.join("; "));
}

export function validateIq(raw: unknown): QualificationProtocol {
  return validateProtocol("iq", raw);
}
