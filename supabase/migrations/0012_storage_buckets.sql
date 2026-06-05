-- Supabase Storage — private buckets for uploaded brochures and exported binders.
--   brochures/{run_id}/{filename}        — user-uploaded PDF/MD datasheets
--   binders/{run_id}/binder-{ts}.zip     — exported .docx binder + per-doc .docx
-- The server reads/writes via the secret-key client (bypasses RLS). These object
-- policies additionally let provisioned members read/write via signed/authed access.
insert into storage.buckets (id, name, public)
values ('brochures', 'brochures', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('binders', 'binders', false)
on conflict (id) do nothing;

drop policy if exists qf_storage_member_read on storage.objects;
create policy qf_storage_member_read on storage.objects
  for select to authenticated
  using (bucket_id in ('brochures','binders') and is_member());

drop policy if exists qf_storage_member_write on storage.objects;
create policy qf_storage_member_write on storage.objects
  for insert to authenticated
  with check (bucket_id in ('brochures','binders') and is_member());

drop policy if exists qf_storage_member_update on storage.objects;
create policy qf_storage_member_update on storage.objects
  for update to authenticated
  using (bucket_id in ('brochures','binders') and is_member());
