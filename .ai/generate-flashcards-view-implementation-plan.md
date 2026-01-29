# Plan implementacji widoku Generate Flashcards

## 1. Przegląd

Widok "Generate Flashcards" umożliwia użytkownikom generowanie fiszek za pomocą AI na podstawie wklejonego tekstu. Jest to kluczowy element MVP aplikacji 10xCards, odpowiedzialny za:

- Wprowadzanie tekstu źródłowego do generacji fiszek
- Wybór języka i liczby fiszek do wygenerowania
- Podgląd wygenerowanych kart z możliwością edycji
- Selekcję i zapis wybranych fiszek do bazy danych
- Kontrolę limitów dziennych (tokeny i generacje)

Widok stanowi realizację głównej hipotezy produktowej - szybkie generowanie fiszek AI z ≥75% acceptance rate.

## 2. Routing widoku

**Ścieżka**: `/app/generate`

**Plik**: `src/pages/app/generate.astro`

**Layout**: `AppLayout` (chroniony, wymaga autentykacji)

## 3. Struktura komponentów

```
GenerateFlashcardsPage (Astro)
└── GenerateFlashcardsView (React, client:load)
    ├── LimitsWidget
    │   ├── ProgressBar (tokeny)
    │   ├── ProgressBar (generacje)
    │   └── CountdownTimer
    ├── GenerationForm
    │   ├── Textarea (input_text)
    │   ├── Select (language)
    │   ├── Slider (count)
    │   └── Button (generate)
    ├── LoadingOverlay (conditional)
    │   ├── Spinner
    │   └── Alert
    └── GeneratedCardsReview (conditional)
        ├── BatchActionBar
        │   ├── Checkbox (select all)
        │   ├── Badge (selected count)
        │   ├── Button (save selected)
        │   └── Button (cancel)
        └── Accordion
            └── FlashcardPreviewItem[] (AccordionItem)
                ├── AccordionTrigger
                │   ├── Checkbox
                │   └── CollapsedPreview (front/back truncated)
                └── AccordionContent
                    ├── Textarea (front - editable)
                    ├── Textarea (back - editable)
                    ├── TagSelector (Command/Combobox)
                    └── DifficultyBadge (read-only)
```

## 4. Szczegóły komponentów

### 4.1 GenerateFlashcardsView

- **Opis komponentu**: Główny kontener widoku, zarządza stanem całego flow generacji. Orkiestruje komunikację między formularzem, widgetem limitów i sekcją podglądu kart.

- **Główne elementy**: 
  - `<div>` container z flex layout
  - Warunkowe renderowanie sekcji w zależności od stanu (form/loading/review)
  - Toast notifications (Sonner)

- **Obsługiwane interakcje**:
  - Zmiana stanu widoku (idle → generating → reviewing → saved)
  - Obsługa globalnych błędów
  - Nawigacja po zapisie

- **Obsługiwana walidacja**: Brak bezpośredniej - delegowana do komponentów dzieci

- **Typy**:
  - `GenerationViewState`: `'idle' | 'generating' | 'reviewing' | 'saving'`
  - `GenerateFlashcardsResponseDTO`
  - `UserLimitsDTO`

- **Propsy**: Brak (top-level component)

---

### 4.2 LimitsWidget

- **Opis komponentu**: Persystentny widget wyświetlający aktualne limity użytkownika (tokeny i generacje) oraz czas do resetu. Odświeża dane co 1 minutę.

- **Główne elementy**:
  - `<Card>` container (Shadcn)
  - 2x `<Progress>` bars z etykietami
  - `<span>` z czasem do resetu (countdown)
  - `<RefreshCw>` icon button do manualnego odświeżenia

- **Obsługiwane interakcje**:
  - Auto-refresh co 60 sekund
  - Manual refresh on demand
  - Update po generacji (via callback)

- **Obsługiwana walidacja**: Brak

- **Typy**:
  - `UserLimitsDTO`
  - `LimitsWidgetProps`

- **Propsy**:
  ```typescript
  interface LimitsWidgetProps {
    limits: UserLimitsDTO | null;
    isLoading: boolean;
    onRefresh: () => void;
  }
  ```

---

### 4.3 GenerationForm

