# Database Schema Plan - 10xCards

Ten dokument opisuje schemat bazy danych PostgreSQL dla aplikacji 10xCards, oparty na wymaganiach PRD oraz decyzjach z sesji planowania. Baza danych będzie hostowana na Supabase.

## 1. Konwencje i Typy Danych

*   **Identyfikatory:** UUID v4 dla wszystkich kluczy głównych (poza tabelami słownikowymi gdzie może być tekst/int, ale tutaj używamy UUID dla spójności).
*   **Czas:** `TIMESTAMPTZ` (UTC) dla wszystkich pól czasowych.
*   **JSONB:** Używany dla elastycznych metadanych (`source_metadata`).
*   **Enums:** Zdefiniowane jako typy bazodanowe lub sprawdzane w kodzie aplikacji (preferowane typy bazodanowe dla spójności danych).

### Typy niestandardowe (Enums)

```sql
CREATE TYPE user_role AS ENUM ('user', 'admin');
CREATE TYPE card_state AS ENUM ('new', 'learning', 'review', 'relearning');
CREATE TYPE review_rating AS ENUM ('manual', 'again', 'hard', 'good', 'easy');
```

### Rozszerzenia PostgreSQL (Extensions)

Wymagane rozszerzenia, które muszą być włączone przed utworzeniem tabel:

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "moddatetime";
```

## 2. Kolejność Migracji

Migracje muszą być wykonywane w następującej kolejności:

1. **Extensions** - Włączenie rozszerzeń PostgreSQL
2. **Custom Types** - Utworzenie typów ENUM
3. **Base Tables** - Tabele bazowe (`profiles`, `system_settings`, `tags`)
4. **Dependent Tables** - Tabele zależne (`decks`, `flashcards`)
5. **Junction Tables** - Tabele łączące (`card_decks`, `card_tags`)
6. **Supporting Tables** - Tabele wspierające (`user_daily_usage`, `flashcard_backups`, `review_logs`)
7. **Indexes** - Utworzenie indeksów
8. **Triggers** - Utworzenie triggerów i funkcji
9. **RLS Policies** - Włączenie RLS i utworzenie polityk bezpieczeństwa
10. **Seed Data** - Dane początkowe (opcjonalnie)

## 3. Tabele

### 3.0 `users`
Ta tabela jest zarządzana przez Supabase Auth. Nie wymaga migracji.

### 3.1. `profiles`
Rozszerzenie tabeli `auth.users` z Supabase. Przechowuje informacje o roli użytkownika i ustawieniach.

| Kolumna | Typ | Constraints | Default | Opis |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, **NOT NULL**, FK → `auth.users.id` | - | Relacja 1:1. `ON DELETE CASCADE` |
| `role` | `user_role` | **NOT NULL** | `'user'` | Rola użytkownika |
| `preferences` | `JSONB` | **NOT NULL** | `'{}'::jsonb` | Ustawienia UI, język, etc. |
| `created_at` | `TIMESTAMPTZ` | **NOT NULL** | `now()` | Data utworzenia profilu |
| `updated_at` | `TIMESTAMPTZ` | **NOT NULL** | `now()` | Data ostatniej aktualizacji |

**Komentarze:**
```sql
COMMENT ON TABLE profiles IS 'Rozszerzenie auth.users z dodatkowymi informacjami o profilu użytkownika';
COMMENT ON COLUMN profiles.preferences IS 'JSONB z ustawieniami użytkownika: {"language": "en", "theme": "dark"}';
```

**Trigger:**
- `moddatetime(updated_at)` - automatyczna aktualizacja `updated_at`

### 3.2. `system_settings`
Globalna konfiguracja systemu zarządzana przez administratora (np. limity tokenów, dozwolone modele).

| Kolumna | Typ | Constraints | Default | Opis |
| :--- | :--- | :--- | :--- | :--- |
| `key` | `TEXT` | **PK**, **NOT NULL**, **UNIQUE** | - | Klucz ustawienia (np. `daily_token_limit_per_user`) |
| `value` | `JSONB` | **NOT NULL** | - | Wartość ustawienia |
| `description` | `TEXT` | NULL | NULL | Opis dla admina |
| `updated_at` | `TIMESTAMPTZ` | **NOT NULL** | `now()` | Data ostatniej zmiany |

**Komentarze:**
```sql
COMMENT ON TABLE system_settings IS 'Globalne ustawienia systemu zarządzane przez administratora';
COMMENT ON COLUMN system_settings.value IS 'JSONB z wartością ustawienia, struktura zależy od klucza';
```

**Trigger:**
- `moddatetime(updated_at)` - automatyczna aktualizacja `updated_at`

### 3.3. `tags`
Globalna lista tagów zarządzana przez administratora.

| Kolumna | Typ | Constraints | Default | Opis |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, **NOT NULL** | `gen_random_uuid()` | Unikalny identyfikator tagu |
| `name` | `TEXT` | **NOT NULL**, **UNIQUE** | - | Unikalna nazwa tagu |
| `is_active` | `BOOLEAN` | **NOT NULL** | `true` | Czy tag jest dostępny do wyboru |
| `created_at` | `TIMESTAMPTZ` | **NOT NULL** | `now()` | Data utworzenia |

**Komentarze:**
```sql
COMMENT ON TABLE tags IS 'Globalna lista tagów dostępnych w systemie, zarządzana przez administratora';
```

### 3.4. `decks`
Manualne talie tworzone przez użytkowników.

| Kolumna | Typ | Constraints | Default | Opis |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, **NOT NULL** | `gen_random_uuid()` | Unikalny identyfikator talii |
| `user_id` | `UUID` | **NOT NULL**, FK → `profiles.id` | - | Właściciel talii. `ON DELETE CASCADE` |
| `name` | `TEXT` | **NOT NULL** | - | Nazwa talii |
| `description` | `TEXT` | NULL | NULL | Opcjonalny opis |
| `is_archived` | `BOOLEAN` | **NOT NULL** | `false` | Soft delete |
| `created_at` | `TIMESTAMPTZ` | **NOT NULL** | `now()` | Data utworzenia |
| `updated_at` | `TIMESTAMPTZ` | **NOT NULL** | `now()` | Data ostatniej aktualizacji |

**Komentarze:**
```sql
COMMENT ON TABLE decks IS 'Manualne talie fiszek tworzone przez użytkowników';
```

**Trigger:**
- `moddatetime(updated_at)` - automatyczna aktualizacja `updated_at`

### 3.5. `flashcards`
Główna tabela z fiszkami. Zawiera treść oraz stan algorytmu FSRS.

| Kolumna | Typ | Constraints | Default | Opis |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, **NOT NULL** | `gen_random_uuid()` | Unikalny identyfikator fiszki |
| `user_id` | `UUID` | **NOT NULL**, FK → `profiles.id` | - | Właściciel fiszki. `ON DELETE CASCADE` |
| `front` | `TEXT` | **NOT NULL** | - | Treść przodu karty (Markdown) |
| `back` | `TEXT` | **NOT NULL** | - | Treść tyłu karty (Markdown) |
| `generation_batch_id` | `UUID` | NULL | NULL | Opcjonalne ID grupy generacji |
| `source_metadata` | `JSONB` | NULL | NULL | Metadane źródłowe (excerpt, offsets) |
| `is_archived` | `BOOLEAN` | **NOT NULL** | `false` | Soft delete |
| **FSRS State** | | | | |
| `stability` | `REAL` | **NOT NULL**, CHECK `>= 0` | `0` | FSRS stability |
| `difficulty` | `REAL` | **NOT NULL**, CHECK `>= 0` | `0` | FSRS difficulty |
| `state` | `card_state` | **NOT NULL** | `'new'` | Stan nauki |
| `reps` | `INTEGER` | **NOT NULL**, CHECK `>= 0` | `0` | Liczba powtórek |
| `lapses` | `INTEGER` | **NOT NULL**, CHECK `>= 0` | `0` | Liczba pomyłek |
| `due` | `TIMESTAMPTZ` | NULL | NULL | Data następnej powtórki (NULL dla nowych) |
| `last_review` | `TIMESTAMPTZ` | NULL | NULL | Data ostatniej powtórki |
| **Audit** | | | | |
| `created_at` | `TIMESTAMPTZ` | **NOT NULL** | `now()` | Data utworzenia |
| `updated_at` | `TIMESTAMPTZ` | **NOT NULL** | `now()` | Data ostatniej aktualizacji |

**Komentarze:**
```sql
COMMENT ON TABLE flashcards IS 'Główna tabela z fiszkami zawierająca treść oraz stan algorytmu FSRS';
COMMENT ON COLUMN flashcards.source_metadata IS 'JSONB z metadanymi źródłowymi: {"excerpt": "...", "offsets": {"start": 0, "end": 100}}';
COMMENT ON COLUMN flashcards.stability IS 'FSRS: stabilność karty (dni do następnej powtórki)';
COMMENT ON COLUMN flashcards.difficulty IS 'FSRS: trudność karty (0-1)';
```

**Constraints:**
```sql
ALTER TABLE flashcards ADD CONSTRAINT flashcards_stability_check CHECK (stability >= 0);
ALTER TABLE flashcards ADD CONSTRAINT flashcards_difficulty_check CHECK (difficulty >= 0);
ALTER TABLE flashcards ADD CONSTRAINT flashcards_reps_check CHECK (reps >= 0);
ALTER TABLE flashcards ADD CONSTRAINT flashcards_lapses_check CHECK (lapses >= 0);
```

**Trigger:**
- `moddatetime(updated_at)` - automatyczna aktualizacja `updated_at`
- `backup_flashcard_before_update()` - backup przed aktualizacją (patrz sekcja Triggers)

### 3.6. `card_decks`
Tabela łącząca (Pivot) dla relacji Many-to-Many między fiszkami a taliami manualnymi.

| Kolumna | Typ | Constraints | Default | Opis |
| :--- | :--- | :--- | :--- | :--- |
| `card_id` | `UUID` | **PK**, **NOT NULL**, FK → `flashcards.id` | - | `ON DELETE CASCADE` |
| `deck_id` | `UUID` | **PK**, **NOT NULL**, FK → `decks.id` | - | `ON DELETE CASCADE` |
| `created_at` | `TIMESTAMPTZ` | **NOT NULL** | `now()` | Data utworzenia relacji |

**Komentarze:**
```sql
COMMENT ON TABLE card_decks IS 'Tabela łącząca fiszki z taliami (relacja Many-to-Many)';
```

### 3.7. `card_tags`
Tabela łącząca (Pivot) dla relacji Many-to-Many między fiszkami a tagami.

| Kolumna | Typ | Constraints | Default | Opis |
| :--- | :--- | :--- | :--- | :--- |
| `card_id` | `UUID` | **PK**, **NOT NULL**, FK → `flashcards.id` | - | `ON DELETE CASCADE` |
| `tag_id` | `UUID` | **PK**, **NOT NULL**, FK → `tags.id` | - | `ON DELETE CASCADE` |

**Komentarze:**
```sql
COMMENT ON TABLE card_tags IS 'Tabela łącząca fiszki z tagami (relacja Many-to-Many)';
```

### 3.8. `user_daily_usage`
Śledzenie limitów użytkownika (tokeny AI, liczba generacji) w cyklu dziennym.

| Kolumna | Typ | Constraints | Default | Opis |
| :--- | :--- | :--- | :--- | :--- |
| `user_id` | `UUID` | **PK**, **NOT NULL**, FK → `profiles.id` | - | `ON DELETE CASCADE` |
| `date` | `DATE` | **PK**, **NOT NULL** | - | Data (UTC) |
| `token_count` | `INTEGER` | **NOT NULL**, CHECK `>= 0` | `0` | Zużyte tokeny AI w danym dniu |
| `generation_count` | `INTEGER` | **NOT NULL**, CHECK `>= 0` | `0` | Liczba uruchomionych procesów generacji |
| `updated_at` | `TIMESTAMPTZ` | **NOT NULL** | `now()` | Data ostatniej aktualizacji |

**Komentarze:**
```sql
COMMENT ON TABLE user_daily_usage IS 'Śledzenie dziennego zużycia zasobów przez użytkownika (tokeny AI, generacje)';
```

**Constraints:**
```sql
ALTER TABLE user_daily_usage ADD CONSTRAINT user_daily_usage_token_count_check CHECK (token_count >= 0);
ALTER TABLE user_daily_usage ADD CONSTRAINT user_daily_usage_generation_count_check CHECK (generation_count >= 0);
```

**Trigger:**
- `moddatetime(updated_at)` - automatyczna aktualizacja `updated_at`

### 3.9. `flashcard_backups`
Tabela realizująca "Lazy Rollback". Przechowuje dokładnie jedną (poprzednią) wersję fiszki.

| Kolumna | Typ | Constraints | Default | Opis |
| :--- | :--- | :--- | :--- | :--- |
| `flashcard_id` | `UUID` | **PK**, **NOT NULL**, **UNIQUE**, FK → `flashcards.id` | - | Relacja 1:1. `ON DELETE CASCADE` |
| `user_id` | `UUID` | **NOT NULL**, FK → `profiles.id` | - | Dla uproszczenia RLS. `ON DELETE CASCADE` |
| `front` | `TEXT` | **NOT NULL** | - | Poprzednia treść frontu |
| `back` | `TEXT` | **NOT NULL** | - | Poprzednia treść tyłu |
| `valid_until` | `TIMESTAMPTZ` | **NOT NULL** | - | Data wygaśnięcia backupu (24h od utworzenia) |
| `created_at` | `TIMESTAMPTZ` | **NOT NULL** | `now()` | Data utworzenia backupu |

**Komentarze:**
```sql
COMMENT ON TABLE flashcard_backups IS 'Backup poprzedniej wersji fiszki dla funkcji Lazy Rollback (ważny 24h)';
```

**Unique Constraint:**
```sql
ALTER TABLE flashcard_backups ADD CONSTRAINT flashcard_backups_flashcard_id_unique UNIQUE (flashcard_id);
```

### 3.10. `review_logs`
Historia powtórek. Służy do analityki oraz debugowania poprawności FSRS (snapshot stanu).

| Kolumna | Typ | Constraints | Default | Opis |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, **NOT NULL** | `gen_random_uuid()` | Unikalny identyfikator logu |
| `user_id` | `UUID` | **NOT NULL**, FK → `profiles.id` | - | `ON DELETE CASCADE` |
| `card_id` | `UUID` | NULL, FK → `flashcards.id` | NULL | `ON DELETE SET NULL` (jeśli fiszka usunięta, log zostaje) |
| `rating` | `review_rating` | **NOT NULL** | - | Ocena użytkownika |
| `state_before` | `JSONB` | **NOT NULL** | - | Snapshot FSRS przed oceną |
| `state_after` | `JSONB` | **NOT NULL** | - | Snapshot FSRS po ocenie |
| `review_duration` | `INTEGER` | NULL | NULL | Czas spędzony na karcie (ms) |
| `created_at` | `TIMESTAMPTZ` | **NOT NULL** | `now()` | Data wykonania powtórki |

**Komentarze:**
```sql
COMMENT ON TABLE review_logs IS 'Historia powtórek fiszek dla analityki i debugowania algorytmu FSRS';
COMMENT ON COLUMN review_logs.state_before IS 'JSONB z snapshotem stanu FSRS przed oceną: {"stability": 1.5, "difficulty": 0.3, "state": "review", "reps": 5, "lapses": 0}';
COMMENT ON COLUMN review_logs.state_after IS 'JSONB z snapshotem stanu FSRS po ocenie: {"stability": 2.1, "difficulty": 0.25, "state": "review", "reps": 6, "lapses": 0}';
```

## 4. Relacje

1.  **Users -> Profiles**: 1:1 (przez `id`). `ON DELETE CASCADE`
2.  **Users -> Flashcards**: 1:N. `ON DELETE CASCADE`
3.  **Users -> Decks**: 1:N. `ON DELETE CASCADE`
4.  **Flashcards <-> Decks**: M:N (przez `card_decks`). `ON DELETE CASCADE` na obu FK
5.  **Flashcards <-> Tags**: M:N (przez `card_tags`). `ON DELETE CASCADE` na obu FK
6.  **Flashcards -> Backups**: 1:1 (technicznie 1:0..1). `ON DELETE CASCADE`
7.  **Users -> Daily Usage**: 1:N (jeden wiersz na dzień). `ON DELETE CASCADE`
8.  **Users -> Review Logs**: 1:N. `ON DELETE CASCADE`
9.  **Flashcards -> Review Logs**: 1:N. `ON DELETE SET NULL`

## 5. Indeksy (Wydajność)

### 5.1. Indeksy dla tabeli `flashcards`

```sql
-- Kluczowy indeks dla pobierania kart do nauki
CREATE INDEX idx_flashcards_user_due ON flashcards(user_id, due) 
WHERE due IS NOT NULL AND is_archived = false;

