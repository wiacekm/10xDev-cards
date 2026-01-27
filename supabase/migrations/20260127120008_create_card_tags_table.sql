/*
 * Migration: Create Card Tags Junction Table
 * Purpose: Many-to-many relationship between flashcards and tags
 * Affected: card_tags table
 * Special considerations: Composite primary key, cascading deletes on both foreign keys
 */

-- create card_tags table: junction table for flashcards and tags (many-to-many)
create table card_tags (
  card_id uuid not null references flashcards(id) on delete cascade,
  tag_id uuid not null references tags(id) on delete cascade,
  
  primary key (card_id, tag_id)
);

-- add table comment for documentation
comment on table card_tags is 'Tabela łącząca fiszki z tagami (relacja Many-to-Many)';

-- enable row level security
alter table card_tags enable row level security;
