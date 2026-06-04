-- M7 — compliance review + full normalized persistence.
-- Adds the queryable, audit-grade artifacts the playbook's review/audit/export layer
-- needs alongside the documents already in generated_documents:
--   compliance_reviews  — the per-document required-items checklist + regulatory notes
--   signatures          — an append-only, Part-11-aligned e-signature ledger (the
--                         workflow_state JSON stays the live state machine; this is the
--                         immutable record of WHO signed WHAT, WHEN, against which content)
--   emitted_ids         — an index of every stable emitted ID (URS-001, OQ-014, RTM-001…)
--   traceability_links  — the RTM exploded into one row per (urs_id × verifying test case)
-- RLS posture matches the existing tables (0001–0004): none added here.

-- Reviewer output — one per (run, doc); re-running the review overwrites it.
create table if not exists compliance_reviews (
  run_id uuid not null references runs (id) on delete cascade,
  doc_id text not null check (doc_id in ('urs','dq','iq','oq','pq','csv','rtm','vsr')),
  review jsonb not null,                          -- ComplianceReview (items + notes + summary)
  present int not null default 0,
  missing int not null default 0,
  needs_review int not null default 0,
  source text check (source in ('live','fixture')),
  reviewed_by text,
  reviewed_at timestamptz not null default now(),
  primary key (run_id, doc_id)
);

-- Append-only e-signature ledger (21 CFR Part 11). Never updated — one row per signature.
create table if not exists signatures (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references runs (id) on delete cascade,
  doc_id text not null,
  signer_name text not null,
  signer_role text not null,
  content_hash text,                              -- sha256 of the signed document content
  activated jsonb not null default '[]'::jsonb,   -- doc ids unlocked by this signature
  signed_at timestamptz not null default now()
);
create index if not exists signatures_run_idx on signatures (run_id, signed_at);

-- Index of emitted stable IDs for queryability (which doc emitted URS-005, etc.).
create table if not exists emitted_ids (
  run_id uuid not null references runs (id) on delete cascade,
  doc_id text not null,
  emitted_id text not null,                       -- e.g. "OQ-014"
  kind text,                                      -- requirement | test_case | rtm_row
  primary key (run_id, emitted_id)
);

-- Normalized RTM links — one row per URS requirement × verifying test case.
create table if not exists traceability_links (
  run_id uuid not null references runs (id) on delete cascade,
  urs_id text not null,
  phase text not null check (phase in ('iq','oq','pq')),
  test_id text not null,
  status text,                                    -- Traced | Not traced
  primary key (run_id, urs_id, phase, test_id)
);
