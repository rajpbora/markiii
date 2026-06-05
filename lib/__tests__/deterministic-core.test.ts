import { describe, it, expect } from "vitest";
import rawRulebook from "../../data/rulebook.json";
import type { Rulebook } from "../agents/rulebook.types";
import { assertValidRulebook, loadRulebook } from "../agents/rulebook";
import { routeActivityWith } from "../agents/router";
import {
  buildDag,
  prerequisitesFor,
  dependentsOf,
  isActivatable,
} from "../workflow/dag";
import {
  deriveInitialState,
  sign,
  returnDoc,
  assignApprovers,
} from "../workflow/stateMachine";

const rb = rawRulebook as unknown as Rulebook;
const activity = rb.activities[0];
const SIGNER = { userId: "rj-bora", name: "RJ Bora", role: "Validation Lead" };
const FIXED_NOW = () => "2026-06-04T10:42:00.000Z";

describe("rulebook", () => {
  it("the on-disk seed is shape-valid", () => {
    expect(() => assertValidRulebook(rb)).not.toThrow();
  });

  it("loadRulebook reads + validates from disk", async () => {
    const loaded = await loadRulebook();
    expect(loaded.activities[0].key).toBe("qualify_equipment");
  });
});

describe("router (deterministic, no LLM)", () => {
  it("routes the Sejong sentence to qualify_equipment + the Core-6 set", () => {
    const r = routeActivityWith(
      "we just received a Sejong rotary tablet press for our lab",
      rb.activities,
    );
    expect(r.matched).toBe(true);
    expect(r.activityKey).toBe("qualify_equipment");
    expect(r.documents).toHaveLength(8);
    expect(r.documents.filter((d) => d.isMvp)).toHaveLength(6);
    expect(r.documents.filter((d) => d.isDeferred).map((d) => d.id).sort()).toEqual([
      "csv",
      "dq",
    ]);
    expect(r.matchedTriggers).toContain("tablet press");
    // URS must come first; VSR last (topological order).
    expect(r.documents[0].id).toBe("urs");
    expect(r.documents[r.documents.length - 1].id).toBe("vsr");
  });

  it("returns no match for unrelated text (and never invents a doc set)", () => {
    const r = routeActivityWith("i would like to bake a cake", rb.activities);
    expect(r.matched).toBe(false);
    expect(r.documents).toHaveLength(0);
  });
});

describe("dag", () => {
  const dag = buildDag(activity.documents);

  it("encodes the chain: oq depends only on iq (not urs)", () => {
    expect(prerequisitesFor(dag, "oq")).toEqual(["iq"]);
  });

  it("urs's direct dependents are dq, iq, csv, rtm, vsr", () => {
    expect(dependentsOf(dag, "urs").sort()).toEqual([
      "csv",
      "dq",
      "iq",
      "rtm",
      "vsr",
    ]);
  });

  it("rtm activatable only when urs+iq+oq+pq signed; vsr needs rtm too", () => {
    expect(isActivatable(dag, "rtm", new Set(["urs", "iq", "oq"]))).toBe(false);
    expect(isActivatable(dag, "rtm", new Set(["urs", "iq", "oq", "pq"]))).toBe(true);
    expect(isActivatable(dag, "vsr", new Set(["urs", "iq", "oq", "pq"]))).toBe(false);
    expect(
      isActivatable(dag, "vsr", new Set(["urs", "iq", "oq", "pq", "rtm"])),
    ).toBe(true);
  });

  it("deferred dq/csv are never activatable (even with urs signed)", () => {
    expect(isActivatable(dag, "dq", new Set(["urs"]))).toBe(false);
    expect(isActivatable(dag, "csv", new Set(["urs"]))).toBe(false);
  });
});

