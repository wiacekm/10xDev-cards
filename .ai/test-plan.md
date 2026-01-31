# Plan testów – 10xCards

**Wersja:** 1.2  
**Data:** 2026-01-31  
**Status:** Do wdrożenia

---

## 1. Wprowadzenie i cele testowania

### 1.1 Kontekst projektu

10xCards to aplikacja webowa do tworzenia i nauki fiszek z wykorzystaniem AI (OpenRouter) oraz algorytmu powtórek FSRS. Architektura opiera się na Astro 5 (SSR), React 19 (interactive islands), Supabase (auth, baza danych), Tailwind 4 oraz Shadcn/ui.

### 1.2 Cele testowania

- **Jakość funkcjonalna:** Potwierdzenie, że wszystkie kluczowe ścieżki użytkownika (rejestracja, logowanie, generowanie fiszek, biblioteka, talie, sesja nauki) działają zgodnie ze specyfikacją (ui-plan, api-plan, auth-spec).
- **Bezpieczeństwo i autoryzacja:** Weryfikacja ochrony tras, RLS, walidacji wejścia oraz poprawnej obsługi limitów i błędów API.
- **Stabilność integracji:** Pewność, że integracje (Supabase Auth, OpenRouter, baza PostgreSQL) zachowują się poprawnie przy typowych i brzegowych danych.
- **Jakość AI:** Testy generacji fiszek pod kątem formatu odpowiedzi, walidacji źródła (anti-hallucination) oraz obsługi limitów i błędów zewnętrznego API.
- **Doświadczenie użytkownika:** Sprawdzenie dostępności (WCAG 2.1 AA), responsywności (desktop-first) oraz spójności komunikatów i stanów ładowania/błędów.

### 1.3 Dokumenty odniesienia

- `.ai/tech-stack.md` – stos technologiczny  
- `.ai/ui-plan.md` – architektura UI i scenariusze  
- `.ai/api-plan.md` – REST API  
- `.ai/auth-spec.md` – autentykacja i autoryzacja  

---

## 2. Analiza ryzyka

| Ryzyko | Prawdopodobieństwo | Wpływ | Strategia mitygacji |
|--------|-------------------|-------|---------------------|
| Nieprawidłowa generacja AI (hallucinations, błędna treść) | Średnie | Krytyczny | Walidacja źródła (excerpt/offsets w batch save), testy unit serwisu batch-flashcard, scenariusze E2E z weryfikacją treści, limity generacji |
| Naruszenie RLS – dostęp do cudzych danych | Niskie | Krytyczny | Testy integracyjne z wieloma użytkownikami, explicit test cases (AUTH-xx, LIB-04, DECK-xx), audyt polityk RLS |
| Przekroczenie limitów OpenRouter (429, quota) | Wysokie | Wysoki | Mock 429 w testach, test UI countdown, monitoring usage w czasie rzeczywistym, GEN-04 |
| Utrata danych przy rollback/edycji | Niskie | Wysoki | Testy backup/restore (LIB-07, LIB-08), walidacja 24h window, test transakcyjności zapisu |
| Wydajność przy dużej liczbie fiszek (> 1000) | Średnie | Średni | Testy paginacji, indeksy DB (migracje), pomiary czasu dla list, optymalizacja zapytań |
| Błędy integracji OAuth (Google callback) | Niskie | Średni | Testy E2E z mock OAuth provider, scenariusz AUTH-01, monitoring błędów callback |
| Regresja przy zmianie schematów Zod | Średnie | Średni | Pełne pokrycie walidacji testami unit (BVA-01–04), CI gate dla testów |
| Timeout/błędy OpenRouter API | Wysokie | Średni | Retry logic, testy timeout (GEN-xx), graceful degradation UI, komunikaty użytkownika |

**Priorytety testowania (wyprowadzone z ryzyka):**
1. **Krytyczne:** RLS, walidacja AI (anti-hallucination), auth flow, backup/rollback
2. **Wysokie:** Limity API, generowanie fiszek, CRUD operations
3. **Średnie:** Wydajność, dostępność, edge cases

---

## 3. Zakres testów

### 3.1 W zakresie

| Obszar | Opis |
|--------|------|
| **Autentykacja** | Logowanie (OAuth Google / email+hasło), rejestracja, callback OAuth, wylogowanie, reset hasła, middleware ochrony tras, sesja. |
| **API REST** | Endpointy: auth, users/me, flashcards (CRUD, list, generate, batch), tags, decks (CRUD, cards), zgodność z api-plan (kody HTTP, format JSON, paginacja, filtry). |
| **Walidacja** | Schematy Zod (auth, flashcard, deck, tags) – granice długości, format UUID, enumy, pola opcjonalne/wymagane. |
| **Generacja AI** | Serwis OpenRouter, walidacja request/response, obsługa błędów (timeout, 429, 5xx), walidacja źródła przy batch save (excerpt/offsets). |
| **Warstwa UI** | Widoki: Landing, Login, Register, Dashboard, Generate, Library, Flashcard Detail, Decks, Deck Detail; komponenty formularzy i list (Shadcn/ui). |
| **Biznes** | Limity dzienne (tokeny/generacje), soft delete (fiszki/talie), rollback fiszki (backup 24h), RLS (dane użytkownika). |
| **Niefunkcjonalne** | Dostępność (klawiatura, etykiety, role), podstawowa wydajność ładowania stron i list, bezpieczeństwo (CSP, cookies, brak XSS w treści). |

### 3.2 Poza zakresem (MVP)

- Tryb offline.  
- Pełne testy obciążeniowe i stress (tylko podstawowe pomiary).  
- Testy penetracyjne (tylko checklist bezpieczeństwa).  
- Dark mode (nie w MVP).  
- Sesje nauki FSRS (jeśli nie zaimplementowane – wyłączyć ze scenariuszy E2E do czasu implementacji).

### 3.3 Założenia

- **Założenie:** Sesje nauki FSRS są w pełni zaimplementowane → jeśli nie, wyłączyć scenariusz DECK-06 (Start Learning) i powiązane testy due date/scheduling.
- **Założenie:** Supabase RLS jest poprawnie skonfigurowane zgodnie z migracjami w `supabase/migrations/` → w przeciwnym razie dodać testy weryfikacji polityk DDL.
- **Założenie:** OpenRouter API jest stabilne w ≥ 99% czasu → jeśli nie, rozszerzyć testy retry logic i circuit breaker.
- **Założenie:** Backup fiszek (24h window) działa zgodnie z migracją `create_flashcard_backups_table.sql` → weryfikacja przez LIB-07, LIB-08.
- **Gap:** Brak specyfikacji dla offline mode → dodać do roadmapy testów po implementacji.
- **Gap:** Brak wymagań dla współdzielenia talii między użytkownikami → testy single-user only w MVP.

