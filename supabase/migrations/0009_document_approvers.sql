-- Multi-approver, parallel "all must sign" routing.
-- A document (run_id, doc_id) can require N approvers. The doc flips to Signed —
-- and unlocks its DAG dependents — only once every assigned approver has signed
-- (in any order). Each signature still appends one immutable row to `signatures`
-- (the Part-11 ledger); this table is the per-assignment join: signed_at/signature_id
-- record WHICH approver has completed, without ever mutating the ledger.
create table if not exists document_approvers (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references runs (id) on delete cascade,
  doc_id text not null,                -- 'urs','iq','oq','pq','rtm','vsr'
  approver_id uuid not null references auth.users (id),
  assigned_by uuid references auth.users (id),
  assigned_at timestamptz not null default now(),
  signed_at timestamptz,               -- null = still pending
  signature_id uuid references signatures (id),
  unique (run_id, doc_id, approver_id)
);
-- "Documents awaiting MY signature" — the in-app approval inbox.
create index if not exists doc_approvers_pending_idx
  on document_approvers (approver_id) where signed_at is null;
create index if not exists doc_approvers_doc_idx on document_approvers (run_id, doc_id);
