import { describe, it, expect } from "vitest";
import rawRulebook from "../../../data/rulebook.json";
import type { Rulebook } from "../../agents/rulebook.types";
import { buildDag } from "../dag";
import {
  assignApprovers,
  deriveInitialState,
  returnDoc,
  sign,
  type RequiredApprover,
} from "../stateMachine";

const rb = rawRulebook as unknown as Rulebook;
const activity = rb.activities[0];
const dag = buildDag(activity.documents);

const FIXED_NOW = () => "2026-06-04T10:42:00.000Z";

const APPROVER_1: RequiredApprover = {
  userId: "u-alice",
  name: "Alice",
  role: "Validation Lead",
};
const APPROVER_2: RequiredApprover = {
  userId: "u-bob",
  name: "Bob",
  role: "Quality Assurance",
};

describe("multi-approver sign gate", () => {
  it("(a) all-must-sign: partial keeps AwaitingSignature + dependents Locked; full Signs + activates next", () => {
    let s = deriveInitialState(dag);
    s = assignApprovers(s, "urs", [APPROVER_1, APPROVER_2]);

    // First approver signs -> AwaitingSignature, IQ still Locked.
    s = sign(s, "urs", APPROVER_1, dag, FIXED_NOW);
    expect(s.docs.urs.status).toBe("AwaitingSignature");
    expect(s.docs.urs.signatures.map((x) => x.userId)).toEqual(["u-alice"]);
    expect(s.docs.iq.status).toBe("Locked");
    expect(s.signedOrder).toEqual([]);

    // Second approver signs -> Signed, IQ Active.
    s = sign(s, "urs", APPROVER_2, dag, FIXED_NOW);
    expect(s.docs.urs.status).toBe("Signed");
    expect(s.docs.urs.signatures.map((x) => x.userId).sort()).toEqual([
      "u-alice",
      "u-bob",
    ]);
    expect(s.docs.iq.status).toBe("Active");
    expect(s.signedOrder).toEqual(["urs"]);
  });

  it("(b) signing a doc with zero approvers throws", () => {
    const s = deriveInitialState(dag);
    expect(() => sign(s, "urs", APPROVER_1, dag, FIXED_NOW)).toThrow(
      /no assigned approvers/,
    );
  });

  it("(c) signing by a non-assigned user throws", () => {
    let s = deriveInitialState(dag);
    s = assignApprovers(s, "urs", [APPROVER_1]);
    const stranger = { userId: "u-eve", name: "Eve", role: "QA" };
    expect(() => sign(s, "urs", stranger, dag, FIXED_NOW)).toThrow(
      /not an assigned approver/,
    );
  });

  it("(d) idempotent: signing twice by the same approver is a no-op", () => {
    let s = deriveInitialState(dag);
    s = assignApprovers(s, "urs", [APPROVER_1, APPROVER_2]);
    s = sign(s, "urs", APPROVER_1, dag, FIXED_NOW);
    const again = sign(s, "urs", APPROVER_1, dag, FIXED_NOW);
    expect(again).toBe(s); // same reference: unchanged
    expect(again.docs.urs.signatures).toHaveLength(1);
    expect(again.docs.urs.status).toBe("AwaitingSignature");
  });

  it("(e) partial-sign then returnDoc preserves approvers, empties signatures, status Returned", () => {
    let s = deriveInitialState(dag);
    s = assignApprovers(s, "urs", [APPROVER_1, APPROVER_2]);
    s = sign(s, "urs", APPROVER_1, dag, FIXED_NOW);
    expect(s.docs.urs.signatures).toHaveLength(1);

    const r = returnDoc(s, "urs", "needs rework", dag);
    expect(r.docs.urs.status).toBe("Returned");
    expect(r.docs.urs.signatures).toEqual([]);
    expect(r.docs.urs.requiredApprovers.map((a) => a.userId)).toEqual([
      "u-alice",
      "u-bob",
    ]);
    expect(r.docs.urs.returnedReason).toBe("needs rework");
  });
});