---

## 4. Typy testów

### 4.1 Testy jednostkowe (Unit)

**Cel:** Izolowana weryfikacja logiki bez sieci i bazy.

**Obiekty:**
- **Walidacja (Zod):** `src/lib/validation/` – schematy create/update flashcard, generate, deck, tags, auth (email, hasło, preferencje). Testy graniczne: min/max długość, puste stringi, nieprawidłowe UUID, enumy, pola opcjonalne.
- **Serwisy (mockowane zależności):**  
  - `openrouter.service` – budowa requestu, parsowanie response, mapowanie błędów (timeout, 429, 5xx).  
  - `batch-flashcard.service` – walidacja excerpt/offsets względem `input_text` (próg: excerpt musi występować w tekście).  
  - `flashcard.service` / `deck.service` / `tags.service` – logika bez realnego Supabase (mock client).
- **Utililty:** `src/lib/utils.ts`, funkcje formatowania (np. daty FSRS, skracanie tekstu), `src/lib/errors.ts` – klasy błędów i kody HTTP.

**Techniki:** Analiza wartości brzegowych (boundary), równivalence partitioning (poprawne/niepoprawne klasy wejścia).

**Narzędzie:** Vitest (kompatybilny z Astro/Vite, ESM, TypeScript).

### 4.2 Testy integracyjne (Integration)

**Cel:** Weryfikacja API + baza + auth w jednym przebiegu (bez pełnego UI).

**Obiekty:**
- **Endpointy API (Astro):**  
  - `GET/POST /api/auth/session`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/register`, `POST /api/auth/reset-password`.  
  - `GET/POST /api/flashcards`, `GET/PUT/DELETE /api/flashcards/[id]`, `POST /api/flashcards/generate`, `POST /api/flashcards/batch`.  
  - `GET/POST /api/tags`, `PATCH/DELETE /api/tags/[id]`.  
  - `GET/POST /api/decks`, `GET/PATCH/DELETE /api/decks/[id]`, `POST /api/decks/[id]/cards`, `DELETE /api/decks/[id]/cards/[card_id]`.  
- **Scenariusze:** Użytkownik zalogowany vs niezalogowany (401), nieprawidłowy token, brakujący nagłówek `X-Confirm-Deletion` przy DELETE user, walidacja body (422), brak zasobu (404), RLS (użytkownik A nie widzi danych użytkownika B).

**Środowisko:** Lokalna baza (Supabase local lub testowy projekt) + seed/test fixtures. Mock OpenRouter w testach generacji (stała odpowiedź JSON).

**Narzędzie:** Vitest + `astro load` / fetch do lokalnego serwera lub testy wywołań handlerów API z mockiem `locals` i Supabase.

### 4.3 Testy E2E (End-to-End)

**Cel:** Symulacja użytkownika w przeglądarce – pełne flow od strony do API i z powrotem.

**Priorytetowe flow (User Stories):**
1. **Cold start:** Landing → Login (OAuth lub email/hasło) → Dashboard (empty state) → Generate → wklejenie tekstu, wybór języka i count → Generowanie → Przegląd kart → Save selected → Library.  
2. **Biblioteka:** Wejście na Library → wyszukiwanie (debounce) → filtry (tagi, deck, state, archived) → sort → paginacja → wejście w szczegóły fiszki → edycja front/back/tagi → Save / Rollback (jeśli backup).  
3. **Talie:** Lista talii → Create Deck (Manual/Dynamic) → Deck Detail → dodanie kart (manual) / edycja filtrów (dynamic) → Start Learning (jeśli zaimplementowane).  
4. **Limity:** Generowanie przy zbliżaniu się do limitu → 429 → komunikat + countdown.  
5. **Profil:** Profile → zmiana preferencji → Usunięcie konta (checkbox + hasło + `X-Confirm-Deletion`).

**Techniki:** User stories (jak wyżej), przejścia stanów (niezalogowany → zalogowany → wylogowany; brak fiszek → pierwsza generacja → lista).

**Narzędzie:** Playwright (Chromium/Firefox/WebKit), testy przeciwko `astro e2e:dev

### 4.4 Testy wydajnościowe (Performance) – podstawowe

**Cel:** Brak regresji w czasie ładowania i responsywności.

**Obiekty:**
- Czas ładowania strony głównej, Dashboard, Library (pierwsza strona listy).  
- Czas odpowiedzi API: `GET /api/flashcards` (np. limit 20), `GET /api/decks`.  
- Generowanie AI: czas do pierwszej odpowiedzi (np. < 30 s przy typowym payloadzie).

**Metodyka:** Ręczne lub skryptowe pomiary (Lighthouse, `performance.now()`, Playwright `page.goto` + metryki). Progi: ustalone baseline’y (np. LCP < 2.5 s na desktop).

### 4.5 Testy niefunkcjonalne

#### 4.5.1 Dostępność (A11y)
- Nawigacja klawiaturową (Tab, Enter, Escape), etykiety formularzy, role ARIA, kontrast (Lighthouse A11y). 
- Cel: WCAG 2.1 AA w kluczowych widokach.  

#### 4.5.2 Security Testing (Checklist OWASP)

- [ ] **OWASP Top 10:**
  - [ ] **Injection:** Walidacja wszystkich inputów (Zod), parametryzowane zapytania (Supabase client), brak SQL injection
  - [ ] **Broken Authentication:** Testy AUTH-01–08, cookie flags (httpOnly, secure, sameSite)
  - [ ] **Sensitive Data Exposure:** Brak kluczy API w URL/localStorage, tylko httpOnly cookies, haszowanie haseł (bcrypt via Supabase)
  - [ ] **XSS:** Sanityzacja markdown (biblioteka safe), escape HTML w React (domyślne), brak `dangerouslySetInnerHTML` bez sanityzacji
  - [ ] **CSRF:** Token w formularzach (Astro CSRF protection), weryfikacja origin headers
  - [ ] **Security Misconfiguration:** CSP headers, HTTPS only (produkcja), brak verbose error messages w API
  - [ ] **Missing Function Level Access Control:** RLS tests, testy roli admin (TAG-02, TAG-03), middleware ochrony tras

**Checklist produkcyjny:**
- Tylko HTTPS w produkcji
- httpOnly cookies dla sesji
- Brak wrażliwych danych w URL lub client-side storage
- CSP headers skonfigurowane
- Walidacja/sanityzacja treści generowanych przez AI
- Rate limiting dla API (jeśli zaimplementowane)