- **Opis komponentu**: Formularz wprowadzania danych do generacji fiszek. Zawiera textarea na tekst źródłowy, selector języka, slider liczby kart i przycisk generacji.

- **Główne elementy**:
  - `<form>` z onSubmit handler
  - `<Textarea>` (Shadcn) - input_text
  - `<Select>` (Shadcn) - language
  - `<Slider>` (Shadcn) - count
  - `<Button>` (Shadcn) - submit
  - `<Label>` dla każdego pola

- **Obsługiwane interakcje**:
  - Typing w textarea (debounced token estimation)
  - Zmiana języka
  - Przesuwanie slidera
  - Submit formularza

- **Obsługiwana walidacja**:
  - `input_text`: minLength: 100, maxLength: 50000
  - `language`: wymagane, z listy dostępnych
  - `count`: min: 1, max: 20
  - Przycisk disabled gdy: walidacja failed LUB limity przekroczone LUB isGenerating

- **Typy**:
  - `GenerationFormData`
  - `GenerationFormProps`

- **Propsy**:
  ```typescript
  interface GenerationFormProps {
    onSubmit: (data: GenerationFormData) => Promise<void>;
    isGenerating: boolean;
    isDisabled: boolean;
    availableTags: TagDTO[];
    estimatedTokens?: number;
  }
  ```

---

### 4.4 LoadingOverlay

- **Opis komponentu**: Overlay wyświetlany podczas generacji fiszek. Pokazuje spinner i komunikat informacyjny. Blokuje interakcję z formularzem.

- **Główne elementy**:
  - `<div>` overlay z backdrop blur
  - `<Spinner>` (animowany)
  - `<Alert>` (Shadcn) z tekstem "Generating flashcards... This usually takes 10-30 seconds."

- **Obsługiwane interakcje**: Brak (read-only)

- **Obsługiwana walidacja**: Brak

- **Typy**: Brak specyficznych

- **Propsy**:
  ```typescript
  interface LoadingOverlayProps {
    message?: string;
  }
  ```

---

### 4.5 GeneratedCardsReview

- **Opis komponentu**: Sekcja podglądu i edycji wygenerowanych fiszek. Umożliwia selekcję, edycję i batch save kart.

- **Główne elementy**:
  - `<div>` container
  - `<BatchActionBar>` component
  - `<Accordion>` (Shadcn) type="multiple"
  - Lista `<FlashcardPreviewItem>`

- **Obsługiwane interakcje**:
  - Select/deselect all
  - Save selected cards
  - Cancel (discard all)
  - Expand/collapse accordion items

- **Obsługiwana walidacja**:
  - Min 1 karta musi być zaznaczona do zapisu
  - Każda edytowana karta musi mieć niepuste front i back

- **Typy**:
  - `EditableGeneratedCard[]`
  - `GeneratedCardsReviewProps`

- **Propsy**:
  ```typescript
  interface GeneratedCardsReviewProps {
    batchId: string;
    cards: EditableGeneratedCard[];
    onCardsChange: (cards: EditableGeneratedCard[]) => void;
    onSave: (selectedCards: EditableGeneratedCard[]) => Promise<void>;
    onCancel: () => void;
    isSaving: boolean;
  }
  ```

---

### 4.6 BatchActionBar

- **Opis komponentu**: Pasek akcji batch dla wygenerowanych kart. Zawiera checkbox "select all", badge z liczbą wybranych oraz przyciski Save i Cancel.

- **Główne elementy**:
  - `<div>` sticky bar (top lub bottom)
  - `<Checkbox>` (Shadcn) - select all
  - `<Badge>` (Shadcn) - selected count
  - `<Button>` primary - "Save Selected (X)"
  - `<Button>` secondary/outline - "Cancel"

- **Obsługiwane interakcje**:
  - Toggle select all
  - Click save
  - Click cancel

- **Obsługiwana walidacja**:
  - Save disabled gdy selectedCount === 0

- **Typy**:
  - `BatchActionBarProps`

- **Propsy**:
  ```typescript
  interface BatchActionBarProps {
    totalCount: number;
    selectedCount: number;
    allSelected: boolean;
    onSelectAllChange: (checked: boolean) => void;
    onSave: () => void;
    onCancel: () => void;
    isSaving: boolean;
  }
  ```