-- Indeks dla wyświetlania wyników ostatniej generacji
CREATE INDEX idx_flashcards_batch ON flashcards(generation_batch_id) 
WHERE generation_batch_id IS NOT NULL;

-- Indeks dla listowania kart użytkownika (z filtrem archiwum)
CREATE INDEX idx_flashcards_user_archived ON flashcards(user_id, is_archived, created_at DESC);
```

### 5.2. Indeksy dla tabeli `card_tags`

```sql
-- Indeks dla filtrowania kart w taliach dynamicznych
CREATE INDEX idx_card_tags_tag ON card_tags(tag_id);

-- Indeks dla znajdowania tagów karty
CREATE INDEX idx_card_tags_card ON card_tags(card_id);
```

### 5.3. Indeksy dla tabeli `card_decks`

```sql
-- Indeks dla znajdowania kart w talii
CREATE INDEX idx_card_decks_deck ON card_decks(deck_id);

-- Indeks dla znajdowania talii karty
CREATE INDEX idx_card_decks_card ON card_decks(card_id);
```

### 5.4. Indeksy dla tabeli `user_daily_usage`

```sql
-- Indeks dla szybkiego sprawdzania limitów (PK już zapewnia unikalność)
-- Dodatkowy indeks może nie być potrzebny, ale dla czytelności:
CREATE INDEX idx_usage_user_date ON user_daily_usage(user_id, date DESC);
```

### 5.5. Indeksy dla tabeli `decks`

```sql
-- Indeks dla listowania talii użytkownika
CREATE INDEX idx_decks_user ON decks(user_id, is_archived, created_at DESC);
```

### 5.6. Indeksy dla tabeli `review_logs`

```sql
-- Indeks dla analityki powtórek użytkownika
CREATE INDEX idx_review_logs_user ON review_logs(user_id, created_at DESC);

