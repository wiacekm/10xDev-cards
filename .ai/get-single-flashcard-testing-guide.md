# GET /api/flashcards/:id - Testing Guide

## Implementacja zakończona

Endpoint został w pełni zaimplementowany zgodnie z planem implementacji:

### ✅ Zrealizowane komponenty:

1. **Validation Schema** (`src/lib/validation/flashcard.validation.ts`)
   - `GetFlashcardParamsSchema` - walidacja UUID w parametrze path

2. **Service Layer** (`src/lib/services/flashcard.service.ts`)
   - `getFlashcardById()` - pobieranie fiszki z pełnymi szczegółami
   - Zoptymalizowane zapytanie z joinami (tags, decks, backups)
   - Transformacja do `FlashcardDetailDTO`

3. **API Endpoint** (`src/pages/api/flashcards/[id].ts`)
   - GET handler z pełną obsługą błędów
   - Autentykacja przez `context.locals.supabase`
   - Standardowe formaty odpowiedzi

---

## Plan Testów Manualnych

### Test 1: Autentykacja (401 Unauthorized)

**Cel:** Sprawdzenie, czy endpoint wymaga autentykacji

**Kroki:**
```bash
# Test bez ciasteczka sesji
curl -X GET http://localhost:4321/api/flashcards/550e8400-e29b-41d4-a716-446655440000
```

**Oczekiwany wynik:**
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  },
  "timestamp": "2026-01-28T..."
}
```
**Status:** `401`

---

### Test 2: Walidacja UUID (400 Bad Request)

**Cel:** Sprawdzenie walidacji formatu UUID

**Kroki:**
```bash
# Test z nieprawidłowym UUID
curl -X GET http://localhost:4321/api/flashcards/invalid-uuid \
  --cookie "sb-access-token=YOUR_TOKEN"
```

**Oczekiwany wynik:**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid flashcard ID format",
    "details": [...]
  },
  "timestamp": "2026-01-28T..."
}
```
**Status:** `400`

---

### Test 3: Fiszka nie znaleziona (404 Not Found)

**Cel:** Sprawdzenie obsługi nieistniejącej fiszki

**Kroki:**
```bash
# Test z prawidłowym UUID, ale nieistniejącą fiszką
curl -X GET http://localhost:4321/api/flashcards/00000000-0000-0000-0000-000000000000 \
  --cookie "sb-access-token=YOUR_TOKEN"
```

**Oczekiwany wynik:**
```json
{
  "error": {
    "code": "FLASHCARD_NOT_FOUND",
    "message": "Flashcard not found or you do not have permission to access it"
  },
  "timestamp": "2026-01-28T..."
}
```
**Status:** `404`

---

### Test 4: Pobieranie własnej fiszki (200 OK)

**Cel:** Sprawdzenie poprawnego pobierania fiszki

**Przygotowanie:**
1. Zaloguj się jako użytkownik A
2. Utwórz fiszkę przez POST /api/flashcards lub użyj istniejącej
3. Zapisz ID fiszki

**Kroki:**
```bash
# Test pobrania własnej fiszki
curl -X GET http://localhost:4321/api/flashcards/{FLASHCARD_ID} \
  --cookie "sb-access-token=YOUR_TOKEN"
```

**Oczekiwany wynik:**
```json
{
  "id": "uuid",
  "front": "Pytanie",
  "back": "Odpowiedź",
  "tags": [
    { "id": "uuid", "name": "tag1" },
    { "id": "uuid", "name": "tag2" }
  ],
  "decks": [
    { "id": "uuid", "name": "deck1" }
  ],
  "source_metadata": null,
  "generation_batch_id": null,
  "state": "new",
  "stability": 0,
  "difficulty": 0,
  "reps": 0,
  "lapses": 0,
  "due": null,
  "last_review": null,
  "is_archived": false,
  "has_backup": false,
  "created_at": "2026-01-28T...",
  "updated_at": "2026-01-28T..."
}
```
**Status:** `200`

**Weryfikacja:**
- ✅ Wszystkie pola obecne
- ✅ Tags i decks jako tablice obiektów
- ✅ FSRS state (stability, difficulty, reps, lapses)
- ✅ has_backup = false dla nowej fiszki
- ✅ Timestampy w formacie ISO 8601

