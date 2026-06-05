-- Supabase Storage references — uploaded brochures + exported binders.
-- Files live in Storage buckets (see 0012); these columns record the object paths.
alter table equipment_specs add column if not exists uploaded_brochure_path text;
alter table runs add column if not exists binder_path text;
alter table generated_documents add column if not exists docx_path text;