-- Indeks dla analityki powtórek karty
CREATE INDEX idx_review_logs_card ON review_logs(card_id, created_at DESC) 
WHERE card_id IS NOT NULL;
```

### 5.7. Indeksy dla tabeli `flashcard_backups`

```sql
-- Indeks dla czyszczenia wygasłych backupów
CREATE INDEX idx_flashcard_backups_valid_until ON flashcard_backups(valid_until) 
WHERE valid_until < NOW();
```

## 6. Triggers i Funkcje

### 6.1. Trigger: Lazy Rollback dla `flashcards`

Funkcja triggera kopiująca poprzednią wersję fiszki przed aktualizacją:

```sql
CREATE OR REPLACE FUNCTION backup_flashcard_before_update()
RETURNS TRIGGER AS $$
BEGIN
  -- Kopiuj stare wartości front i back tylko jeśli się zmieniły
  IF OLD.front IS DISTINCT FROM NEW.front OR OLD.back IS DISTINCT FROM NEW.back THEN
    INSERT INTO flashcard_backups (flashcard_id, user_id, front, back, valid_until)
    VALUES (OLD.id, OLD.user_id, OLD.front, OLD.back, NOW() + INTERVAL '24 hours')
    ON CONFLICT (flashcard_id) 
    DO UPDATE SET
      front = EXCLUDED.front,
      back = EXCLUDED.back,
      valid_until = EXCLUDED.valid_until,
      created_at = NOW();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Utworzenie triggera