**Narzędzie:** Manual checklist + OWASP ZAP (opcjonalnie w CI dla podstawowego skanowania)

#### 4.5.3 Kompatybilność
- Przeglądarki: Chrome, Firefox, Safari, Edge – ostatnie 2 wersje
- Rozdzielczości: Desktop-first (1920×1080, 1366×768), tablet (768px+), mobile (≥375px)

---

## 5. Scenariusze testowe dla kluczowych funkcjonalności

### 5.1 Autentykacja

| ID | Scenariusz | Kroki | Oczekiwany rezultat | Typ |
|----|------------|--------|----------------------|-----|
| AUTH-01 | Logowanie OAuth (Google) | Wejście na /login → klik "Kontynuuj z Google" → przekierowanie do Google → autoryzacja → powrót na /auth/callback | Redirect na /app/dashboard, sesja ustawiona | E2E |
| AUTH-02 | Logowanie email/hasło – poprawne | POST /api/auth/login z poprawnymi danymi | 200, zwrot user (id, email, role) | Integracja |
| AUTH-03 | Logowanie email/hasło – błędne hasło | POST /api/auth/login z nieprawidłowym hasłem | 400, kod INVALID_CREDENTIALS | Integracja |
| AUTH-04 | Ochrona tras bez sesji | GET /app/dashboard bez ciasteczka sesji | Redirect na /login?redirect=... | E2E |
| AUTH-05 | Sesja – zalogowany | GET /api/auth/session z poprawnym cookie | 200, authenticated: true, user | Integracja |
| AUTH-06 | Wylogowanie | POST /api/auth/logout (z sesją) | 200, brak sesji, redirect na / | E2E/Integracja |
| AUTH-07 | Rejestracja – walidacja hasła | POST /api/auth/register z hasłem &lt; 8 znaków / bez wielkiej/cyfry | 422, komunikat walidacji | Jednostka/Integracja |
| AUTH-08 | Usunięcie konta bez nagłówka | DELETE /api/users/me bez X-Confirm-Deletion: true | 400, brak usunięcia | Integracja |

### 5.1.5 Dashboard

| ID | Scenariusz | Kroki | Oczekiwany rezultat | Typ |
|----|------------|--------|----------------------|-----|
| DASH-01 | Dashboard – widok zalogowanego użytkownika | GET /app/dashboard z sesją | 200, widoczny nagłówek (Dashboard/Witaj), sekcja szybkich akcji, statystyki lub empty state | E2E |
| DASH-02 | Dashboard – empty state dla nowego użytkownika | GET /app/dashboard, użytkownik bez fiszek | Widoczny komunikat "Witaj! Wygeneruj pierwsze fiszki", przycisk "Generuj fiszki" | E2E |

**Konwencja selektorów (data-testid) dla Dashboard:** `dashboard-heading`, `dashboard-due-count`, `dashboard-quick-actions`, `dashboard-generate-button`, `dashboard-start-learning-button`, `dashboard-stat-total`, `dashboard-stat-due`, `dashboard-stat-reviewed`, `dashboard-stat-streak`, `dashboard-recent-activity`, `dashboard-empty-state`, `dashboard-empty-state-cta`. Format ogólny: `{strona-lub-komponent}-{element}` (kebab-case).

### 5.2.1 Generate Page (E2E)

**Konwencja selektorów (data-testid) dla Generate:** `generate-page`, `generate-heading`, `generate-description`, `generate-source-text`, `generate-language-select`, `generate-count-slider`, `generate-submit-button`, `generate-limits-widget`, `generate-loading-overlay`, `generate-review-section`, `generate-review-heading`, `generate-batch-action-bar`, `generate-save-selected-button`, `generate-cancel-button`, `generate-card-item-{index}`. Format: `generate-{element}` (kebab-case). Użycie: `await page.getByTestId('generate-heading')`.

### 5.2 Generowanie fiszek (AI)

| ID | Scenariusz | Kroki | Oczekiwany rezultat | Typ |
|----|------------|--------|----------------------|-----|
| GEN-01 | Generowanie – poprawny request | POST /api/flashcards/generate (input_text 100–50k znaków, count 1–20, language, available_tag_ids) | 200, batch_id, cards[], tokens_used | Integracja |
| GEN-02 | Generowanie – za krótki tekst | input_text &lt; 10 znaków | 422, błąd walidacji | Jednostka/Integracja |
| GEN-03 | Generowanie – count poza zakresem | count = 0 lub count = 21 | 422 | Jednostka |
| GEN-04 | Limit dzienny przekroczony | Symulacja 429 z OpenRouter / przekroczony limit w usage | 429, reset_at, current_usage | Integracja |
| GEN-05 | Batch save – walidacja źródła | POST /api/flashcards/batch z excerpt nie występującym w oryginalnym input_text | 422, informacja o niezgodności excerpt | Integracja |
| GEN-06 | Batch save – poprawne karty | Batch z poprawnymi excerpt/offsets | 201, created, lista kart | Integracja |
| GEN-07 | UI – wygenerowane karty, wybór i zapis | Generate → wybór części kart → Save selected | Toast sukcesu, przejście do Library lub odświeżenie listy | E2E |

### 5.3 Biblioteka fiszek

**Konwencja selektorów (data-testid) dla Library:** `library-page`, `library-heading`, `library-description`, `library-search`, `library-filters-panel`, `library-clear-filters`, `library-sort-dropdown`, `library-table`, `library-table-row`, `library-results-count`, `library-empty-state`, `library-empty-state-cta`, `library-empty-state-clear-filters`, `library-pagination`, `library-batch-bar`, `library-skeleton`. Format: `library-{element}` (kebab-case). Użycie w Page Object: `await page.getByTestId('library-heading')`. Selektorów używać wyłącznie w Page Objects, nie w plikach spec.

