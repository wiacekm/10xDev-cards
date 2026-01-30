/*
 * Migration: Simplify RLS - Remove Admin Dependency
 * Purpose: Fix infinite recursion in profiles and allow core features without admin role
 * Affected: profiles, system_settings, user_daily_usage, tags tables
 *
 * This migration simplifies RLS by:
 * - Removing admin checks from profiles (fixes infinite recursion)
 * - Allowing all authenticated users to read system_settings (for usage limits)
 * - Allowing users to insert/update their own user_daily_usage (for batch flashcards)
 * - Allowing all authenticated users full access to tags (admin restriction deferred)
 *
 * TODO: Re-implement admin-only restrictions when admin role is properly set up
 */

-- ============================================================================
-- PROFILES: Remove admin checks to fix infinite recursion
-- ============================================================================

drop policy if exists "profiles_select_authenticated" on profiles;
drop policy if exists "profiles_update_authenticated" on profiles;

create policy "profiles_select_authenticated" on profiles
  for select to authenticated
  using (id = auth.uid());

create policy "profiles_update_authenticated" on profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ============================================================================
-- SYSTEM_SETTINGS: Allow all authenticated to read (needed for usage limits)
-- ============================================================================

drop policy if exists "system_settings_select_authenticated" on system_settings;

create policy "system_settings_select_authenticated" on system_settings
  for select to authenticated
  using (true);

-- ============================================================================
-- USER_DAILY_USAGE: Allow users to manage their own usage records
-- ============================================================================

drop policy if exists "user_daily_usage_insert_authenticated" on user_daily_usage;
drop policy if exists "user_daily_usage_update_authenticated" on user_daily_usage;

create policy "user_daily_usage_insert_authenticated" on user_daily_usage
  for insert to authenticated
  with check (user_id = auth.uid());

create policy "user_daily_usage_update_authenticated" on user_daily_usage
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ============================================================================
-- TAGS: Allow all authenticated users (admin restriction deferred)
-- ============================================================================

drop policy if exists "tags_insert_authenticated" on tags;
drop policy if exists "tags_update_authenticated" on tags;
drop policy if exists "tags_delete_authenticated" on tags;

create policy "tags_insert_authenticated" on tags
  for insert to authenticated
  with check (true);

create policy "tags_update_authenticated" on tags
  for update to authenticated
  using (true)
  with check (true);

create policy "tags_delete_authenticated" on tags
  for delete to authenticated
  using (true);
