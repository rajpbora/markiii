-- PostgREST embed support: document_approvers.approver_id already FKs auth.users,
-- but the API embeds the approver's profile (full_name, role) which lives in
-- public.profiles (1:1 with auth.users). Add a second FK to profiles so the
-- embedded select document_approvers → profiles resolves.
alter table document_approvers
  add constraint document_approvers_approver_profile_fk
  foreign key (approver_id) references profiles (id) on delete cascade;
