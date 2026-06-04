// Small shared coercion helpers for the document validators (URS / IQ / OQ / PQ).
// Same philosophy as equipmentSpec.ts: model/fixture output is never trusted
// verbatim — every field is coerced to a known type and IDs are reassigned by us so
// the derived RTM (M5) can rely on stable, sequential identifiers.

export function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function asString(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return "";
}

export function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map(asString).filter((s) => s.length > 0);
}

/**
 * Reassign sequential IDs (`<PREFIX>-001`, `<PREFIX>-002`, …) onto a list of items
 * that each carry an `id` field, preserving the model's ordering. This guarantees
 * uniqueness and a stable scheme regardless of what the model emitted.
 */
export function renumberIds<T extends { id: string }>(items: T[], prefix: string): T[] {
  return items.map((item, i) => ({
    ...item,
    id: `${prefix}-${String(i + 1).padStart(3, "0")}`,
  }));
}
