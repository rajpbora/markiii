export interface V2ExecStep {
  id: string;
  phase: string;
  step: string;
  method: string;
  acc: string;
  trace: string;
}

export interface V2ExecRecord {
  a?: string;
  r?: "pass" | "fail";
  dev?: string;
  cls?: "Minor" | "Major" | "Critical";
}

export const V2_EXEC_STEPS: V2ExecStep[] = [
  {
    id: "IQ-001",
    phase: "IQ",
    step: "Equipment identification",
    method: "Confirm make / model / serial vs PO",
    acc: "Matches PO — GRC-15S, S/N as listed",
    trace: "URS-002",
  },
  {
    id: "IQ-002",
    phase: "IQ",
    step: "Compression stations",
    method: "Visually count turret stations",
    acc: "15 stations, D-type tooling",
    trace: "URS-003",
  },
  {
    id: "IQ-003",
    phase: "IQ",
    step: "Electrical supply",
    method: "Measure supply at main terminal",
    acc: "400 V ±10%, 3-phase, 50/60 Hz",
    trace: "URS-010",
  },
  {
    id: "IQ-005",
    phase: "IQ",
    step: "Documentation & material certs",
    method: "Verify manuals, calibration & 316L certs",
    acc: "All present; 316L cert matches contact parts",
    trace: "URS-013",
  },
  {
    id: "OQ-002",
    phase: "OQ",
    step: "Main compression force range",
    method: "Set 2 / 4 / 6 kN, verify HMI readout",
    acc: "Indicated within ±5% of setpoint",
    trace: "URS-005",
  },
  {
    id: "OQ-013",
    phase: "OQ",
    step: "Safety interlocks & E-stop",
    method: "Trigger guard interlock and E-stop",
    acc: "Machine halts safely; event logged",
    trace: "URS-021",
  },
  {
    id: "OQ-014",
    phase: "OQ",
    step: "Automatic weight control",
    method: "Induce a weight deviation",
    acc: "AWC corrects or rejects out-of-limit",
    trace: "URS-008",
  },
];

export const V2_EXEC_SEED: Record<string, V2ExecRecord> = {
  "IQ-001": { r: "pass", a: "GRC-15S, S/N SJ-15-0427 — matches PO" },
  "IQ-002": { r: "pass", a: "15 stations confirmed, D-tooling" },
  "IQ-003": { r: "pass", a: "401 V, 3-phase, 50 Hz (Fluke 87V)" },
  "IQ-005": {
    r: "fail",
    a: "Manuals & cal certs present; 316L material cert MISSING for feed frame",
    dev: "316L material certificate for the feed frame was not supplied by the vendor at installation. All other documentation present. Cannot confirm product-contact material conformance to URS-013 without it.",
    cls: "Major",
  },
};
