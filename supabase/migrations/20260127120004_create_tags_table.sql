/*
 * Migration: Create Tags Table
 * Purpose: Store global tags managed by administrators for categorizing flashcards
 * Affected: tags table
 * Special considerations: Global tags available to all users, managed only by admins
 */

-- create tags table: global tag list managed by admins
create table tags (
  id uuid not null default gen_random_uuid(),
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  
  primary key (id),
  unique (name)
);

-- add table comment for documentation
comment on table tags is 'Globalna lista tagów dostępnych w systemie, zarządzana przez administratora';

-- enable row level security
alter table tags enable row level security;
