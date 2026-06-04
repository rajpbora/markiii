-- M3 — gap elicitation (wizard step 3).
-- Site-specific / operational inputs the manufacturer brochure can never supply
-- (utilities, materials, PQ recipe, acceptance criteria, environment, SOP refs).
-- One row per run (run-id is the source of truth). status='submitted' is purely
-- informational — gaps are skippable and never gate progress (golden rule #10).

create table if not exists gap_inputs (
  run_id uuid primary key references runs (id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,   -- { [gapFieldKey]: string }
  na jsonb not null default '{}'::jsonb,         -- { [gapFieldKey]: true } marked N/A
  status text not null default 'draft' check (status in ('draft', 'submitted')),
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
