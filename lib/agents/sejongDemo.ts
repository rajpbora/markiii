// The Sejong rotary tablet press is the seeded WORKED EXAMPLE — the only equipment
// with committed offline fixtures (data/fixtures/sejong-*.json). Those fixtures must
// ONLY ever be served for the Sejong demo; serving them for any other equipment (a
// LyoBeta lyophilizer, an autoclave, …) produces wrong, tablet-press content. Every
// agent that has an offline fixture fallback gates it through this single predicate.

const SEJONG_RE = /sejong|\bgrc[-\s]?\d*|tablet\s*press/i;

/**
 * True when this run is the seeded Sejong tablet-press demo, i.e. it's safe to fall
 * back to the committed `sejong-*` fixtures. Checks the equipment label and the
 * profile's equipment_type. Everything else is treated as novel equipment that must
 * be handled live (or with an honest empty scaffold) — never with Sejong placeholders.
 */
export function isSejongEquipment(
  label?: string | null,
  equipmentType?: string | null,
): boolean {
  return SEJONG_RE.test(label ?? "") || SEJONG_RE.test(equipmentType ?? "");
}