CREATE TRIGGER backup_flashcard_trigger
BEFORE UPDATE ON flashcards
FOR EACH ROW
EXECUTE FUNCTION backup_flashcard_before_update();
```

### 6.2. Trigger: Automatyczna aktualizacja `updated_at`

Dla wszystkich tabel z kolumną `updated_at`:

```sql
-- profiles
CREATE TRIGGER handle_profiles_updated_at
BEFORE UPDATE ON profiles
FOR EACH ROW
EXECUTE FUNCTION moddatetime(updated_at);

-- system_settings
CREATE TRIGGER handle_system_settings_updated_at
BEFORE UPDATE ON system_settings
FOR EACH ROW
EXECUTE FUNCTION moddatetime(updated_at);

-- decks
CREATE TRIGGER handle_decks_updated_at
BEFORE UPDATE ON decks
FOR EACH ROW
EXECUTE FUNCTION moddatetime(updated_at);

-- flashcards
CREATE TRIGGER handle_flashcards_updated_at
BEFORE UPDATE ON flashcards
FOR EACH ROW
EXECUTE FUNCTION moddatetime(updated_at);

-- user_daily_usage
CREATE TRIGGER handle_user_daily_usage_updated_at
BEFORE UPDATE ON user_daily_usage
FOR EACH ROW
EXECUTE FUNCTION moddatetime(updated_at);
```

### 6.3. Funkcja: Inkrementacja dziennego zużycia

Bezpieczna funkcja RPC do inkrementacji dziennego zużycia zasobów:

```sql
CREATE OR REPLACE FUNCTION increment_daily_usage(
  p_user_id UUID,
  p_token_count INTEGER DEFAULT 0,
  p_generation_count INTEGER DEFAULT 0
)
RETURNS void
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Walidacja parametrów
  IF p_token_count < 0 OR p_generation_count < 0 THEN
    RAISE EXCEPTION 'Token count and generation count must be non-negative';
  END IF;
  
  -- Upsert dziennego zużycia
  INSERT INTO user_daily_usage (user_id, date, token_count, generation_count)
  VALUES (p_user_id, CURRENT_DATE, p_token_count, p_generation_count)
  ON CONFLICT (user_id, date)
  DO UPDATE SET
    token_count = user_daily_usage.token_count + EXCLUDED.token_count,
    generation_count = user_daily_usage.generation_count + EXCLUDED.generation_count,
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql;
```

**Komentarze:**
```sql
COMMENT ON FUNCTION increment_daily_usage IS 'Bezpieczna funkcja do inkrementacji dziennego zużycia zasobów użytkownika. Używa SECURITY DEFINER aby zapobiec manipulacji przez klienta.';
```

### 6.4. Funkcja: Czyszczenie wygasłych backupów

Funkcja do usuwania wygasłych backupów fiszek:

```sql
CREATE OR REPLACE FUNCTION cleanup_expired_backups()
RETURNS INTEGER
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM flashcard_backups 
  WHERE valid_until < NOW();
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;
```

**Komentarze:**
```sql
COMMENT ON FUNCTION cleanup_expired_backups IS 'Usuwa wygasłe backupy fiszek (starsze niż 24h). Powinna być wywoływana okresowo przez cron job lub scheduled function.';
```

**Uwaga:** W Supabase można skonfigurować pg_cron do automatycznego wywoływania tej funkcji:

```sql
-- Przykład konfiguracji pg_cron (wymaga włączenia rozszerzenia)
SELECT cron.schedule(
  'cleanup-expired-backups',
  '0 2 * * *', -- Codziennie o 2:00 UTC
  $$SELECT cleanup_expired_backups();$$
);
```

## 7. Row Level Security (RLS)

Domyślnie włączamy RLS na wszystkich tabelach. Polityki są tworzone osobno dla każdej operacji (SELECT, INSERT, UPDATE, DELETE) i dla każdej roli (anon, authenticated), nawet jeśli funkcjonalność jest identyczna.

### 7.1. Polityki dla tabeli `profiles`

```sql
-- Włączenie RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- SELECT dla authenticated: użytkownik widzi swój profil, admin widzi wszystkie
CREATE POLICY "profiles_select_authenticated" ON profiles
  FOR SELECT TO authenticated
  USING (
    id = auth.uid() OR 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- SELECT dla anon: brak dostępu
CREATE POLICY "profiles_select_anon" ON profiles
  FOR SELECT TO anon
  USING (false);

-- INSERT dla authenticated: tylko własny profil przy rejestracji
CREATE POLICY "profiles_insert_authenticated" ON profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

-- INSERT dla anon: brak dostępu
CREATE POLICY "profiles_insert_anon" ON profiles
  FOR INSERT TO anon
  WITH CHECK (false);

-- UPDATE dla authenticated: użytkownik może edytować preferences, admin może edytować role
CREATE POLICY "profiles_update_authenticated" ON profiles
  FOR UPDATE TO authenticated
  USING (
    id = auth.uid() OR 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  )
  WITH CHECK (
    id = auth.uid() OR 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- UPDATE dla anon: brak dostępu
CREATE POLICY "profiles_update_anon" ON profiles
  FOR UPDATE TO anon
  USING (false);

-- DELETE: brak dostępu (usuwanie przez auth.users)
CREATE POLICY "profiles_delete_authenticated" ON profiles
  FOR DELETE TO authenticated
  USING (false);

CREATE POLICY "profiles_delete_anon" ON profiles
  FOR DELETE TO anon
  USING (false);
```

### 7.2. Polityki dla tabeli `tags`

```sql
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;

-- SELECT dla authenticated: publiczne dla zalogowanych
CREATE POLICY "tags_select_authenticated" ON tags
  FOR SELECT TO authenticated
  USING (is_active = true);

-- SELECT dla anon: brak dostępu
CREATE POLICY "tags_select_anon" ON tags
  FOR SELECT TO anon
  USING (false);

-- INSERT/UPDATE/DELETE tylko dla adminów
CREATE POLICY "tags_insert_authenticated" ON tags
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "tags_insert_anon" ON tags
  FOR INSERT TO anon
  WITH CHECK (false);

CREATE POLICY "tags_update_authenticated" ON tags
  FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "tags_update_anon" ON tags
  FOR UPDATE TO anon
  USING (false);

CREATE POLICY "tags_delete_authenticated" ON tags
  FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "tags_delete_anon" ON tags
  FOR DELETE TO anon
  USING (false);
```

### 7.3. Polityki dla tabeli `decks`

```sql
ALTER TABLE decks ENABLE ROW LEVEL SECURITY;

-- SELECT: tylko własne talie
CREATE POLICY "decks_select_authenticated" ON decks
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "decks_select_anon" ON decks
  FOR SELECT TO anon
  USING (false);

-- INSERT: tylko własne talie
CREATE POLICY "decks_insert_authenticated" ON decks
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "decks_insert_anon" ON decks
  FOR INSERT TO anon
  WITH CHECK (false);

-- UPDATE: tylko własne talie
CREATE POLICY "decks_update_authenticated" ON decks
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "decks_update_anon" ON decks
  FOR UPDATE TO anon
  USING (false);

-- DELETE: tylko własne talie
CREATE POLICY "decks_delete_authenticated" ON decks
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "decks_delete_anon" ON decks
  FOR DELETE TO anon
  USING (false);
```

### 7.4. Polityki dla tabeli `flashcards`

```sql
ALTER TABLE flashcards ENABLE ROW LEVEL SECURITY;

-- SELECT: tylko własne fiszki
CREATE POLICY "flashcards_select_authenticated" ON flashcards
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "flashcards_select_anon" ON flashcards
  FOR SELECT TO anon
  USING (false);

-- INSERT: tylko własne fiszki
CREATE POLICY "flashcards_insert_authenticated" ON flashcards
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "flashcards_insert_anon" ON flashcards
  FOR INSERT TO anon
  WITH CHECK (false);

-- UPDATE: tylko własne fiszki
CREATE POLICY "flashcards_update_authenticated" ON flashcards
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "flashcards_update_anon" ON flashcards
  FOR UPDATE TO anon
  USING (false);

-- DELETE: tylko własne fiszki
CREATE POLICY "flashcards_delete_authenticated" ON flashcards
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "flashcards_delete_anon" ON flashcards
  FOR DELETE TO anon
  USING (false);
```

### 7.5. Polityki dla tabeli `card_decks`

```sql
ALTER TABLE card_decks ENABLE ROW LEVEL SECURITY;

-- SELECT: tylko relacje dla własnych fiszek i talii
CREATE POLICY "card_decks_select_authenticated" ON card_decks
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM flashcards WHERE id = card_decks.card_id AND user_id = auth.uid()) AND
    EXISTS (SELECT 1 FROM decks WHERE id = card_decks.deck_id AND user_id = auth.uid())
  );