describe("state machine", () => {
  const dag = buildDag(activity.documents);

  it("initial state: URS Active, rest Locked, DQ/CSV deferred", () => {
    const s = deriveInitialState(dag);
    expect(s.docs.urs.status).toBe("Active");
    for (const id of ["iq", "oq", "pq", "rtm", "vsr"]) {
      expect(s.docs[id].status).toBe("Locked");
    }
    expect(s.docs.dq.isDeferred).toBe(true);
    expect(s.docs.csv.isDeferred).toBe(true);
    expect(s.docs.dq.status).toBe("Locked");
  });

  it("sign(URS) activates IQ ONLY — never deferred DQ/CSV, never skip-ahead", () => {
    const s0 = assignApprovers(deriveInitialState(dag), "urs", [SIGNER]);
    const s1 = sign(s0, "urs", SIGNER, dag, FIXED_NOW);
    expect(s1.docs.urs.status).toBe("Signed");
    expect(s1.docs.urs.signatures).toHaveLength(1);
    expect(s1.docs.urs.signatures[0].signedAt).toBe("2026-06-04T10:42:00.000Z");
    expect(s1.docs.iq.status).toBe("Active");
    expect(s1.docs.dq.status).toBe("Locked"); // deferred — NOT activated
    expect(s1.docs.csv.status).toBe("Locked");
    expect(s1.docs.oq.status).toBe("Locked"); // iq not signed yet
    expect(s1.docs.rtm.status).toBe("Locked");
    expect(s1.docs.vsr.status).toBe("Locked");
    // immutability: original untouched
    expect(s0.docs.urs.status).toBe("Active");
    expect(s1.signedOrder).toEqual(["urs"]);
  });

  it("full chain unlocks step by step (URS->IQ->OQ->PQ)", () => {
    // Each doc gets its required approver assigned once it's actionable, then signed.
    let s = deriveInitialState(dag);
    s = assignApprovers(s, "urs", [SIGNER]);
    s = sign(s, "urs", SIGNER, dag, FIXED_NOW);
    s = assignApprovers(s, "iq", [SIGNER]);
    s = sign(s, "iq", SIGNER, dag, FIXED_NOW);
    expect(s.docs.oq.status).toBe("Active");
    s = assignApprovers(s, "oq", [SIGNER]);
    s = sign(s, "oq", SIGNER, dag, FIXED_NOW);
    expect(s.docs.pq.status).toBe("Active");
    expect(s.docs.rtm.status).toBe("Locked"); // pq still unsigned
    s = assignApprovers(s, "pq", [SIGNER]);
    s = sign(s, "pq", SIGNER, dag, FIXED_NOW);
    expect(s.docs.rtm.status).toBe("Active"); // all of urs/iq/oq/pq signed
  });

  it("returnDoc(URS) re-locks downstream and clears their signatures", () => {
    let s = deriveInitialState(dag);
    s = assignApprovers(s, "urs", [SIGNER]);
    s = sign(s, "urs", SIGNER, dag, FIXED_NOW);
    s = assignApprovers(s, "iq", [SIGNER]);
    s = sign(s, "iq", SIGNER, dag, FIXED_NOW);
    s = assignApprovers(s, "oq", [SIGNER]);
    s = sign(s, "oq", SIGNER, dag, FIXED_NOW);
    const r = returnDoc(s, "urs", "spec error found in compression range", dag);
    expect(r.docs.urs.status).toBe("Returned");
    expect(r.docs.urs.returnedReason).toContain("compression");
    for (const id of ["iq", "oq", "pq", "rtm", "vsr"]) {
      expect(r.docs[id].status).toBe("Locked");
    }
    expect(r.docs.iq.signatures).toHaveLength(0);
    expect(r.docs.dq.isDeferred).toBe(true); // deferred untouched
    expect(r.signedOrder).toEqual([]);
  });

  it("refuses to sign a Locked or Deferred doc", () => {
    const s = deriveInitialState(dag);
    expect(() => sign(s, "oq", SIGNER, dag, FIXED_NOW)).toThrow();
    expect(() => sign(s, "dq", SIGNER, dag, FIXED_NOW)).toThrow();
  });
});
