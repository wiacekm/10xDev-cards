/*
 * Migration: Create Card Decks Junction Table
 * Purpose: Many-to-many relationship between flashcards and decks
 * Affected: card_decks table
 * Special considerations: Composite primary key, cascading deletes on both foreign keys
 */

-- create card_decks table: junction table for flashcards and decks (many-to-many)
create table card_decks (
  card_id uuid not null references flashcards(id) on delete cascade,
  deck_id uuid not null references decks(id) on delete cascade,
  created_at timestamptz not null default now(),
  
  primary key (card_id, deck_id)
);

-- add table comment for documentation
comment on table card_decks is 'Tabela łącząca fiszki z taliami (relacja Many-to-Many)';

-- enable row level security
alter table card_decks enable row level security;
