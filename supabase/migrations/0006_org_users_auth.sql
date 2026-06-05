-- Multi-user refactor — single organization + user profiles.
-- Supabase Auth owns auth.users; `profiles` mirrors each user with the app-level
-- fields we stamp into signatures/audit (full_name, role) and ties them to the
-- single org. A trigger auto-provisions a profile on signup so every authenticated
-- user is a member of the org. RLS: a user reads all profiles (to pick approvers)
-- but updates only their own.

-- One organization (single-tenant for now). Seeded with a single row.
create table if not exists org (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'QualForge',
  created_at timestamptz not null default now()
);
insert into org (name)
select 'QualForge'
where not exists (select 1 from org);

-- App-level user record, 1:1 with auth.users.
create table if not exists profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  org_id uuid not null references org (id),
  full_name text not null default '',
  role text not null default 'SME',          -- signer role label (QA, Validation Engineer, SME…)
  created_at timestamptz not null default now()
);
create index if not exists profiles_org_idx on profiles (org_id);

-- Auto-provision a profile when a new auth user is created. SECURITY DEFINER so it
-- can write profiles regardless of the calling role. Reads name/role from the
-- signup metadata when present.
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  default_org uuid;
begin
  select id into default_org from org order by created_at asc limit 1;
  insert into profiles (id, org_id, full_name, role)
  values (
    new.id,
    default_org,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'role', 'SME')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- RLS on profiles.
alter table profiles enable row level security;
drop policy if exists profiles_read_all on profiles;
create policy profiles_read_all on profiles
  for select to authenticated using (true);
drop policy if exists profiles_self_update on profiles;
create policy profiles_self_update on profiles
  for update to authenticated using (id = (select auth.uid()));
drop policy if exists profiles_self_insert on profiles;
create policy profiles_self_insert on profiles
  for insert to authenticated with check (id = (select auth.uid()));