---

### Test 5: Fiszka z tagami i deckami

**Cel:** Sprawdzenie poprawności joinów

**Przygotowanie:**
1. Utwórz fiszkę z 2-3 tagami
2. Dodaj fiszkę do 1-2 decków

**Kroki:**
```bash
curl -X GET http://localhost:4321/api/flashcards/{FLASHCARD_ID} \
  --cookie "sb-access-token=YOUR_TOKEN"
```

**Weryfikacja:**
- ✅ Tablica `tags` zawiera wszystkie przypisane tagi
- ✅ Każdy tag ma `id` i `name`
- ✅ Tablica `decks` zawiera wszystkie przypisane decki
- ✅ Każdy deck ma `id` i `name`

---

### Test 6: Fiszka wygenerowana przez AI

**Cel:** Sprawdzenie source_metadata dla fiszek AI

**Przygotowanie:**
1. Wygeneruj fiszki przez POST /api/flashcards/generate
2. Zapisz batch przez POST /api/flashcards/batch
3. Zapisz ID jednej z fiszek

**Kroki:**
```bash
curl -X GET http://localhost:4321/api/flashcards/{AI_FLASHCARD_ID} \
  --cookie "sb-access-token=YOUR_TOKEN"
```

**Weryfikacja:**
- ✅ `source_metadata` nie jest null
- ✅ `source_metadata.excerpt` zawiera tekst
- ✅ `source_metadata.offsets.start` i `.end` są liczbami
- ✅ `generation_batch_id` jest UUID

---

### Test 7: Fiszka z backupem

**Cel:** Sprawdzenie wykrywania backupu

**Przygotowanie:**
1. Utwórz fiszkę
2. Zmodyfikuj fiszkę (PATCH), aby utworzyć backup
3. Natychmiast pobierz (w ciągu 24h)

**Kroki:**
```bash
curl -X GET http://localhost:4321/api/flashcards/{FLASHCARD_ID} \
  --cookie "sb-access-token=YOUR_TOKEN"
```

**Weryfikacja:**
- ✅ `has_backup` = true
- ✅ Inne pola poprawne

---

### Test 8: Bezpieczeństwo - Cross-user access

**Cel:** Sprawdzenie RLS policies

**Przygotowanie:**
1. Zaloguj się jako użytkownik A
2. Utwórz fiszkę (zapisz ID)
3. Zaloguj się jako użytkownik B

**Kroki:**
```bash
# Użytkownik B próbuje pobrać fiszkę użytkownika A
curl -X GET http://localhost:4321/api/flashcards/{USER_A_FLASHCARD_ID} \
  --cookie "sb-access-token=USER_B_TOKEN"
```

**Oczekiwany wynik:**
```json
{
  "error": {
    "code": "FLASHCARD_NOT_FOUND",
    "message": "Flashcard not found or you do not have permission to access it"
  },
  "timestamp": "2026-01-28T..."
}
```
**Status:** `404`

**Uwaga:** Celowo zwracamy 404, a nie 403, aby nie ujawniać istnienia fiszki.

---

### Test 9: Fiszka zarchiwizowana

**Cel:** Sprawdzenie is_archived flag

**Przygotowanie:**
1. Utwórz fiszkę
2. Zarchiwizuj przez DELETE /api/flashcards/:id

**Kroki:**
```bash
curl -X GET http://localhost:4321/api/flashcards/{ARCHIVED_FLASHCARD_ID} \
  --cookie "sb-access-token=YOUR_TOKEN"
```

**Weryfikacja:**
- ✅ Fiszka jest zwracana (nie 404)
- ✅ `is_archived` = true

---

### Test 10: FSRS State dla recenzowanej fiszki

**Cel:** Sprawdzenie FSRS parametrów po nauce

**Przygotowanie:**
1. Utwórz fiszkę
2. Przeprowadź kilka sesji nauki
3. Fiszka powinna mieć state != 'new'

**Kroki:**
```bash
curl -X GET http://localhost:4321/api/flashcards/{REVIEWED_FLASHCARD_ID} \
  --cookie "sb-access-token=YOUR_TOKEN"
```