CREATE POLICY "card_decks_select_anon" ON card_decks
  FOR SELECT TO anon
  USING (false);

-- INSERT: tylko dla własnych fiszek i talii
CREATE POLICY "card_decks_insert_authenticated" ON card_decks
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM flashcards WHERE id = card_decks.card_id AND user_id = auth.uid()) AND
    EXISTS (SELECT 1 FROM decks WHERE id = card_decks.deck_id AND user_id = auth.uid())
  );

CREATE POLICY "card_decks_insert_anon" ON card_decks
  FOR INSERT TO anon
  WITH CHECK (false);

-- UPDATE: brak (PK nie powinien się zmieniać)
CREATE POLICY "card_decks_update_authenticated" ON card_decks
  FOR UPDATE TO authenticated
  USING (false);

CREATE POLICY "card_decks_update_anon" ON card_decks
  FOR UPDATE TO anon
  USING (false);

-- DELETE: tylko dla własnych relacji
CREATE POLICY "card_decks_delete_authenticated" ON card_decks
  FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM flashcards WHERE id = card_decks.card_id AND user_id = auth.uid()) AND
    EXISTS (SELECT 1 FROM decks WHERE id = card_decks.deck_id AND user_id = auth.uid())
  );

CREATE POLICY "card_decks_delete_anon" ON card_decks
  FOR DELETE TO anon
  USING (false);