| ID | Scenariusz | Kroki | Oczekiwany rezultat | Typ |
|----|------------|--------|----------------------|-----|
| LIB-01 | Lista z paginacją | GET /api/flashcards?page=1&limit=20 | 200, data[], pagination (page, limit, total, total_pages) | Integracja |
| LIB-02 | Filtry – tagi, deck, state, archived | GET z q, tags, deck_id, state, archived=true | 200, tylko pasujące fiszki | Integracja |
| LIB-03 | Sortowanie | sort=created_at:desc, updated_at:asc, due:asc | Poprawna kolejność w odpowiedzi | Integracja |
| LIB-04 | Pojedyncza fiszka – 404 | GET /api/flashcards/:id dla cudzego lub nieistniejącego id | 404 | Integracja |
| LIB-05 | Edycja i zapis | PUT /api/flashcards/:id (front, back, tag_ids) | 200, zaktualizowana fiszka, backup utworzony | Integracja |
| LIB-06 | Soft delete | DELETE /api/flashcards/:id | 200, is_archived=true w bazie | Integracja |
| LIB-07 | Rollback – backup dostępny | POST /api/flashcards/:id/rollback | 200, przywrócona poprzednia wersja | Integracja |
| LIB-08 | Rollback – backup wygasły | Rollback po &gt; 24h | 410 Gone | Integracja |
| LIB-09 | E2E: wyszukiwanie i szczegóły | Library → wpisanie zapytania → debounce → klik w wiersz | Widok szczegółów poprawnej fiszki | E2E |

### 5.4 Talie (Decks)

**Konwencja selektorów (data-testid) dla Decks:** `decks-page`, `decks-heading`, `decks-create-button`, `decks-grid`, `decks-empty-state`, `decks-empty-state-cta`, `decks-skeleton`, `deck-card`, `deck-card-name`, `deck-card-start-learning`, `deck-card-actions-menu`, `deck-dialog`, `deck-dialog-name`, `deck-dialog-description`, `deck-dialog-submit`, `deck-dialog-cancel`. Format: `decks-{element}` lub `deck-{element}` (dla pojedynczej talii/dialogu), kebab-case. Użycie w Page Object: `await page.getByTestId('decks-heading')`. Selektorów używać wyłącznie w Page Objects, nie w plikach spec.

| ID | Scenariusz | Kroki | Oczekiwany rezultat | Typ |
|----|------------|--------|----------------------|-----|
| DECK-01 | Lista talii | GET /api/decks | 200, decks[] | Integracja |
| DECK-02 | Tworzenie talii manual | POST /api/decks (type: manual, name, description) | 201, deck | Integracja |
| DECK-03 | Tworzenie talii dynamic | POST /api/decks (type: dynamic, filter.tag_ids) | 201, deck | Integracja |
| DECK-04 | Dodanie kart do talii manual | POST /api/decks/:id/cards (card_ids[]) | 200, added, card_count | Integracja |
| DECK-05 | Usunięcie karty z talii | DELETE /api/decks/:id/cards/:card_id | 200, card_count zmniejszony | Integracja |
| DECK-06 | E2E: tworzenie talii i dodanie kart | Decks → Create Deck → Deck Detail → Search cards → Add selected | Talia z kartami widoczna na liście | E2E |
| DECK-07 | E2E: widok strony talii (zalogowany) | GET /app/decks z sesją | 200, widoczny nagłówek "Moje Talie", przycisk "Utwórz talię", empty state lub siatka talii | E2E |

### 5.5 Tagi (admin w przyszłości)

| ID | Scenariusz | Kroki | Oczekiwany rezultat | Typ |
|----|------------|--------|----------------------|-----|
| TAG-01 | Lista tagów | GET /api/tags | 200, tags[] | Integracja |
| TAG-02 | Tworzenie tagu (admin) | POST /api/tags (name, is_active) jako admin | 201 | Integracja |
| TAG-03 | Użytkownik bez roli admin | POST /api/tags jako user | 403 | Integracja |

### 5.6 Walidacja (wartości brzegowe – Boundary Value Analysis)

| ID | Pole / schemat | Wartości do przetestowania | Oczekiwanie |
|----|----------------|----------------------------|-------------|
| BVA-01 | input_text (generate) | 9, 10, 49999, 50000, 50001 znaków | 9 i 50001 → 422; 10, 49999, 50000 → OK |
| BVA-02 | count (generate) | 0, 1, 20, 21 | 0, 21 → 422; 1, 20 → OK |
| BVA-03 | front/back (flashcard) | 0, 1, 4999, 5000, 5001 znaków | 0, 5001 → 422; 1, 4999, 5000 → OK |
| BVA-04 | page/limit (list flashcards) | page: 0, 1; limit: 0, 1, 100, 101 | Zgodnie ze schematem (page ≥ 1, limit 1–100) |

### 5.7 Przejścia stanów (State Transitions)

**Diagram stanów (konceptualny):**

```
Użytkownik:
niezalogowany → [logowanie] → zalogowany → [wylogowanie] → niezalogowany
                     ↓ [błąd auth]
                niezalogowany (komunikat błędu)

Fiszka:
new → [edycja] → zapisana (has_backup=false) → [kolejna edycja] → zapisana (has_backup=true)
                                                                           ↓
                                                                    [rollback] → przywrócona (has_backup=false)
                                                                           ↓
                                                                    [soft delete] → archived → [hard delete - admin only]

Generowanie:
idle → [submit] → loading → success (karty wygenerowane) → [save selected] → zapisane w library
                       ↓
                    [timeout/429/5xx] → error (komunikat) → [retry] → loading...

Talia dynamic:
utworzona → [zmiana filtrów] → przeliczenie card_count → zaktualizowana
```

**Scenariusze testowe:**

| ID | Kontekst | Stany | Akcja | Oczekiwany stan |
|----|----------|--------|--------|------------------|
| ST-01 | Sesja użytkownika | niezalogowany | Logowanie | zalogowany, redirect dashboard |
| ST-02 | Sesja użytkownika | zalogowany | Wylogowanie | niezalogowany, brak sesji |
| ST-03 | Formularz generowania | puste pola | Wypełnienie i Submit | loading → success (karty) lub error (429/5xx) |
| ST-04 | Fiszka | brak backupu | Edycja i zapis | has_backup = true |
| ST-05 | Fiszka | has_backup | Rollback | przywrócona wersja, backup zużyty |
| ST-06 | Talia dynamic | utworzona | Zmiana filtrów (tag_ids) | card_count przeliczony, lista kart zaktualizowana |
| ST-07 | Generowanie AI | loading | Timeout (> 30s) | error state, komunikat + retry button |
| ST-08 | Fiszka | active | Soft delete | archived (is_archived=true, widoczna tylko w archiwum) |

---

## 6. Środowisko testowe

### 6.1 Środowiska

| Środowisko | Przeznaczenie | Baza | API zewnętrzne |
|------------|----------------|------|------------------|
| **Local (dev)** | Testerzy, E2E ręczne | Supabase local (Docker) lub dev project | OpenRouter – opcjonalnie mock / test key |
| **CI (GitHub Actions)** | Unit + integracja + E2E | Supabase test project lub kontener | OpenRouter zmockowany; ewentualnie test key z limitem |
| **Staging (opcjonalnie)** | Akceptacja przed release | Kopia prod / dedykowany projekt | OpenRouter test key |