---

### 4.7 FlashcardPreviewItem

- **Opis komponentu**: Pojedynczy item w accordion reprezentujący wygenerowaną fiszkę. W stanie collapsed pokazuje skrócony podgląd, w stanie expanded umożliwia pełną edycję.

- **Główne elementy**:
  - `<AccordionItem>` (Shadcn)
  - `<AccordionTrigger>`:
    - `<Checkbox>` - selection
    - `<div>` collapsed preview (front: 80 chars, back: 80 chars)
    - `<Badge>` difficulty
  - `<AccordionContent>`:
    - `<Textarea>` front (editable)
    - `<Textarea>` back (editable)
    - `<TagSelector>` (Command component)
    - Source excerpt preview (read-only)

- **Obsługiwane interakcje**:
  - Toggle selection checkbox
  - Expand/collapse accordion
  - Edit front text
  - Edit back text
  - Add/remove tags

- **Obsługiwana walidacja**:
  - front: minLength: 1 (after trim)
  - back: minLength: 1 (after trim)
  - Visual indicator (border red) gdy pole niepoprawne

- **Typy**:
  - `EditableGeneratedCard`
  - `FlashcardPreviewItemProps`

- **Propsy**:
  ```typescript
  interface FlashcardPreviewItemProps {
    card: EditableGeneratedCard;
    index: number;
    isSelected: boolean;
    onSelectionChange: (index: number, selected: boolean) => void;
    onCardChange: (index: number, card: EditableGeneratedCard) => void;
    availableTags: TagDTO[];
  }
  ```

---

### 4.8 TagSelector

- **Opis komponentu**: Komponent do wyboru tagów używający Shadcn Command (combobox) pattern. Pozwala na wyszukiwanie i multi-select tagów z predefiniowanej listy.

- **Główne elementy**:
  - `<Popover>` (Shadcn) container
  - `<Button>` trigger z wyświetlonymi tagami
  - `<Command>` (Shadcn):
    - `<CommandInput>` search
    - `<CommandList>`
    - `<CommandItem>` dla każdego taga

- **Obsługiwane interakcje**:
  - Open/close popover
  - Search tags by name
  - Select/deselect tag
  - Clear all tags

- **Obsługiwana walidacja**: Brak (tagi opcjonalne)

- **Typy**:
  - `TagDTO`
  - `TagReference`
  - `TagSelectorProps`

- **Propsy**:
  ```typescript
  interface TagSelectorProps {
    selectedTags: TagReference[];
    availableTags: TagDTO[];
    onTagsChange: (tags: TagReference[]) => void;
    disabled?: boolean;
  }
  ```

---

### 4.9 CountdownTimer

- **Opis komponentu**: Komponent wyświetlający odliczanie do resetu limitów. Formatuje czas w formacie "Xh Ym" lub "Ym Zs".

- **Główne elementy**:
  - `<span>` z tekstem "Resets in {time}"

- **Obsługiwane interakcje**:
  - Auto-update co sekundę

- **Obsługiwana walidacja**: Brak

- **Typy**:
  - `CountdownTimerProps`

- **Propsy**:
  ```typescript
  interface CountdownTimerProps {
    resetAt: string; // ISO date string
  }
  ```

## 5. Typy

### 5.1 Typy z API (istniejące w `src/types.ts`)

```typescript
// Request types
interface GenerateFlashcardsCommand {
  input_text: string;
  language: string;
  count: number;
  available_tag_ids: string[];
}

interface SaveBatchCommand {
  batch_id: string;
  cards: BatchCardData[];
}

interface BatchCardData {
  front: string;
  back: string;
  tag_ids: string[];
  deck_ids?: string[];
  source_metadata: SourceMetadata;
}

// Response types
interface GenerateFlashcardsResponseDTO {
  batch_id: string;
  cards: GeneratedCardDTO[];
  tokens_used: number;
  remaining_quota: RemainingQuotaDTO;
}

interface GeneratedCardDTO {
  front: string;
  back: string;
  suggested_tags: TagReference[];
  source: SourceMetadata;
  estimated_difficulty: number;
}

interface SaveBatchResponseDTO {
  created: number;
  cards: SavedCardDTO[];
}

interface UserLimitsDTO {
  date: string;
  tokens: {
    used: number;
    limit: number;
    remaining: number;
  };
  generations: {
    used: number;
    limit: number;
    remaining: number;
  };
  reset_at: string;
}

interface RemainingQuotaDTO {
  tokens: number;
  generations: number;
}

interface TagDTO {
  id: string;
  name: string;
  is_active: boolean;
  created_at: string;
}

interface TagReference {
  id: string;
  name: string;
}

interface SourceMetadata {
  excerpt: string;
  offsets: {
    start: number;
    end: number;
  };
}
```

