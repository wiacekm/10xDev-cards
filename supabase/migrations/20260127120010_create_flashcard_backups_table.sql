/*
 * Migration: Create Flashcard Backups Table
 * Purpose: Store one previous version of each flashcard for lazy rollback (24h retention)
 * Affected: flashcard_backups table
 * Special considerations: 1:1 relationship with flashcards, unique constraint on flashcard_id
 */

-- create flashcard_backups table: stores previous version for lazy rollback
create table flashcard_backups (
  flashcard_id uuid not null references flashcards(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  front text not null,
  back text not null,
  valid_until timestamptz not null,
  created_at timestamptz not null default now(),
  
  primary key (flashcard_id),
  unique (flashcard_id)
);

-- add table comment for documentation
comment on table flashcard_backups is 'Backup poprzedniej wersji fiszki dla funkcji Lazy Rollback (ważny 24h)';

-- enable row level security
alter table flashcard_backups enable row level security;