### 6.2 Konfiguracja

- **Zmienne środowiskowe:** `SUPABASE_URL`, `SUPABASE_KEY` (anon), `SUPABASE_SERVICE_ROLE_KEY` dla testów serwerowych; `OPENROUTER_API_KEY` tylko tam, gdzie potrzebne (np. integracja z prawdziwym API w wybranych testach).
- **Seed danych:** Skrypt SQL lub fixture (użytkownik testowy, profile, tagi, kilka fiszek i talii) do powtarzalnych testów integracyjnych i E2E.
- **Izolacja:** Testy integracyjne i E2E powinny używać dedykowanego użytkownika/test DB, aby nie nadpisywać danych deweloperskich.

### 6.3 Wymagania

- Node.js zgodny z `.nvmrc`.  
- Supabase CLI dla migracji i opcjonalnie local.  
- Przeglądarka dla E2E (Playwright instaluje własne binaria).

### 6.4 Strategia danych testowych

**Fixtures (minimum viable data):**
- **Użytkownicy:** 
  - `test-user@example.com` (rola: user, aktywny)
  - `test-admin@example.com` (rola: admin, aktywny)
  - `test-inactive@example.com` (rola: user, nieaktywny)
- **Fiszki:** 50 fiszek dla `test-user` (różne tagi, stany: new/learning/review, daty: due past/today/future)
- **Talie:** 
  - 2 manual decks z 10 i 20 kartami
  - 3 dynamic decks z różnymi filtrami (tag-based)
- **Tagi:** 10 tagów (7 aktywnych, 3 nieaktywne) – np. "JavaScript", "React", "Backend", "Database", "Testing"
- **Backupy:** 5 fiszek z backupami (różne age: 1h, 12h, 23h, 25h – do testów rollback window)

**Generowanie danych:**
- Skrypt `supabase/seed.test.sql` dla powtarzalności (uruchamiany w CI i lokalnie przed testami)
- Helper functions w `src/tests/fixtures/` dla programowego tworzenia danych testowych w Vitest/Playwright

**Dane brzegowe (Boundary Value Analysis):**
- Osobne fixtures dla BVA:
  - Teksty dokładnie 10, 50000 znaków (`input_text`)
  - Fiszki z `front`/`back` o długości 1, 5000 znaków
  - Excerpts na granicach offsets (początek/koniec `input_text`)

**Cleanup:**
- **Unit/Integration:** Transakcje z rollback po każdym teście (lub dedykowany `afterEach` cleanup hook)
- **E2E:** Izolowana baza testowa + reset między runs (skrypt `npm run test:reset-db`)
- **CI:** Fresh database instance dla każdego workflow run

**Izolacja:**
- Testy integracyjne i E2E używają dedykowanego projektu Supabase (test project) lub lokalnego kontenera
- Nigdy nie uruchamiać testów przeciwko produkcyjnej bazie

---

## 7. Narzędzia do testowania

| Typ testów | Narzędzie | Uzasadnienie |
|------------|-----------|----------------|
| Jednostkowe | **Vitest** | Vite-native, ESM, TypeScript, szybkie, watch mode, coverage (v8/istanbul). |
| Integracyjne (API) | **Vitest** + fetch/astro | Jedna konfiguracja z unit; możliwość uruchomienia handlerów Astro z mockiem `locals`. |
| E2E | **Playwright** | Wsparcie wielu przeglądarek, stabilne selektory, API do auth (storage state), równoległe projekty. |
| Dostępność | **eslint-plugin-jsx-a11y** (już w projekcie), **Lighthouse CI** (opcjonalnie) | Spójność z kodem, raporty A11y. |
| Wydajność | **Lighthouse**, **Playwright** (metryki) | LCP, FID, CLS; czas odpowiedzi stron/API. |
| Mockowanie | **Vitest** `vi.fn()` / `vi.mock()`, **MSW** (Mock Service Worker) | Mock Supabase client, OpenRouter response. |

**Rekomendacja wdrożenia:** 
- Dodać do `package.json`: `vitest`, `@playwright/test`, `msw` (devDependencies)
- Skrypty: `test`, `test:unit`, `test:integration`, `test:e2e`, `test:coverage`

### 7.1 Strategia mockowania OpenRouter

| Poziom testów | Strategia | Implementacja | Scenariusze |
|--------------|-----------|---------------|-------------|
| **Unit testy** | Pełny mock | `vi.mock('src/lib/services/openrouter.service')` – zwraca statyczne JSON | Sukces, błąd parsowania, timeout |
| **Testy integracyjne (CI)** | MSW (Mock Service Worker) | `msw` z handlers dla `/api/v1/chat/completions` | <ul><li>200 OK (poprawna odpowiedź)</li><li>429 Rate Limit (retry/countdown)</li><li>500 Server Error</li><li>Timeout (delay > 30s)</li><li>Invalid JSON response</li></ul> |
| **E2E (smoke tests)** | MSW lub test API key | MSW dla większości; opcjonalnie prawdziwe API dla 1-2 smoke testów | Happy path (generate → review → save) |
| **E2E (full suite)** | MSW | Konsystentne odpowiedzi bez kosztu prawdziwego API | Wszystkie scenariusze GEN-xx |
| **Testy ręczne / dev** | Prawdziwe API | `OPENROUTER_MOCK_ENABLED=false` | Weryfikacja real-world behaviour |

**Konfiguracja:**
- Zmienna środowiskowa: `OPENROUTER_MOCK_ENABLED=true` w CI (default), `false` lokalnie na żądanie
- MSW handlers w `src/tests/mocks/openrouter.handlers.ts`:
  ```typescript
  export const openRouterHandlers = [
    http.post('https://openrouter.ai/api/v1/chat/completions', () => {
      return HttpResponse.json({ /* mock response */ })
    }),
    // handlers dla 429, 500, timeout...
  ]
  ```
- Setup MSW w `vitest.setup.ts` i Playwright global setup

**Zalety:**
- Szybkość: brak realnych wywołań API w CI (koszt, czas)
- Powtarzalność: deterministyczne odpowiedzi
- Edge cases: łatwe testowanie 429, timeout, błędów bez manipulacji prawdziwym API

### 7.2 Konwencje E2E (Playwright)

**Page Object Model (POM):**
- Każdy widok aplikacji (strona lub złożony flow łączący wiele komponentów) ma odpowiadający Page Object w `e2e/page-objects/`.
- Page Object reprezentuje cały ekran/widok (np. Register page = nagłówek, karta, formularz, linki), nie pojedynczy komponent.

