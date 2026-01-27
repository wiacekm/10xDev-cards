/*
 * Migration: Create Review Logs Table
 * Purpose: Store review history for analytics and FSRS algorithm debugging
 * Affected: review_logs table
 * Special considerations: Immutable logs with FSRS state snapshots before/after review
 */

-- create review_logs table: history of flashcard reviews for analytics
create table review_logs (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  card_id uuid null references flashcards(id) on delete set null,
  rating review_rating not null,
  state_before jsonb not null,
  state_after jsonb not null,
  review_duration integer null,
  created_at timestamptz not null default now(),
  
  primary key (id)
);

-- add table and column comments for documentation
comment on table review_logs is 'Historia powtórek fiszek dla analityki i debugowania algorytmu FSRS';
comment on column review_logs.state_before is 'JSONB z snapshotem stanu FSRS przed oceną: {"stability": 1.5, "difficulty": 0.3, "state": "review", "reps": 5, "lapses": 0}';
comment on column review_logs.state_after is 'JSONB z snapshotem stanu FSRS po ocenie: {"stability": 2.1, "difficulty": 0.25, "state": "review", "reps": 6, "lapses": 0}';

-- enable row level security
alter table review_logs enable row level security;
