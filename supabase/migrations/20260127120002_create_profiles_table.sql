/*
 * Migration: Create Profiles Table
 * Purpose: Extend auth.users with additional user profile information and preferences
 * Affected: profiles table
 * Special considerations: This table has a 1:1 relationship with auth.users via ON DELETE CASCADE
 */

-- create profiles table: extends auth.users with role and preferences
create table profiles (
  id uuid not null references auth.users(id) on delete cascade,
  role user_role not null default 'user',
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  
  primary key (id)
);

-- add table and column comments for documentation
comment on table profiles is 'Rozszerzenie auth.users z dodatkowymi informacjami o profilu użytkownika';
comment on column profiles.preferences is 'JSONB z ustawieniami użytkownika: {"language": "en", "theme": "dark"}';

-- enable row level security
alter table profiles enable row level security;