```

### 7.6. Polityki dla tabeli `card_tags`

```sql
ALTER TABLE card_tags ENABLE ROW LEVEL SECURITY;

-- SELECT: tylko relacje dla własnych fiszek
CREATE POLICY "card_tags_select_authenticated" ON card_tags
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM flashcards WHERE id = card_tags.card_id AND user_id = auth.uid())
  );

CREATE POLICY "card_tags_select_anon" ON card_tags
  FOR SELECT TO anon
  USING (false);

-- INSERT: tylko dla własnych fiszek
CREATE POLICY "card_tags_insert_authenticated" ON card_tags
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM flashcards WHERE id = card_tags.card_id AND user_id = auth.uid())
  );

CREATE POLICY "card_tags_insert_anon" ON card_tags
  FOR INSERT TO anon
  WITH CHECK (false);

-- UPDATE: brak (PK nie powinien się zmieniać)
CREATE POLICY "card_tags_update_authenticated" ON card_tags
  FOR UPDATE TO authenticated
  USING (false);

CREATE POLICY "card_tags_update_anon" ON card_tags
  FOR UPDATE TO anon
  USING (false);

-- DELETE: tylko dla własnych relacji
CREATE POLICY "card_tags_delete_authenticated" ON card_tags
  FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM flashcards WHERE id = card_tags.card_id AND user_id = auth.uid())
  );

