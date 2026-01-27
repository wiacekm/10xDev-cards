/*
 * Migration: Create Flashcards Table
 * Purpose: Store flashcards with content and FSRS algorithm state
 * Affected: flashcards table
 * Special considerations: Contains FSRS state (stability, difficulty, etc.) and supports soft delete
 */

-- create flashcards table: main table for flashcards with content and FSRS state
create table flashcards (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  front text not null,
  back text not null,
  generation_batch_id uuid null,
  source_metadata jsonb null,
  is_archived boolean not null default false,
  
  -- fsrs algorithm state
  stability real not null default 0 check (stability >= 0),
  difficulty real not null default 0 check (difficulty >= 0),
  state card_state not null default 'new',
  reps integer not null default 0 check (reps >= 0),
  lapses integer not null default 0 check (lapses >= 0),
  due timestamptz null,
  last_review timestamptz null,
  
  -- audit timestamps
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  
  primary key (id)
);

-- add table and column comments for documentation
comment on table flashcards is 'Główna tabela z fiszkami zawierająca treść oraz stan algorytmu FSRS';
comment on column flashcards.source_metadata is 'JSONB z metadanymi źródłowymi: {"excerpt": "...", "offsets": {"start": 0, "end": 100}}';
comment on column flashcards.stability is 'FSRS: stabilność karty (dni do następnej powtórki)';
comment on column flashcards.difficulty is 'FSRS: trudność karty (0-1)';

-- enable row level security
alter table flashcards enable row level security;