### 5.2 Typy ViewModels (nowe, do utworzenia)

```typescript
// Lokalizacja: src/components/generate/types.ts

/**
 * Stan formularza generacji
 */
interface GenerationFormData {
  inputText: string;
  language: string;
  count: number;
  selectedTagIds: string[];
}

/**
 * Rozszerzony typ karty z możliwością edycji
 */
interface EditableGeneratedCard extends GeneratedCardDTO {
  /** Unikalny index w batch */
  index: number;
  /** Czy karta jest zaznaczona do zapisu */
  isSelected: boolean;
  /** Edytowany front (może różnić się od oryginalnego) */
  editedFront: string;
  /** Edytowany back (może różnić się od oryginalnego) */
  editedBack: string;
  /** Edytowane tagi (może różnić się od suggested_tags) */
  editedTags: TagReference[];
  /** Czy karta była edytowana */
  isDirty: boolean;
  /** Błędy walidacji */
  validationErrors: {
    front?: string;
    back?: string;
  };
}

/**
 * Stan całego widoku generacji
 */
type GenerationViewState = 
  | 'idle'        // Formularz gotowy do użycia
  | 'generating'  // Trwa generacja AI
  | 'reviewing'   // Podgląd i edycja wygenerowanych kart
  | 'saving';     // Trwa zapis wybranych kart

/**
 * Wynik operacji generacji
 */
interface GenerationResult {
  batchId: string;
  cards: EditableGeneratedCard[];
  tokensUsed: number;
  remainingQuota: RemainingQuotaDTO;
}

/**
 * Dostępne języki generacji
 */
type SupportedLanguage = 'en' | 'pl' | 'de' | 'es' | 'fr';

interface LanguageOption {
  value: SupportedLanguage;
  label: string;
}
```

## 6. Zarządzanie stanem

### 6.1 Custom Hook: `useGenerateFlashcards`

**Lokalizacja**: `src/components/generate/hooks/useGenerateFlashcards.ts`

**Cel**: Centralne zarządzanie stanem widoku generacji fiszek.

```typescript
interface UseGenerateFlashcardsReturn {
  // Stan widoku
  viewState: GenerationViewState;
  
  // Dane formularza
  formData: GenerationFormData;
  setFormData: (data: Partial<GenerationFormData>) => void;
  
  // Wygenerowane karty
  batchId: string | null;
  cards: EditableGeneratedCard[];
  updateCard: (index: number, updates: Partial<EditableGeneratedCard>) => void;
  toggleCardSelection: (index: number) => void;
  selectAllCards: (selected: boolean) => void;
  
  // Computed
  selectedCards: EditableGeneratedCard[];
  selectedCount: number;
  hasValidationErrors: boolean;
  
  // Akcje
  generate: () => Promise<void>;
  saveSelected: () => Promise<void>;
  cancel: () => void;
  reset: () => void;
  
  // Stan operacji
  isGenerating: boolean;
  isSaving: boolean;
  error: string | null;
}

function useGenerateFlashcards(
  initialTags: TagDTO[]
): UseGenerateFlashcardsReturn;
```

**Wewnętrzna implementacja**:
- `useState` dla formData, viewState, batchId, cards, error
- `useCallback` dla wszystkich akcji
- `useMemo` dla computed values (selectedCards, selectedCount, hasValidationErrors)
- Integracja z API via fetch

---

### 6.2 Custom Hook: `useUserLimits`

**Lokalizacja**: `src/components/generate/hooks/useUserLimits.ts`

**Cel**: Pobieranie i odświeżanie limitów użytkownika.

