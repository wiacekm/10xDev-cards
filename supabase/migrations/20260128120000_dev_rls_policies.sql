/*
 * Migration: Development RLS Policies
 * Purpose: Temporary permissive policies for development without full auth
 * Affected: tags, flashcards, card_tags tables
 * 
 * WARNING: These policies are for DEVELOPMENT ONLY!
 * Remove or replace with proper auth-based policies before production.
 */

-- ============================================================================
-- DROP RESTRICTIVE ANON POLICIES FOR DEVELOPMENT
-- ============================================================================

-- Drop restrictive anon policies for tags
DROP POLICY IF EXISTS "tags_select_anon" ON tags;
DROP POLICY IF EXISTS "tags_insert_anon" ON tags;
DROP POLICY IF EXISTS "tags_update_anon" ON tags;
DROP POLICY IF EXISTS "tags_delete_anon" ON tags;

-- ============================================================================
-- CREATE PERMISSIVE ANON POLICIES FOR TAGS (DEVELOPMENT)
-- ============================================================================

-- select policy for anon: allow read access to active tags
CREATE POLICY "tags_select_anon" ON tags
  FOR SELECT TO anon
  USING (is_active = true);

-- insert policy for anon: allow insert (dev only)
CREATE POLICY "tags_insert_anon" ON tags
  FOR INSERT TO anon
  WITH CHECK (true);

-- update policy for anon: allow update (dev only)
CREATE POLICY "tags_update_anon" ON tags
  FOR UPDATE TO anon
  USING (true)
  WITH CHECK (true);

-- delete policy for anon: allow delete (dev only)
CREATE POLICY "tags_delete_anon" ON tags
  FOR DELETE TO anon
  USING (true);
