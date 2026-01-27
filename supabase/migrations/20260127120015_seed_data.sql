/*
 * Migration: Seed Initial Data
 * Purpose: Insert default system settings and tags for initial setup
 * Affected: system_settings, tags tables
 * Special considerations: Optional - can be skipped if data will be added manually
 */

-- insert default system settings
-- these settings define the initial limits and configurations for the application
insert into system_settings (key, value, description) values
  ('daily_token_limit_per_user', '{"limit": 100000}', 'Dzienny limit tokenów AI na użytkownika'),
  ('daily_generation_limit_per_user', '{"limit": 50}', 'Dzienny limit generacji fiszek na użytkownika'),
  ('allowed_ai_models', '{"models": ["gpt-4", "gpt-3.5-turbo"]}', 'Dozwolone modele AI');

-- insert default tags
-- these are common categories that users can assign to their flashcards
insert into tags (name, is_active) values
  ('programming', true),
  ('mathematics', true),
  ('language', true),
  ('science', true),
  ('history', true),
  ('general', true);