```typescript
interface UseUserLimitsReturn {
  limits: UserLimitsDTO | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  isWithinLimits: boolean;
}

function useUserLimits(
  refreshInterval?: number // default: 60000 (1 min)
): UseUserLimitsReturn;
```

**Wewnętrzna implementacja**:
- `useState` dla limits, isLoading, error
- `useEffect` z interval dla auto-refresh
- `useCallback` dla refetch
- `useMemo` dla isWithinLimits

---

### 6.3 Custom Hook: `useAvailableTags`

**Lokalizacja**: `src/components/generate/hooks/useAvailableTags.ts`

**Cel**: Pobieranie aktywnych tagów.

```typescript
interface UseAvailableTagsReturn {
  tags: TagDTO[];
  isLoading: boolean;
  error: string | null;
}

function useAvailableTags(): UseAvailableTagsReturn;
```

## 7. Integracja API

### 7.1 GET /api/users/me/limits

**Cel**: Pobranie aktualnych limitów użytkownika

**Typ żądania**: Brak body (GET)

**Typ odpowiedzi**: `UserLimitsDTO`

**Wywołanie**:
```typescript
const response = await fetch('/api/users/me/limits');
const limits: UserLimitsDTO = await response.json();
```

**Obsługa błędów**:
- 401: Redirect do login
- 500: Wyświetl toast error, retry

---

### 7.2 GET /api/tags?is_active=true

**Cel**: Pobranie listy aktywnych tagów

**Typ żądania**: Query params

**Typ odpowiedzi**: `TagsListResponseDTO`

**Wywołanie**:
```typescript
const response = await fetch('/api/tags?is_active=true');
const { tags }: TagsListResponseDTO = await response.json();
```

---

### 7.3 POST /api/flashcards/generate

**Cel**: Wygenerowanie fiszek z AI

**Typ żądania**: `GenerateFlashcardsCommand`
```typescript
{
  input_text: string;      // 100-50000 znaków
  language: string;        // 'en' | 'pl' | ...
  count: number;           // 1-20
  available_tag_ids: string[];
}
```

**Typ odpowiedzi**: `GenerateFlashcardsResponseDTO`
```typescript
{
  batch_id: string;
  cards: GeneratedCardDTO[];
  tokens_used: number;
  remaining_quota: RemainingQuotaDTO;
}
```

**Wywołanie**:
```typescript
const response = await fetch('/api/flashcards/generate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(command)
});
```

**Obsługa błędów**:
- 400: Wyświetl walidacyjne błędy inline
- 422: Wyświetl szczegóły błędu walidacji
- 429: Wyświetl countdown do resetu, disable form
- 503: Wyświetl komunikat o timeout, opcja retry

---

### 7.4 POST /api/flashcards/batch

**Cel**: Zapisanie wybranych fiszek

**Typ żądania**: `SaveBatchCommand`
```typescript
{
  batch_id: string;
  cards: BatchCardData[];
}
```

**Typ odpowiedzi**: `SaveBatchResponseDTO`
```typescript
{
  created: number;
  cards: SavedCardDTO[];
}
```

**Wywołanie**:
```typescript
const response = await fetch('/api/flashcards/batch', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(command)
});
```

**Obsługa błędów**:
- 400: Wyświetl błędy walidacji
- 404: Batch not found (sesja wygasła) - prompt do ponownej generacji
- 422: Source validation failed - wyświetl szczegóły

## 8. Interakcje użytkownika

### 8.1 Flow główny

| Interakcja | Element | Rezultat |
|------------|---------|----------|
| Wklejenie/wpisanie tekstu | Textarea | Update formData.inputText, debounced token estimation |
| Wybór języka | Select | Update formData.language |
| Zmiana liczby kart | Slider | Update formData.count |
| Klik "Generate" | Button | Wywołanie API, przejście do stanu 'generating' |

### 8.2 Flow podglądu kart