**Konwencja nazewnictwa selektorów (`data-testid`):**
- **Format globalny:** `{strona-lub-komponent}-{element}` w kebab-case.
- **Prefiksy widoków:** `landing-`, `login-`, `register-`, `dashboard-`, `generate-`, `library-`, `library-detail-`, `decks-`, `deck-detail-`, `session-`, `profile-`, `usage-`, `admin-*`.
- W kodzie: `await page.getByTestId('register-email')`. Selektorów używamy **wyłącznie w Page Objects**, nie w plikach spec.
- Preferować `data-testid` dla krytycznych flow (mniejsza zależność od i18n niż role/label).

**Landing (/):** `landing-page`, `landing-hero`, `landing-heading`, `landing-description`, `landing-login-cta`, `landing-features`, `landing-footer`.

**Login (/login):** `login-page`, `login-heading`, `login-email`, `login-password`, `login-submit`, `login-register-link`, `login-google-button` (gdy OAuth włączony).

**Struktura testu (Given / When / Then = Arrange / Act / Assert):**
- **Arrange (Given):** Nawigacja, dane wejściowe, stan początkowy (np. `await registerPage.goto()`).
- **Act (When):** Akcja użytkownika (np. `await registerPage.fillForm(...); await registerPage.submit()`).
- **Assert (Then):** Asercje na stanie UI lub URL (np. `await expect(page).toHaveURL(/\/login/); expect(...).toBeVisible()`).
- W komentarzach można używać etykiet `// Arrange`, `// Act`, `// Assert`.

**Oznaczanie ukończenia testu (powiązanie z planem):**
- W opisie testu (test name) lub w pierwszym komentarzu bloku podać ID scenariusza z planu testów (np. AUTH-07).
- Przykład: `test('AUTH-07 Register – walidacja hasła: weak password returns validation', async ({ page }) => { ... })`.

**Izolacja i równoległość:**
- Każdy test uruchamiany w osobnym kontekście przeglądarki (Playwright domyślnie). Nie polegać na współdzielonym stanie między testami.
- Funkcje pomocnicze wspólne dla E2E: umieszczać w `e2e/lib/` (framework library) lub w fixture'ach `e2e/fixtures/`.
- **Fixture `authenticatedPage`** (`e2e/fixtures/auth.ts`): preferowane dla testów wymagających zalogowanego użytkownika – zamiast powtarzać LoginPage + login + waitForURL w każdym teście, użyć `test.extend` z `authenticatedPage` lub w przyszłości `storageState` dla szybszego uruchamiania.

**Wymóg: brak testów „zawsze prawdziwych”:**
- Każdy test musi zawierać co najmniej jedną asercję weryfikującą oczekiwany rezultat (np. widoczność elementu, URL, treść). Unikać testów kończących się tylko `waitForTimeout` bez assert.

### 7.3 Plan wdrożenia brakujących testów E2E

Poniższe scenariusze są zdefiniowane w planie lub wynikają z analizy pokrycia; **nie są jeszcze zaimplementowane**. Kolejność sugerowana do wdrożenia:

| Priorytet | ID / Nazwa | Opis | Kroki (krótko) |
|-----------|------------|------|----------------|
| P1 | **DASH-02** | Dashboard empty state dla nowego użytkownika | User bez fiszek → /app/dashboard → widoczny komunikat „Witaj! Wygeneruj pierwsze fiszki”, CTA „Generuj fiszki”. |
| P1 | **GEN-07** | Generate → review → Save selected → Library | Zalogowany → Generate → wklej 100+ znaków → Submit → czekaj na review section → zaznacz część kart → Save selected → toast sukcesu, redirect do Library lub odświeżenie. |
| P1 | **LIB-09** | Library: wyszukiwanie i wejście w szczegóły | Library → wpisanie zapytania (debounce) → klik w wiersz tabeli → URL /app/library/:id, widok szczegółów fiszki. |
| P1 | **DECK-06** | Tworzenie talii i dodanie kart | Decks → Create Deck (manual, name) → Deck Detail → Search cards → Add selected → talia z kartami widoczna. |
| P2 | **Cold start (flow 3.1)** | Pierwszy użytkownik: Landing → Login → Dashboard (empty) → Generate → Review → Save → Library | Pełna ścieżka z mockiem AI; weryfikacja empty state i pierwszej generacji. |
| P2 | **Dynamic deck** | Tworzenie talii dynamic z filtrem tagów | Create Deck (type: dynamic) → wybór tagu → expect live count / lista kart. |
| P2 | **Library: filtry** | Filtry tag/deck/state/archived | Ustaw filtry → expect URL lub lista odzwierciedla filtry i liczbę wyników. |
| P2 | **Library: batch** | Zaznaczenie wielu kart → Add to deck / Bulk delete | Zaznacz karty → akcja → potwierdzenie → toast sukcesu, aktualizacja listy. |
| P2 | **Flashcard detail: edycja i zapis** | Edycja front/back → Save | Library → klik karty → zmiana treści → Save → toast, treść zaktualizowana. |
| P3 | **Learning session** (jeśli zaimplementowane) | Start learning → odpowiedzi → podsumowanie | Start z deck → Show answer → rating (Good) → kolejne karty → koniec sesji → summary. |
| P3 | **AUTH-01** | OAuth Google (E2E z mockiem) | /login → Kontynuuj z Google → mock OAuth callback → redirect /app/dashboard. |
| P3 | **Protected routes** | Profile, Usage bez sesji | GET /app/profile, /app/usage bez auth → redirect /login. |

**Uwagi do implementacji:**
- Dla GEN-07 i Cold start: użyć MSW lub mock API generacji (sekcja 7.1), aby uniknąć realnych wywołań OpenRouter.
- Page Objects do utworzenia przy wdrożeniu: `LandingPage` (gotowy w frameworku), `FlashcardDetailPage`, `DeckDetailPage`, `LearningSessionPage`, `ProfilePage` – zgodnie z konwencją 7.2.
- Każdy nowy test: nazwa z ID scenariusza (np. `DASH-02`), struktura Given/When/Then, asercje zamiast `waitForTimeout`.

---

## 8. Harmonogram testów i strategia regresji

