-- M2 — equipment specs + run state.
-- The run becomes the source of truth across wizard steps (carried as ?run=<id>):
-- the router result + initial workflow state are persisted on the run so /verify
-- can rehydrate the WorkflowRail without re-routing. The locked EquipmentSpec is
-- the single source of truth for every generated document (golden rule #2) — its
-- `status` is the hard gate: nothing downstream may generate until it is 'locked'.

alter table runs add column if not exists routing jsonb;
alter table runs add column if not exists workflow_state jsonb;

create table if not exists equipment_specs (
  run_id uuid primary key references runs (id) on delete cascade,
  spec jsonb not null,
  source_refs jsonb not null default '[]'::jsonb,
  field_status jsonb,
  disambiguation jsonb,
  brochure_url text,
  status text not null default 'draft' check (status in ('draft', 'locked')),
  locked_by text,
  locked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists equipment_specs_status_idx on equipment_specs (status);
