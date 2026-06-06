import { GAP_FIELDS, GAP_GROUP_LABELS, type GapGroup } from "@/lib/schemas/gaps";
import { SEJONG_DEMO_RUN_ID } from "./mock-fixtures";

export type V2SpecRowStatus = "confirmed" | "review" | "editing" | "gap";

export interface V2MockSpecRow {
  key: string;
  label: string;
  value: string;
  citation?: string;
  status: V2SpecRowStatus;
}

export const V2_DEMO_RUN_ID = SEJONG_DEMO_RUN_ID;

export const V2_MOCK_SPEC_ROWS: V2MockSpecRow[] = [
  {
    key: "manufacturer",
    label: "Manufacturer",
    value: "Sejong Pharmatech Co., Ltd.",
    citation: "brochure p.1",
    status: "confirmed",
  },
  {
    key: "model",
    label: "Model",
    value: "GRC-15S",
    citation: "brochure p.1",
    status: "confirmed",
  },
  {
    key: "stations",
    label: "Stations",
    value: "15",
    citation: "brochure p.2",
    status: "review",
  },
  {
    key: "compression_main_kN",
    label: "Main compression force",
    value: "80 kN",
    citation: "brochure p.2",
    status: "confirmed",
  },
  {
    key: "electrical_supply",
    label: "Electrical supply (rated)",
    value: "3-phase 380–415 V, 50/60 Hz",
    citation: "brochure p.4",
    status: "confirmed",
  },
  {
    key: "compressed_air",
    label: "Compressed air",
    value: "",
    status: "gap",
  },
  {
    key: "product_contact_material",
    label: "Product-contact material",
    value: "",
    status: "gap",
  },
  {
    key: "max_output_tph",
    label: "Max output",
    value: "85,500 tabs/h",
    citation: "brochure p.2",
    status: "editing",
  },
];

export const V2_DISAMBIGUATION_MODELS = ["GRC-10S", "GRC-15S", "GRC-20S"] as const;

export const V2_DATASHEET_FOUND = {
  source: "Key International — Sejong GRC Series datasheet",
  pages: 4,
};

export function gapFieldsByGroup(): Record<GapGroup, typeof GAP_FIELDS> {
  const out = {} as Record<GapGroup, typeof GAP_FIELDS>;
  for (const f of GAP_FIELDS) {
    if (!out[f.group]) out[f.group] = [];
    out[f.group].push(f);
  }
  return out;
}

export { GAP_GROUP_LABELS };