| Faza | Zakres | Kiedy |
|------|--------|--------|
| **1. Fundament** | Konfiguracja Vitest, testy walidacji Zod (auth, flashcard, deck, tags), testy klas błędów | Przed lub równolegle z nowymi feature’ami API |
| **2. Serwisy i API** | Unit testy serwisów (OpenRouter, batch-flashcard z mockami), integracja endpointów auth i flashcards | Po ustabilizowaniu API |
| **3. E2E – auth i główne flow** | Playwright: login, dashboard, generate → review → save, library (lista + szczegóły) | Po gotowości UI tych ścieżek |
| **4. E2E – talie i profile** | Decks CRUD, deck detail, add/remove cards, profile, delete account | Po implementacji tych widoków |
| **5. Jakość i regresja** | Boundary/state scenarios, A11y (Lighthouse), podstawowe metryki wydajności, procedury raportowania błędów | Ciągłe; przed każdym release’em – pełna suite |

**CI/CD Integration:**
- **Pull Request:** Unit + Integration (każdy push do PR)
- **Merge do main:** Unit + Integration + E2E Smoke Suite (5–7 min)
- **Nightly build:** Full E2E Suite + Performance + A11y (wszystkie scenariusze)
- **Pre-release:** Full Suite + manual exploratory testing + security checklist

### 8.1 Strategia testów regresji

**Trigger:** Każdy merge do `main` lub `develop`

**Scope:**
- **Smoke Suite (priorytet krytyczny):** 
  - AUTH-01, AUTH-02, AUTH-04 (logowanie, ochrona tras)
  - GEN-01, GEN-04 (generowanie AI, limity)
  - LIB-01, LIB-05 (lista fiszek, edycja)
  - DECK-01, DECK-04 (lista talii, dodawanie kart)
  - Czas: ~5–7 min, uruchamiane przy każdym merge
  
- **Full Suite:**
  - Wszystkie scenariusze z sekcji 5 (AUTH-xx, GEN-xx, LIB-xx, DECK-xx, TAG-xx, BVA-xx, ST-xx)
  - Czas: ~15–20 min (E2E) + 3–5 min (unit+integration)
  - Uruchamiane: nocny build lub przed release

**Priorytet obszarów (na podstawie analizy ryzyka):**
1. **Wysokie ryzyko regresji:** Generowanie AI (walidacja źródła), RLS (dostęp do danych), auth flow (OAuth callback)
2. **Średnie:** CRUD operations, paginacja, filtry, soft delete
3. **Niskie:** UI styling, formatowanie tekstu (jeśli brak logiki biznesowej)

**Maintenance:**
- Co sprint (lub 2 tygodnie):
  - Review scenariuszy E2E – usunięcie zduplikowanych
  - Refactor Page Objects (Playwright) dla lepszej maintainability
  - Aktualizacja fixtures po zmianach w schematach DB
- Quarterly:
  - Audyt pokrycia testów względem nowych feature'ów
  - Optymalizacja czasu wykonania (paralelizacja, selektywne uruchamianie)

---

## 9. Kryteria akceptacji testów

### 9.1 Kryteria wejścia (Entry Criteria)

- ✅ Kod przeszedł code review i został zaaprobowany
- ✅ Branch ma zieloną CI z poprzednich commitów (brak broken tests)
- ✅ Środowisko testowe jest dostępne i zasilone fixtures (`supabase/seed.test.sql`)
- ✅ Feature flag (jeśli dotyczy) jest włączony w środowisku testowym
- ✅ Dokumentacja API/UI (api-plan, ui-plan) jest zaktualizowana dla nowych funkcjonalności

### 9.2 Kryteria wyjścia (Exit Criteria)

- ✅ **100% scenariuszy krytycznych** (AUTH-01–08, GEN-01–04, LIB-01–06, DECK-01–04) – **PASSED**
- ✅ **0 błędów krytycznych** otwartych (blokujących główne flow)
- ✅ **≤ 2 błędy wysokie** (z akceptacją Product Owner/Tech Lead)
- ✅ **Pokrycie kodu ≥ 80%** dla `src/lib/validation/`, `src/lib/services/`, `src/pages/api/`
- ✅ **E2E Smoke Suite < 2% flakiness** w 3 kolejnych runs
- ✅ **A11y audit (Lighthouse) ≥ 90** dla Landing, Dashboard, Library, Generate
- ✅ **Performance:** LCP < 2.5s, FID < 100ms (desktop, Fast 3G)
- ✅ **Security checklist** (sekcja 4.5.2) – wszystkie items zaznaczone
- ✅ **Dokumentacja testów** zaktualizowana (nowe scenariusze mają ID i opis)

### 9.3 Metryki testowania (KPIs)

| Metryka | Cel | Pomiar | Częstotliwość |
|---------|-----|--------|---------------|
| Pokrycie kodu (coverage) | ≥ 80% dla `lib/`, `pages/api/` | Vitest + v8/istanbul | Każdy PR |
| Czas wykonania suite | Unit+Integration < 5min, E2E < 15min | CI logs, Playwright reporter | Każdy run |
| Flakiness rate (E2E) | < 2% | `failed_runs / total_runs * 100` | Tygodniowo |
| Defect escape rate | < 5% | `production_bugs_not_caught / total_bugs * 100` | Miesięcznie |
| Czas naprawy (MTTR) | Krytyczne < 24h, Wysokie < 72h | Issue lifecycle tracking | Per bug |
| Test automation % | ≥ 90% scenariuszy | `automated_scenarios / total_scenarios * 100` | Kwartalnie |

**Alerty:**
- Jeśli flakiness > 3% przez 2 tygodnie → priorytetowa stabilizacja testów
- Jeśli coverage spada poniżej 75% → code freeze dla nowych feature'ów do naprawy
- Jeśli MTTR dla krytycznych > 48h → eskalacja do Tech Lead

### 9.4 Akceptacja planu testów

- **Wykonalność:** Wszystkie scenariusze z sekcji 5 są zaimplementowane jako automatyczne testy (unit/integracja/E2E) lub są explicite pominięte z uzasadnieniem.  
- **Stabilność:** Flaki E2E < 2% (retry tylko tam, gdzie uzasadnione np. sieć).  
- **Czas:** Suite jednostkowa + integracyjna < 5 min w CI; E2E < 15 min (możliwy podział na krytyczne/smoke vs pełne).  
- **Pokrycie:** Priorytet dla `src/lib/validation/`, `src/lib/services/` (openrouter, batch-flashcard, flashcard), handlerów API – cel min. 80% dla modułów krytycznych (ustalany w zespole).  
- **Zielony build:** PR nie jest mergowany, jeśli testy w CI są czerwone (z wyjątkiem uzgodnionych wyłączeń czasowych).  
- **Dokumentacja:** Każdy nowy scenariusz ma ID (np. AUTH-xx, GEN-xx), krótki opis i oczekiwany rezultat; zmiany w planie testów są wersjonowane (np. w tym dokumencie).

---

## 10. Role i odpowiedzialności w procesie testowania

