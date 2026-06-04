-- QualForge — initial schema foundation (M0).
-- Lays down pgvector (for the future standards index) and the audit trail, which
-- is a first-class concern from day one. Detailed per-document / equipment-spec /
-- RTM tables are added with their milestones (M2+); the rulebook itself stays on
-- disk (data/rulebook.json) as the deterministic source of truth.

create extension if not exists vector;

-- A qualification run = one equipment-intake session.
create table if not exists runs (
  id uuid primary key default gen_random_uuid(),
  activity_key text not null,
  intake_text text,
  equipment_label text,
  created_at timestamptz not null default now()
);

-- Append-only audit trail: every edit / signature / transition (who · what · when) —
-- the "envelope history" that proves integrity.
create table if not exists audit_log (
  id uuid primary key default gen_random_uuid(),
  run_id uuid references runs (id) on delete cascade,
  actor text,
  action text not null,
  target text,
  detail jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_run_id_idx on audit_log (run_id);
create index if not exists audit_log_created_at_idx on audit_log (created_at desc);
