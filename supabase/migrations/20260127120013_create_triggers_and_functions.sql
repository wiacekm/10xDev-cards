/*
 * Migration: Create Triggers and Functions
 * Purpose: Set up automatic updated_at management, flashcard backup system, and utility functions
 * Affected: profiles, system_settings, decks, flashcards, user_daily_usage tables + utility functions
 * Special considerations: Uses SECURITY DEFINER for functions that need elevated privileges
 */

-- function: backup flashcard before update (lazy rollback)
-- this function creates or updates a backup of the flashcard's front/back content
-- before any update, storing it for 24 hours to enable rollback
create or replace function backup_flashcard_before_update()
returns trigger as $$
begin
  -- only create backup if front or back content changed
  if old.front is distinct from new.front or old.back is distinct from new.back then
    insert into flashcard_backups (flashcard_id, user_id, front, back, valid_until)
    values (old.id, old.user_id, old.front, old.back, now() + interval '24 hours')
    on conflict (flashcard_id) 
    do update set
      front = excluded.front,
      back = excluded.back,
      valid_until = excluded.valid_until,
      created_at = now();
  end if;
  
  return new;
end;
$$ language plpgsql security definer;

-- trigger: backup flashcard before update
create trigger backup_flashcard_trigger
before update on flashcards
for each row
execute function backup_flashcard_before_update();

-- triggers: automatic updated_at timestamp management using moddatetime extension

-- trigger for profiles table
create trigger handle_profiles_updated_at
before update on profiles
for each row
execute function moddatetime(updated_at);

-- trigger for system_settings table
create trigger handle_system_settings_updated_at
before update on system_settings
for each row
execute function moddatetime(updated_at);

-- trigger for decks table
create trigger handle_decks_updated_at
before update on decks
for each row
execute function moddatetime(updated_at);

-- trigger for flashcards table
create trigger handle_flashcards_updated_at
before update on flashcards
for each row
execute function moddatetime(updated_at);

-- trigger for user_daily_usage table
create trigger handle_user_daily_usage_updated_at
before update on user_daily_usage
for each row
execute function moddatetime(updated_at);

-- function: increment daily usage
-- secure rpc function to increment user's daily resource usage
-- uses security definer to prevent client-side manipulation
create or replace function increment_daily_usage(
  p_user_id uuid,
  p_token_count integer default 0,
  p_generation_count integer default 0
)
returns void
security definer
set search_path = public
as $$
begin
  -- validate input parameters
  if p_token_count < 0 or p_generation_count < 0 then
    raise exception 'Token count and generation count must be non-negative';
  end if;
  
  -- upsert daily usage: insert new row or update existing one
  insert into user_daily_usage (user_id, date, token_count, generation_count)
  values (p_user_id, current_date, p_token_count, p_generation_count)
  on conflict (user_id, date)
  do update set
    token_count = user_daily_usage.token_count + excluded.token_count,
    generation_count = user_daily_usage.generation_count + excluded.generation_count,
    updated_at = now();
end;
$$ language plpgsql;

comment on function increment_daily_usage is 'Bezpieczna funkcja do inkrementacji dziennego zużycia zasobów użytkownika. Używa SECURITY DEFINER aby zapobiec manipulacji przez klienta.';

-- function: cleanup expired backups
-- removes flashcard backups that have exceeded the 24-hour retention period
-- should be called periodically by a cron job or scheduled function
create or replace function cleanup_expired_backups()
returns integer
security definer
set search_path = public
as $$
declare
  deleted_count integer;
begin
  -- delete backups where valid_until has passed
  delete from flashcard_backups 
  where valid_until < now();
  
  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$ language plpgsql;

comment on function cleanup_expired_backups is 'Usuwa wygasłe backupy fiszek (starsze niż 24h). Powinna być wywoływana okresowo przez cron job lub scheduled function.';
