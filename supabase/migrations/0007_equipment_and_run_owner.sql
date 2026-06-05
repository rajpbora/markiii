-- Multi-equipment refactor — `equipment` is the parent "project" a user owns.
-- A user works on many equipment; each equipment currently has one `run` (the
-- intake → document-set session). We keep `runs` (its id is threaded through every
-- route, query and FK) and add a parent FK rather than rename it.
-- created_by columns are nullable so the 9 legacy runs (pre-auth) backfill cleanly.

create table if not exists equipment (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references org (id),
  created_by uuid references auth.users (id),
  label text not null,                 -- "Sejong GRC-18 — Line 2"
  equipment_type text,                 -- inferred/free-text ("rotary tablet press")
  status text not null default 'active',
  created_at timestamptz not null default now()
);
create index if not exists equipment_org_idx on equipment (org_id);
create index if not exists equipment_creator_idx on equipment (created_by);

alter table runs add column if not exists equipment_id uuid references equipment (id) on delete cascade;
alter table runs add column if not exists created_by uuid references auth.users (id);
create index if not exists runs_equipment_idx on runs (equipment_id);

-- Backfill: one equipment per existing run, owned by the single org, no creator.
do $$
declare
  default_org uuid;
  r record;
  new_equipment uuid;
begin
  select id into default_org from org order by created_at asc limit 1;
  for r in select id, equipment_label, created_at from runs where equipment_id is null loop
    insert into equipment (org_id, label, equipment_type, created_at)
    values (default_org, coalesce(nullif(r.equipment_label, ''), 'Equipment'), null, r.created_at)
    returning id into new_equipment;
    update runs set equipment_id = new_equipment where id = r.id;
  end loop;
end $$;
