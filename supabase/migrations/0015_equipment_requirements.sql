-- 0015 — Equipment required-document intelligence (AI-driven, Supabase-backed).
--
-- A reusable, maintainable knowledge base of WHICH qualification documents a given
-- equipment type genuinely requires (per GAMP 5 / EU GMP Annex 15 / 21 CFR Part 11).
-- The router's AI step (lib/agents/requirementsPlanner.ts) writes a row the first time
-- an equipment type is seen; later runs reuse it, and an SME can edit it in place.
--
-- IMPORTANT: equipment knowledge lives HERE (Supabase), never in the repo/fixtures.
-- We still DRAFT only the Core-6 (URS, IQ, OQ, PQ, RTM, VSR). Every other required
-- document is surfaced to the user as "Required · Coming soon" and skipped — these are
-- display-only and never enter the workflow state machine, so no doc_id CHECK changes.

create table if not exists equipment_requirements (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references org (id) on delete cascade,
  equipment_type text not null,                       -- normalized key, e.g. "lyophilizer"
  display_label text,                                 -- e.g. "Freeze Dryer / Lyophilizer"
  required_documents jsonb not null default '[]'::jsonb,
    -- [{ code, name, draftable: bool, rationale, standard_ref }]
  standards jsonb not null default '[]'::jsonb,
  source text not null default 'ai' check (source in ('ai', 'manual')),
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, equipment_type)
);

create index if not exists equipment_requirements_org_type_idx
  on equipment_requirements (org_id, equipment_type);

-- RLS: same single-org member model as the other full-access tables (0011). User
-- reads go through the per-request anon client and are gated by is_member(); system
-- writes use the secret-key client, which bypasses RLS.
alter table equipment_requirements enable row level security;
drop policy if exists equipment_requirements_member_all on equipment_requirements;
create policy equipment_requirements_member_all on equipment_requirements
  for all to authenticated using (is_member()) with check (is_member());