CREATE POLICY "card_tags_delete_anon" ON card_tags
  FOR DELETE TO anon
  USING (false);
```

### 7.7. Polityki dla tabeli `user_daily_usage`

```sql
ALTER TABLE user_daily_usage ENABLE ROW LEVEL SECURITY;

-- SELECT: tylko własne zużycie
CREATE POLICY "user_daily_usage_select_authenticated" ON user_daily_usage
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "user_daily_usage_select_anon" ON user_daily_usage
  FOR SELECT TO anon
  USING (false);

-- INSERT: tylko przez funkcję RPC (SECURITY DEFINER)
CREATE POLICY "user_daily_usage_insert_authenticated" ON user_daily_usage
  FOR INSERT TO authenticated
  WITH CHECK (false); -- Tylko przez funkcję increment_daily_usage

CREATE POLICY "user_daily_usage_insert_anon" ON user_daily_usage
  FOR INSERT TO anon
  WITH CHECK (false);

-- UPDATE: tylko przez funkcję RPC (SECURITY DEFINER)
CREATE POLICY "user_daily_usage_update_authenticated" ON user_daily_usage
  FOR UPDATE TO authenticated
  USING (false); -- Tylko przez funkcję increment_daily_usage

CREATE POLICY "user_daily_usage_update_anon" ON user_daily_usage
  FOR UPDATE TO anon
  USING (false);

-- DELETE: brak dostępu
CREATE POLICY "user_daily_usage_delete_authenticated" ON user_daily_usage
  FOR DELETE TO authenticated
  USING (false);

CREATE POLICY "user_daily_usage_delete_anon" ON user_daily_usage
  FOR DELETE TO anon
  USING (false);
```

### 7.8. Polityki dla tabeli `flashcard_backups`

```sql
ALTER TABLE flashcard_backups ENABLE ROW LEVEL SECURITY;

-- SELECT: tylko własne backup
CREATE POLICY "flashcard_backups_select_authenticated" ON flashcard_backups
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "flashcard_backups_select_anon" ON flashcard_backups
  FOR SELECT TO anon
  USING (false);

-- INSERT: tylko przez trigger (SECURITY DEFINER)
CREATE POLICY "flashcard_backups_insert_authenticated" ON flashcard_backups
  FOR INSERT TO authenticated
  WITH CHECK (false); -- Tylko przez trigger

CREATE POLICY "flashcard_backups_insert_anon" ON flashcard_backups
  FOR INSERT TO anon
  WITH CHECK (false);

-- UPDATE: tylko przez trigger (SECURITY DEFINER)
CREATE POLICY "flashcard_backups_update_authenticated" ON flashcard_backups
  FOR UPDATE TO authenticated
  USING (false); -- Tylko przez trigger

