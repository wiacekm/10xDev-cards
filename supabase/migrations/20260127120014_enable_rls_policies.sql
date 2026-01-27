/*
 * Migration: Enable Row Level Security Policies
 * Purpose: Set up granular RLS policies for all tables
 * Affected: All tables (profiles, tags, decks, flashcards, card_decks, card_tags, user_daily_usage, flashcard_backups, review_logs, system_settings)
 * Special considerations: Separate policies for each operation (SELECT, INSERT, UPDATE, DELETE) and role (anon, authenticated)
 */

-- ============================================================================
-- RLS POLICIES FOR PROFILES TABLE
-- ============================================================================

-- select policy for authenticated: users see their own profile, admins see all
create policy "profiles_select_authenticated" on profiles
  for select to authenticated
  using (
    id = auth.uid() or 
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- select policy for anon: no access
create policy "profiles_select_anon" on profiles
  for select to anon
  using (false);

-- insert policy for authenticated: only own profile during registration
create policy "profiles_insert_authenticated" on profiles
  for insert to authenticated
  with check (id = auth.uid());

-- insert policy for anon: no access
create policy "profiles_insert_anon" on profiles
  for insert to anon
  with check (false);

-- update policy for authenticated: users edit preferences, admins edit roles
create policy "profiles_update_authenticated" on profiles
  for update to authenticated
  using (
    id = auth.uid() or 
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  )
  with check (
    id = auth.uid() or 
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- update policy for anon: no access
create policy "profiles_update_anon" on profiles
  for update to anon
  using (false);

-- delete policy for authenticated: no access (deletion via auth.users)
create policy "profiles_delete_authenticated" on profiles
  for delete to authenticated
  using (false);

-- delete policy for anon: no access
create policy "profiles_delete_anon" on profiles
  for delete to anon
  using (false);

-- ============================================================================
-- RLS POLICIES FOR TAGS TABLE
-- ============================================================================

-- select policy for authenticated: public access to active tags
create policy "tags_select_authenticated" on tags
  for select to authenticated
  using (is_active = true);

-- select policy for anon: no access
create policy "tags_select_anon" on tags
  for select to anon
  using (false);

-- insert policy for authenticated: admin only
create policy "tags_insert_authenticated" on tags
  for insert to authenticated
  with check (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- insert policy for anon: no access
create policy "tags_insert_anon" on tags
  for insert to anon
  with check (false);

-- update policy for authenticated: admin only
create policy "tags_update_authenticated" on tags
  for update to authenticated
  using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  )
  with check (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- update policy for anon: no access
create policy "tags_update_anon" on tags
  for update to anon
  using (false);

-- delete policy for authenticated: admin only
create policy "tags_delete_authenticated" on tags
  for delete to authenticated
  using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- delete policy for anon: no access
create policy "tags_delete_anon" on tags
  for delete to anon
  using (false);

-- ============================================================================
-- RLS POLICIES FOR DECKS TABLE
-- ============================================================================

-- select policy for authenticated: own decks only
create policy "decks_select_authenticated" on decks
  for select to authenticated
  using (user_id = auth.uid());

-- select policy for anon: no access
create policy "decks_select_anon" on decks
  for select to anon
  using (false);

-- insert policy for authenticated: own decks only
create policy "decks_insert_authenticated" on decks
  for insert to authenticated
  with check (user_id = auth.uid());

-- insert policy for anon: no access
create policy "decks_insert_anon" on decks
  for insert to anon
  with check (false);

-- update policy for authenticated: own decks only
create policy "decks_update_authenticated" on decks
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- update policy for anon: no access
create policy "decks_update_anon" on decks
  for update to anon
  using (false);

-- delete policy for authenticated: own decks only
create policy "decks_delete_authenticated" on decks
  for delete to authenticated
  using (user_id = auth.uid());

-- delete policy for anon: no access
create policy "decks_delete_anon" on decks
  for delete to anon
  using (false);

-- ============================================================================
-- RLS POLICIES FOR FLASHCARDS TABLE
-- ============================================================================

-- select policy for authenticated: own flashcards only
create policy "flashcards_select_authenticated" on flashcards
  for select to authenticated
  using (user_id = auth.uid());

-- select policy for anon: no access
create policy "flashcards_select_anon" on flashcards
  for select to anon
  using (false);

-- insert policy for authenticated: own flashcards only
create policy "flashcards_insert_authenticated" on flashcards
  for insert to authenticated
  with check (user_id = auth.uid());

-- insert policy for anon: no access
create policy "flashcards_insert_anon" on flashcards
  for insert to anon
  with check (false);

-- update policy for authenticated: own flashcards only
create policy "flashcards_update_authenticated" on flashcards
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- update policy for anon: no access
create policy "flashcards_update_anon" on flashcards
  for update to anon
  using (false);

-- delete policy for authenticated: own flashcards only
create policy "flashcards_delete_authenticated" on flashcards
  for delete to authenticated
  using (user_id = auth.uid());

-- delete policy for anon: no access
create policy "flashcards_delete_anon" on flashcards
  for delete to anon
  using (false);

-- ============================================================================
-- RLS POLICIES FOR CARD_DECKS TABLE
-- ============================================================================

-- select policy for authenticated: relations for own cards and decks only
create policy "card_decks_select_authenticated" on card_decks
  for select to authenticated
  using (
    exists (select 1 from flashcards where id = card_decks.card_id and user_id = auth.uid()) and
    exists (select 1 from decks where id = card_decks.deck_id and user_id = auth.uid())
  );

-- select policy for anon: no access
create policy "card_decks_select_anon" on card_decks
  for select to anon
  using (false);

-- insert policy for authenticated: own cards and decks only
create policy "card_decks_insert_authenticated" on card_decks
  for insert to authenticated
  with check (
    exists (select 1 from flashcards where id = card_decks.card_id and user_id = auth.uid()) and
    exists (select 1 from decks where id = card_decks.deck_id and user_id = auth.uid())
  );

-- insert policy for anon: no access
create policy "card_decks_insert_anon" on card_decks
  for insert to anon
  with check (false);

-- update policy for authenticated: no access (primary key should not change)
create policy "card_decks_update_authenticated" on card_decks
  for update to authenticated
  using (false);

-- update policy for anon: no access
create policy "card_decks_update_anon" on card_decks
  for update to anon
  using (false);

-- delete policy for authenticated: own relations only
create policy "card_decks_delete_authenticated" on card_decks
  for delete to authenticated
  using (
    exists (select 1 from flashcards where id = card_decks.card_id and user_id = auth.uid()) and
    exists (select 1 from decks where id = card_decks.deck_id and user_id = auth.uid())
  );

-- delete policy for anon: no access
create policy "card_decks_delete_anon" on card_decks
  for delete to anon
  using (false);

-- ============================================================================
-- RLS POLICIES FOR CARD_TAGS TABLE
-- ============================================================================

-- select policy for authenticated: relations for own cards only
create policy "card_tags_select_authenticated" on card_tags
  for select to authenticated
  using (
    exists (select 1 from flashcards where id = card_tags.card_id and user_id = auth.uid())
  );

-- select policy for anon: no access
create policy "card_tags_select_anon" on card_tags
  for select to anon
  using (false);

-- insert policy for authenticated: own cards only
create policy "card_tags_insert_authenticated" on card_tags
  for insert to authenticated
  with check (
    exists (select 1 from flashcards where id = card_tags.card_id and user_id = auth.uid())
  );

-- insert policy for anon: no access
create policy "card_tags_insert_anon" on card_tags
  for insert to anon
  with check (false);

-- update policy for authenticated: no access (primary key should not change)
create policy "card_tags_update_authenticated" on card_tags
  for update to authenticated
  using (false);

-- update policy for anon: no access
create policy "card_tags_update_anon" on card_tags
  for update to anon
  using (false);

-- delete policy for authenticated: own relations only
create policy "card_tags_delete_authenticated" on card_tags
  for delete to authenticated
  using (
    exists (select 1 from flashcards where id = card_tags.card_id and user_id = auth.uid())
  );

-- delete policy for anon: no access
create policy "card_tags_delete_anon" on card_tags
  for delete to anon
  using (false);

-- ============================================================================
-- RLS POLICIES FOR USER_DAILY_USAGE TABLE
-- ============================================================================

-- select policy for authenticated: own usage only
create policy "user_daily_usage_select_authenticated" on user_daily_usage
  for select to authenticated
  using (user_id = auth.uid());

-- select policy for anon: no access
create policy "user_daily_usage_select_anon" on user_daily_usage
  for select to anon
  using (false);

-- insert policy for authenticated: no direct access (use rpc function)
create policy "user_daily_usage_insert_authenticated" on user_daily_usage
  for insert to authenticated
  with check (false);

-- insert policy for anon: no access
create policy "user_daily_usage_insert_anon" on user_daily_usage
  for insert to anon
  with check (false);

-- update policy for authenticated: no direct access (use rpc function)
create policy "user_daily_usage_update_authenticated" on user_daily_usage
  for update to authenticated
  using (false);

-- update policy for anon: no access
create policy "user_daily_usage_update_anon" on user_daily_usage
  for update to anon
  using (false);

-- delete policy for authenticated: no access
create policy "user_daily_usage_delete_authenticated" on user_daily_usage
  for delete to authenticated
  using (false);

-- delete policy for anon: no access
create policy "user_daily_usage_delete_anon" on user_daily_usage
  for delete to anon
  using (false);

-- ============================================================================
-- RLS POLICIES FOR FLASHCARD_BACKUPS TABLE
-- ============================================================================

-- select policy for authenticated: own backups only
create policy "flashcard_backups_select_authenticated" on flashcard_backups
  for select to authenticated
  using (user_id = auth.uid());

-- select policy for anon: no access
create policy "flashcard_backups_select_anon" on flashcard_backups
  for select to anon
  using (false);

-- insert policy for authenticated: no direct access (use trigger)
create policy "flashcard_backups_insert_authenticated" on flashcard_backups
  for insert to authenticated
  with check (false);

-- insert policy for anon: no access
create policy "flashcard_backups_insert_anon" on flashcard_backups
  for insert to anon
  with check (false);

-- update policy for authenticated: no direct access (use trigger)
create policy "flashcard_backups_update_authenticated" on flashcard_backups
  for update to authenticated
  using (false);

-- update policy for anon: no access
create policy "flashcard_backups_update_anon" on flashcard_backups
  for update to anon
  using (false);

-- delete policy for authenticated: own backups only (for rollback)
create policy "flashcard_backups_delete_authenticated" on flashcard_backups
  for delete to authenticated
  using (user_id = auth.uid());

-- delete policy for anon: no access
create policy "flashcard_backups_delete_anon" on flashcard_backups
  for delete to anon
  using (false);

-- ============================================================================
-- RLS POLICIES FOR REVIEW_LOGS TABLE
-- ============================================================================

-- select policy for authenticated: own logs only
create policy "review_logs_select_authenticated" on review_logs
  for select to authenticated
  using (user_id = auth.uid());

-- select policy for anon: no access
create policy "review_logs_select_anon" on review_logs
  for select to anon
  using (false);

-- insert policy for authenticated: own logs only
create policy "review_logs_insert_authenticated" on review_logs
  for insert to authenticated
  with check (user_id = auth.uid());

-- insert policy for anon: no access
create policy "review_logs_insert_anon" on review_logs
  for insert to anon
  with check (false);

-- update policy for authenticated: no access (logs are immutable)
create policy "review_logs_update_authenticated" on review_logs
  for update to authenticated
  using (false);

-- update policy for anon: no access
create policy "review_logs_update_anon" on review_logs
  for update to anon
  using (false);

-- delete policy for authenticated: own logs only
create policy "review_logs_delete_authenticated" on review_logs
  for delete to authenticated
  using (user_id = auth.uid());

-- delete policy for anon: no access
create policy "review_logs_delete_anon" on review_logs
  for delete to anon
  using (false);

-- ============================================================================
-- RLS POLICIES FOR SYSTEM_SETTINGS TABLE
-- ============================================================================

-- select policy for authenticated: admin only
create policy "system_settings_select_authenticated" on system_settings
  for select to authenticated
  using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- select policy for anon: no access
create policy "system_settings_select_anon" on system_settings
  for select to anon
  using (false);

-- insert policy for authenticated: admin only
create policy "system_settings_insert_authenticated" on system_settings
  for insert to authenticated
  with check (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- insert policy for anon: no access
create policy "system_settings_insert_anon" on system_settings
  for insert to anon
  with check (false);

-- update policy for authenticated: admin only
create policy "system_settings_update_authenticated" on system_settings
  for update to authenticated
  using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  )
  with check (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- update policy for anon: no access
create policy "system_settings_update_anon" on system_settings
  for update to anon
  using (false);

-- delete policy for authenticated: admin only
create policy "system_settings_delete_authenticated" on system_settings
  for delete to authenticated
  using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- delete policy for anon: no access
create policy "system_settings_delete_anon" on system_settings
  for delete to anon
  using (false);
