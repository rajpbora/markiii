-- M4 — sequential document generation (URS → IQ → OQ → PQ).
-- One row per (run, document). content holds the structured document (URS requirements
-- or an IQ/OQ/PQ test script); field_editability is the derived class map the M6
-- form-view editor consumes. The deterministic rulebook decides which docs and in what
-- order (golden rule #1); generation is gated on the spec being locked (golden rule #2)
-- and on the document's prerequisites already being generated (golden rule #5).

create table if not exists generated_documents (
  run_id uuid not null references runs (id) on delete cascade,
  doc_id text not null check (doc_id in ('urs','dq','iq','oq','pq','csv','rtm','vsr')),
  template text,                                   -- e.g. URS_V1, IQ_V1
  content jsonb not null,                          -- structured document
  field_editability jsonb not null default '[]'::jsonb,  -- [{ path, class }]
  source text check (source in ('live','fixture')),
  generated_by text,
  generated_at timestamptz not null default now(),
  primary key (run_id, doc_id)
);