| Interakcja | Element | Rezultat |
|------------|---------|----------|
| Klik checkbox karty | FlashcardPreviewItem | Toggle isSelected |
| Klik accordion trigger | FlashcardPreviewItem | Expand/collapse content |
| Edycja front | Textarea | Update editedFront, set isDirty |
| Edycja back | Textarea | Update editedBack, set isDirty |
| Zmiana tagów | TagSelector | Update editedTags, set isDirty |
| Klik "Select All" | BatchActionBar | Toggle wszystkie karty |
| Klik "Save Selected" | BatchActionBar | Wywołanie batch save API |
| Klik "Cancel" | BatchActionBar | Reset do stanu 'idle' |

### 8.3 Flow limitów

| Interakcja | Element | Rezultat |
|------------|---------|----------|
| Auto-refresh (1 min) | LimitsWidget | Fetch nowych limitów |
| Klik refresh icon | LimitsWidget | Natychmiastowy fetch |
| Po generacji | System | Update limitów z response |

## 9. Warunki i walidacja

### 9.1 Walidacja formularza (client-side)

| Pole | Warunek | Komunikat błędu | Wpływ na UI |
|------|---------|-----------------|-------------|
| input_text | length >= 100 | "Minimum 100 characters required" | Button disabled, error message |
| input_text | length <= 50000 | "Maximum 50,000 characters allowed" | Button disabled, error message |
| language | required | "Language is required" | Button disabled |
| count | >= 1 | "At least 1 flashcard required" | Slider min |
| count | <= 20 | "Maximum 20 flashcards" | Slider max |

### 9.2 Walidacja limitów

| Warunek | Komunikat | Wpływ na UI |
|---------|-----------|-------------|
| tokens.remaining <= 0 | "Token limit exceeded" | Form disabled, countdown shown |
| generations.remaining <= 0 | "Generation limit exceeded" | Form disabled, countdown shown |

### 9.3 Walidacja edycji kart

| Pole | Warunek | Komunikat | Wpływ na UI |
|------|---------|-----------|-------------|
| editedFront | trim().length >= 1 | "Front cannot be empty" | Red border, cannot save |
| editedBack | trim().length >= 1 | "Back cannot be empty" | Red border, cannot save |

### 9.4 Walidacja zapisu

| Warunek | Komunikat | Wpływ na UI |
|---------|-----------|-------------|
| selectedCount >= 1 | "Select at least one card" | Save button disabled |
| No validation errors | - | Save button disabled if errors exist |

### 9.5 Schema Zod (client-side)

```typescript
// src/components/generate/validation.ts
import { z } from 'zod';

export const GenerationFormSchema = z.object({
  inputText: z
    .string()
    .min(100, 'Minimum 100 characters required')
    .max(50000, 'Maximum 50,000 characters allowed'),
  language: z.string().min(1, 'Language is required'),
  count: z.number().int().min(1).max(20),
  selectedTagIds: z.array(z.string().uuid())
});

export const EditedCardSchema = z.object({
  editedFront: z.string().min(1, 'Front cannot be empty'),
  editedBack: z.string().min(1, 'Back cannot be empty')
});
```

## 10. Obsługa błędów

### 10.1 Błędy sieciowe

| Scenariusz | Obsługa |
|------------|---------|
| Network offline | Toast: "No internet connection. Check your network and try again." |
| Request timeout | Toast: "Request timed out. Please try again." + opcja retry |
| Server unreachable | Toast: "Server unavailable. Please try again later." |

### 10.2 Błędy HTTP

| Kod | Scenariusz | Obsługa |
|-----|------------|---------|
| 401 | Nieautoryzowany | Redirect do `/login` z return URL |
| 400 | Nieprawidłowe dane | Inline errors przy odpowiednich polach |
| 422 | Walidacja failed | Toast z szczegółami błędu |
| 429 | Rate limit | Disable form, wyświetl countdown timer |
| 500 | Server error | Toast: "An error occurred. Please try again." |
| 503 | AI service unavailable | Toast: "AI service temporarily unavailable. Please try again in a moment." + retry button |

### 10.3 Błędy specyficzne dla widoku

| Scenariusz | Obsługa |
|------------|---------|
| Batch not found (404 na save) | Toast: "Session expired. Please generate flashcards again." + reset to idle |
| Source validation failed | Toast z szczegółami, highlight problematycznych kart |
| Empty selection on save | Button disabled, tooltip: "Select at least one card to save" |
| All cards have validation errors | Save disabled, prompt to fix errors |

### 10.4 Stany UI dla błędów

