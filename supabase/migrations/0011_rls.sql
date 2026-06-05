-- Row-Level Security — single-org tenancy.
-- Model: every authenticated user is a provisioned member of the single org
-- (they have a profiles row). User-facing reads go through a per-request anon
-- client (the @supabase/ssr server client) and are gated by these policies;
-- system writes go through the secret-key client, which BYPASSES RLS, so the app
-- keeps working while direct anon access stays locked down.
--
-- Append-only tables (signatures, audit_log) get SELECT + INSERT policies only —
-- no UPDATE/DELETE policy exists, so the authenticated role can never mutate the
-- Part-11 ledger or the audit trail even via direct access.

-- Helper: is the caller a provisioned org member?
create or replace function is_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from profiles where id = (select auth.uid()));
$$;

-- Full-access tables (single org → all members share the workspace).
do $$
declare t text;
begin
  foreach t in array array[
    'runs','equipment','equipment_specs','gap_inputs','generated_documents',
    'compliance_reviews','emitted_ids','traceability_links',
    'qualification_profiles','document_approvers'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists %I_member_all on %I', t, t);
    execute format(
      'create policy %I_member_all on %I for all to authenticated using (is_member()) with check (is_member())',
      t, t
    );
  end loop;
end $$;

-- Append-only ledgers: read + insert, never update/delete.
alter table signatures enable row level security;
drop policy if exists signatures_member_select on signatures;
create policy signatures_member_select on signatures
  for select to authenticated using (is_member());
drop policy if exists signatures_member_insert on signatures;
create policy signatures_member_insert on signatures
  for insert to authenticated with check (is_member());

alter table audit_log enable row level security;
drop policy if exists audit_member_select on audit_log;
create policy audit_member_select on audit_log
  for select to authenticated using (is_member());
drop policy if exists audit_member_insert on audit_log;
create policy audit_member_insert on audit_log
  for insert to authenticated with check (is_member());