| Rola | Odpowiedzialność |
|------|-------------------|
| **Deweloper** | Pisanie i utrzymanie testów jednostkowych oraz integracyjnych powiązanych z własnym kodem; poprawa testów po wykryciu regresji. |
| **QA / SDET** | Projektowanie scenariuszy E2E, utrzymanie frameworka E2E (Playwright), testy dostępności i podstawowe wydajności; raportowanie błędów; przegląd planu testów. |
| **Tech Lead / Architect** | Priorytetyzacja obszarów testowych, definicja kryteriów akceptacji i progu pokrycia, decyzje co mockować w CI. |
| **Product / Stakeholder** | Akceptacja kryteriów biznesowych (np. flow cold start, limity, usunięcie konta) i priorytetów testów E2E. |

---

## 11. Procedury raportowania błędów i cykl życia defektu

### 11.1 Zawartość raportu

Każdy raport błędu powinien zawierać:

- **Tytuł:** Krótki, jednoznaczny opis (np. „DELETE /api/flashcards/:id zwraca 500 dla archiwizowanej fiszki”).  
- **Środowisko:** Przeglądarka/wersja, OS, wersja aplikacji lub commit (np. branch + hash).  
- **Kroki reprodukcji:** Numerowane kroki prowadzące do błędu.  
- **Oczekiwane zachowanie:** Zgodne z api-plan / ui-plan / auth-spec.  
- **Rzeczywiste zachowanie:** Komunikat błędu, stack trace, screenshot (dla UI).  
- **Załączniki:** Logi (np. response API), screenshoty, nagranie (dla E2E).  
- **Priorytet/Severity:** 
  - **Krytyczny:** Blokuje główny flow (np. brak logowania, crash app)
  - **Wysoki:** Funkcjonalność nie działa, workaround możliwy
  - **Średni:** Drobne problemy funkcjonalne lub UI
  - **Niski:** Kosmetyka, nice-to-have
- **Etykiety:** np. `auth`, `api-flashcards`, `generation`, `a11y`, `regression`.

**Szablon GitHub Issue:**
```markdown
## 🐛 Opis błędu
[Krótki opis problemu]

## 🔄 Kroki reprodukcji
1. [Krok 1]
2. [Krok 2]
3. [Krok 3]

## ✅ Oczekiwane zachowanie
[Co powinno się wydarzyć]

## ❌ Rzeczywiste zachowanie
[Co się rzeczywiście wydarzyło]

## 🖼️ Załączniki
[Screenshoty, logi, nagrania]

## 🌍 Środowisko
- Browser: [np. Chrome 120]
- OS: [np. macOS 14.2]
- Commit: [hash lub branch]

## 🏷️ Priorytet
[Krytyczny / Wysoki / Średni / Niski]
```

### 11.2 Ścieżka raportowania

- **Błędy z testów automatycznych:** Log z CI (np. GitHub Actions) + link do commita/brancha; ewentualnie utworzenie issue z szablonem „Bug” z sekcji powyżej.  
- **Błędy z testów ręcznych / E2E:** Issue w repozytorium (GitHub Issues lub inny przyjęty system) z wypełnionym szablonem.  
- **Regresje:** Powiązanie issue z commitem wprowadzającym zmianę; po naprawie – zamknięcie issue z referencją do commita fix.

### 11.3 Cykl życia defektu

```
[New] → [Confirmed] → [In Progress] → [Fixed] → [Verified] → [Closed]
              ↓                                        ↓
         [Won't Fix]                             [Reopened] → [In Progress]
              ↓
          [Closed]
```

**Stany:**
1. **New** – Zgłoszony, czeka na weryfikację (triage)
2. **Confirmed** – Zreprodukowany, przypisany do dewelopera, priorytet ustalony
3. **In Progress** – Deweloper pracuje nad naprawą
4. **Fixed** – Poprawka w kodzie (PR merged), czeka na weryfikację QA
5. **Verified** – QA potwierdził naprawę w środowisku testowym (lub dev)
6. **Closed** – Zweryfikowany w produkcji lub uznany za rozwiązany
7. **Reopened** – Regresja lub niepełna naprawa (powrót do In Progress)
8. **Won't Fix** – Uznane za poza zakresem / nie do naprawy / duplicate

**SLA (Service Level Agreement):**
- **Krytyczne:** Reakcja < 4h, naprawa < 24h
- **Wysokie:** Reakcja < 24h, naprawa < 72h
- **Średnie:** W ramach sprintu (np. < 2 tygodnie)
- **Niskie:** Backlog, priorytetyzacja w kolejnym planowaniu

### 11.4 Kryteria zamknięcia

- ✅ Błąd jest zreprodukowany i potwierdzony (np. test automatyczny lub kroki ręczne)
- ✅ Wprowadzona została poprawka (kod lub konfiguracja)
- ✅ Test regresji (nowy lub istniejący) przechodzi w CI
- ✅ QA zweryfikował naprawę w środowisku testowym
- ✅ Issue zostaje zamknięte z komentarzem podsumowującym rozwiązanie i linkiem do PR
- ✅ Jeśli regresja – dodano test automatyczny zapobiegający powtórzeniu (regression test)

### 11.5 Eskalacja

- Jeśli bug krytyczny nie jest naprawiony w SLA (24h) → eskalacja do Tech Lead
- Jeśli blokuje release → hot standup + pilny task force
- Jeśli recurring issue (3+ razy ten sam bug) → deep dive, analiza root cause, refactoring

---

**Koniec planu testów.**

---

## Appendix: Historia zmian

| Wersja | Data | Zmiany | Autor |
|--------|------|--------|-------|
| 1.0 | 2026-01-30 | Pierwotna wersja – MVP scope | QA/SDET |
| 1.1 | 2026-01-30 | Dodano: Analiza ryzyka (sekcja 2), Założenia/Gaps (sekcja 3.3), Kryteria wyjścia (sekcja 9.2), Metryki KPIs (sekcja 9.3), Strategia danych testowych (sekcja 6.4), Mock OpenRouter (sekcja 7.1), Strategia regresji (sekcja 8.1), Rozszerzony cykl życia defektu (sekcja 11.3), Security checklist OWASP (sekcja 4.5.2), State diagrams (sekcja 5.7) | QA/SDET |
| 1.2 | 2026-01-31 | Dodano: Globalna konwencja selektorów i prefiksy (7.2), konwencje Landing/Login, nota o fixture authenticatedPage, sekcja 7.3 Plan wdrożenia brakujących testów E2E (tabela scenariuszy P1–P3, uwagi do implementacji) | QA/SDET |
