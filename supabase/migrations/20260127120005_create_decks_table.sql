/*
 * Migration: Create Decks Table
 * Purpose: Store user-created manual decks for organizing flashcards
 * Affected: decks table
 * Special considerations: Each deck is owned by a user, supports soft delete via is_archived
 */

-- create decks table: manual decks created by users
create table decks (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  description text null,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  
  primary key (id)
);

-- add table comment for documentation
comment on table decks is 'Manualne talie fiszek tworzone przez użytkowników';

-- enable row level security
alter table decks enable row level security;