```typescript
interface ErrorState {
  type: 'network' | 'validation' | 'server' | 'rate_limit';
  message: string;
  details?: Record<string, string>;
  retryable: boolean;
  resetAt?: string; // dla rate_limit
}
```

## 11. Kroki implementacji

### Faza 1: Przygotowanie struktury

1. **Utworzenie strony Astro**
   - Utwórz `src/pages/app/generate.astro`
   - Dodaj import AppLayout
   - Dodaj placeholder React component z `client:load`

2. **Utworzenie struktury katalogów**
   - Utwórz `src/components/generate/`
   - Utwórz `src/components/generate/hooks/`
   - Utwórz `src/components/generate/types.ts`
   - Utwórz `src/components/generate/validation.ts`

3. **Definicja typów**
   - Zdefiniuj `GenerationFormData`
   - Zdefiniuj `EditableGeneratedCard`
   - Zdefiniuj `GenerationViewState`
   - Zdefiniuj props interfaces dla wszystkich komponentów

### Faza 2: Implementacja hooków

4. **Implementacja `useUserLimits`**
   - Fetch limitów z API
   - Auto-refresh co 60s
   - Computed `isWithinLimits`

5. **Implementacja `useAvailableTags`**
   - Fetch aktywnych tagów
   - Cache w state

6. **Implementacja `useGenerateFlashcards`**
   - State management dla całego flow
   - Integracja z generate i batch API
   - Transformacja danych (GeneratedCardDTO → EditableGeneratedCard)

### Faza 3: Implementacja komponentów UI (bottom-up)

7. **CountdownTimer**
   - Prosty timer z formatowaniem
   - Update co sekundę

8. **TagSelector**
   - Command component z search
   - Multi-select functionality

9. **LimitsWidget**
   - Progress bars dla tokens i generations
   - Integracja z CountdownTimer

10. **LoadingOverlay**
    - Spinner i Alert component
    - Backdrop z blur

11. **FlashcardPreviewItem**
    - Accordion item z checkbox
    - Collapsed preview (truncated)
    - Expanded editor (textareas + TagSelector)

12. **BatchActionBar**
    - Select all checkbox
    - Selected count badge
    - Save i Cancel buttons

13. **GeneratedCardsReview**
    - Accordion container
    - Map przez FlashcardPreviewItem
    - Integracja z BatchActionBar

14. **GenerationForm**
    - Textarea z character count
    - Language select
    - Count slider
    - Generate button z walidacją

### Faza 4: Integracja i główny komponent

15. **GenerateFlashcardsView**
    - Połączenie wszystkich komponentów
    - Conditional rendering na podstawie viewState
    - Toast notifications (Sonner)
    - Error boundary

16. **Integracja ze stroną Astro**
    - Przekazanie props z SSR (jeśli potrzebne)
    - Finalizacja `client:load`

### Faza 5: Walidacja i obsługa błędów

17. **Implementacja walidacji Zod**
    - GenerationFormSchema
    - EditedCardSchema
    - Integracja z formularzem

18. **Implementacja obsługi błędów**
    - Error boundary dla całego widoku
    - Toast messages dla różnych scenariuszy
    - Rate limit countdown UI

### Faza 6: UX i optymalizacje

19. **Debounced token estimation**
    - Estymacja na podstawie tekstu
    - Wyświetlenie przed generacją

20. **Auto-expand first card**
    - Po wygenerowaniu automatycznie expand pierwszej karty

21. **Success flow**
    - Toast "X flashcards saved!" z linkiem do Library
    - Reset formularza po sukcesie

22. **Accessibility**
    - ARIA labels dla wszystkich pól
    - Keyboard navigation dla accordion
    - Focus management

### Faza 7: Testy i finalizacja

23. **Testy jednostkowe hooków**
    - Test `useGenerateFlashcards`
    - Test `useUserLimits`

24. **Testy komponentów**
    - Snapshot tests dla UI components
    - Interaction tests dla formularza

25. **E2E testy flow**
    - Happy path: generate → review → save
    - Error scenarios
    - Rate limiting

26. **Code review i cleanup**
    - Usunięcie console.log
    - Optymalizacja re-renderów
    - Dokumentacja komponentów
