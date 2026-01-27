/*
 * Migration: Create User Daily Usage Table
 * Purpose: Track daily usage limits per user (AI tokens and generation count)
 * Affected: user_daily_usage table
 * Special considerations: Composite primary key (user_id, date) for daily tracking
 */

-- create user_daily_usage table: track daily resource usage per user
create table user_daily_usage (
  user_id uuid not null references profiles(id) on delete cascade,
  date date not null,
  token_count integer not null default 0 check (token_count >= 0),
  generation_count integer not null default 0 check (generation_count >= 0),
  updated_at timestamptz not null default now(),
  
  primary key (user_id, date)
);

-- add table comment for documentation
comment on table user_daily_usage is 'Śledzenie dziennego zużycia zasobów przez użytkownika (tokeny AI, generacje)';

-- enable row level security
alter table user_daily_usage enable row level security;
