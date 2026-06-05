-- Security hardening from the Supabase advisor pass:
--  1. Enable RLS on the org table (members may read; no client writes).
--  2. Lock down the SECURITY DEFINER trigger fn handle_new_user from RPC access.
--     is_member() KEEPS execute for `authenticated` — it is invoked inside every
--     RLS policy USING clause, so revoking it would break those policies.
alter table org enable row level security;
drop policy if exists org_member_read on org;
create policy org_member_read on org
  for select to authenticated using (is_member());

-- handle_new_user fires as an auth trigger (definer rights), so it needs no direct
-- EXECUTE grant — revoke it everywhere to keep it off the public PostgREST RPC surface.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- is_member() must stay executable by authenticated (used by RLS policies).
grant execute on function public.is_member() to authenticated;