CREATE POLICY "flashcard_backups_update_anon" ON flashcard_backups
  FOR UPDATE TO anon
  USING (false);

-- DELETE: tylko własne backup (np. przy rollbacku)
CREATE POLICY "flashcard_backups_delete_authenticated" ON flashcard_backups
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "flashcard_backups_delete_anon" ON flashcard_backups
  FOR DELETE TO anon
  USING (false);
```

### 7.9. Polityki dla tabeli `review_logs`

```sql
ALTER TABLE review_logs ENABLE ROW LEVEL SECURITY;

-- SELECT: tylko własne logi
CREATE POLICY "review_logs_select_authenticated" ON review_logs
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "review_logs_select_anon" ON review_logs
  FOR SELECT TO anon
  USING (false);

-- INSERT: tylko własne logi
CREATE POLICY "review_logs_insert_authenticated" ON review_logs
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "review_logs_insert_anon" ON review_logs
  FOR INSERT TO anon
  WITH CHECK (false);

-- UPDATE: brak (logi są immutable)
CREATE POLICY "review_logs_update_authenticated" ON review_logs
  FOR UPDATE TO authenticated
  USING (false);

CREATE POLICY "review_logs_update_anon" ON review_logs
  FOR UPDATE TO anon
  USING (false);

-- DELETE: tylko własne logi
CREATE POLICY "review_logs_delete_authenticated" ON review_logs
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "review_logs_delete_anon" ON review_logs
  FOR DELETE TO anon
  USING (false);
```

### 7.10. Polityki dla tabeli `system_settings`

```sql
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

-- SELECT: tylko dla adminów
CREATE POLICY "system_settings_select_authenticated" ON system_settings
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "system_settings_select_anon" ON system_settings
  FOR SELECT TO anon
  USING (false);

-- INSERT: tylko dla adminów
CREATE POLICY "system_settings_insert_authenticated" ON system_settings
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "system_settings_insert_anon" ON system_settings
  FOR INSERT TO anon
  WITH CHECK (false);

-- UPDATE: tylko dla adminów
CREATE POLICY "system_settings_update_authenticated" ON system_settings
  FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "system_settings_update_anon" ON system_settings
  FOR UPDATE TO anon
  USING (false);

-- DELETE: tylko dla adminów
CREATE POLICY "system_settings_delete_authenticated" ON system_settings
  FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "system_settings_delete_anon" ON system_settings
  FOR DELETE TO anon
  USING (false);
```

## 8. Uwagi Implementacyjne

### 8.1. Soft Delete
Widoki w aplikacji powinny zawsze filtrować `WHERE is_archived = false`, chyba że użytkownik przegląda archiwum. Indeksy częściowe są zoptymalizowane pod kątem tego wzorca.

### 8.2. Timestamp Management
Kolumny `updated_at` są automatycznie aktualizowane przez trigger `moddatetime`. Kolumny `created_at` są ustawiane przez `DEFAULT now()` przy INSERT.

### 8.3. Bezpieczeństwo Funkcji RPC
Funkcje `increment_daily_usage()` i `cleanup_expired_backups()` używają `SECURITY DEFINER` aby zapewnić bezpieczne wykonanie po stronie serwera, zapobiegając manipulacji przez klienta.

### 8.4. Walidacja JSONB
Struktury JSONB są dokumentowane w komentarzach, ale nie są wymuszane przez CHECK constraints. Walidacja powinna być wykonywana po stronie aplikacji lub przez funkcje walidujące w PostgreSQL.

### 8.5. Czyszczenie Backupów
Funkcja `cleanup_expired_backups()` powinna być wywoływana okresowo (np. codziennie) przez pg_cron lub zewnętrzny scheduler. Backup jest ważny przez 24 godziny od utworzenia.

### 8.6. Migracje Rollback
Niektóre migracje mogą być nieodwracalne (np. usunięcie danych). Należy zachować ostrożność przy modyfikacji istniejących tabel w produkcji. Zalecane jest testowanie migracji na środowisku deweloperskim przed zastosowaniem w produkcji.

## 9. Dane Początkowe (Seed Data)

### 9.1. Domyślne Ustawienia Systemu

```sql
-- Przykładowe ustawienia systemu (do rozważenia)
INSERT INTO system_settings (key, value, description) VALUES
  ('daily_token_limit_per_user', '{"limit": 100000}', 'Dzienny limit tokenów AI na użytkownika'),
  ('daily_generation_limit_per_user', '{"limit": 50}', 'Dzienny limit generacji fiszek na użytkownika'),
  ('allowed_ai_models', '{"models": ["gpt-4", "gpt-3.5-turbo"]}', 'Dozwolone modele AI');
```

### 9.2. Domyślne Tagi (Opcjonalnie)

```sql
-- Przykładowe tagi (do rozważenia)
INSERT INTO tags (name, is_active) VALUES
  ('programming', true),
  ('mathematics', true),
  ('language', true),
  ('science', true);
```

**Uwaga:** Seed data powinna być w osobnej migracji lub pliku seed, nie w głównej migracji schematu.