**Weryfikacja:**
- ✅ `state` = "learning" | "review" | "relearning"
- ✅ `stability` > 0
- ✅ `difficulty` > 0
- ✅ `reps` > 0
- ✅ `due` jest ISO timestamp (przyszła data)
- ✅ `last_review` jest ISO timestamp (przeszła data)

---

## Checklist Weryfikacji

### Funkcjonalność
- [ ] Test 1: 401 dla niezalogowanego
- [ ] Test 2: 400 dla nieprawidłowego UUID
- [ ] Test 3: 404 dla nieistniejącej fiszki
- [ ] Test 4: 200 dla istniejącej fiszki
- [ ] Test 5: Poprawne joiny (tags, decks)
- [ ] Test 6: source_metadata dla AI-generated
- [ ] Test 7: has_backup detection

### Bezpieczeństwo
- [ ] Test 8: Brak dostępu do fiszek innych użytkowników
- [ ] RLS policies aktywne
- [ ] UUID validation prevents injection

### Wydajność
- [ ] Czas odpowiedzi < 200ms (p95)
- [ ] Tylko 1 zapytanie SQL (nie 4 osobne)
- [ ] Brak N+1 query issues

### Format odpowiedzi
- [ ] Wszystkie pola FlashcardDetailDTO obecne
- [ ] Timestampy w ISO 8601
- [ ] Tags i decks jako tablice
- [ ] Null handling dla opcjonalnych pól

### Obsługa błędów
- [ ] Standardowy format ErrorResponse
- [ ] Poprawne kody HTTP
- [ ] Jasne komunikaty błędów
- [ ] Brak wrażliwych danych w errorach

---

## Integracja z Frontend

### Przykład użycia w React:

```typescript
import type { FlashcardDetailDTO, ErrorResponse } from '@/types';

async function fetchFlashcard(id: string): Promise<FlashcardDetailDTO> {
  const response = await fetch(`/api/flashcards/${id}`, {
    credentials: 'include' // Wyślij ciasteczka sesji
  });

  if (!response.ok) {
    const error: ErrorResponse = await response.json();
    throw new Error(error.error.message);
  }

  return response.json();
}

// Użycie:
try {
  const flashcard = await fetchFlashcard('550e8400-...');
  console.log(flashcard.front, flashcard.back);
  console.log('Tags:', flashcard.tags.map(t => t.name).join(', '));
} catch (error) {
  console.error('Failed to fetch flashcard:', error);
}
```

---

## Monitoring w Produkcji

### Metryki do śledzenia:

1. **Latencja:**
   - p50 < 50ms
   - p95 < 200ms
   - p99 < 500ms

2. **Error Rate:**
   - 4xx errors < 5% (validation/not found)
   - 5xx errors < 0.1% (internal errors)

3. **Throughput:**
   - RPS (requests per second)
   - Peak vs. average load

4. **Database:**
   - Query duration
   - Connection pool usage
   - Index hit rate

### Alerty:

- ⚠️ p95 latency > 500ms
- 🚨 5xx error rate > 1%
- 🚨 Database connection pool > 80%

---

## Status Implementacji

✅ **Implementacja zakończona**
- Validation schema
- Service layer z zoptymalizowanymi queries
- API endpoint z pełną obsługą błędów
- Build bez błędów
- Linter bez ostrzeżeń

📝 **Dokumentacja:**
- Komentarze w kodzie
- JSDoc dla funkcji
- Ten dokument testowy

🧪 **Do wykonania:**
- Testy manualne po uruchomieniu serwera
- Testy integracyjne z frontend
- Performance testing

---

## Podsumowanie

Endpoint GET /api/flashcards/:id został w pełni zaimplementowany zgodnie z planem.
Implementacja zawiera:

1. ✅ Walidację UUID path parametru
2. ✅ Autentykację i autoryzację
3. ✅ Zoptymalizowane zapytanie SQL (1 query zamiast 4)
4. ✅ Transformację do FlashcardDetailDTO
5. ✅ Pełną obsługę błędów (401, 400, 404, 500)
6. ✅ Weryfikację backup status
7. ✅ Integrację z RLS policies
8. ✅ Zgodność z projektowymi wzorcami

Endpoint jest gotowy do testów manualnych i integracji z frontend.
