-- LLM-dynamic equipment generalization — the per-equipment "qualification profile".
-- After spec extraction, the profiler agent (lib/agents/profiler.ts) infers the
-- spec fields, gap questions, and IQ/OQ/PQ test items relevant to THIS equipment,
-- replacing the hardcoded tablet-press constants. The rulebook still decides WHICH
-- documents and ORDER — this only supplies field/question/test-item CONTENT.
create table if not exists qualification_profiles (
  run_id uuid primary key references runs (id) on delete cascade,
  profile jsonb not null,              -- { equipment_type, spec_fields[], gap_questions[], iq_items[], oq_items[], pq_items[] }
  equipment_type text,
  source text check (source in ('live','fixture')),
  generated_by text,
  created_at timestamptz not null default now()
);
