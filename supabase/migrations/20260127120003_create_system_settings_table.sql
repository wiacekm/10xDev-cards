/*
 * Migration: Create System Settings Table
 * Purpose: Store global system configuration managed by administrators
 * Affected: system_settings table
 * Special considerations: Key-value store with JSONB values for flexibility
 */

-- create system_settings table: global configuration managed by admins
create table system_settings (
  key text not null,
  value jsonb not null,
  description text null,
  updated_at timestamptz not null default now(),
  
  primary key (key),
  unique (key)
);

-- add table and column comments for documentation
comment on table system_settings is 'Globalne ustawienia systemu zarządzane przez administratora';
comment on column system_settings.value is 'JSONB z wartością ustawienia, struktura zależy od klucza';

-- enable row level security
alter table system_settings enable row level security;
