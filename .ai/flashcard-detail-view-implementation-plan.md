# Plan implementacji widoku Flashcard Detail

## 1. Przegląd

Widok Flashcard Detail (`/app/library/:id`) to szczegółowy widok pojedynczej fiszki umożliwiający jej przeglądanie i edycję. Widok prezentuje pełne dane fiszki wraz z metadanymi FSRS, tagami, talią, źródłem pochodzenia oraz historią wersji. Użytkownik może edytować treść fiszki w formacie Markdown, zarządzać przypisanymi tagami i taliami, a także przywrócić poprzednią wersję fiszki (rollback) lub ją usunąć.

Główne funkcjonalności:
- Wyświetlanie i edycja treści fiszki (front/back) z podglądem Markdown
- Zarządzanie tagami (search-and-match)
- Przypisywanie fiszki do talii
- Wyświetlanie źródła generacji AI (collapsible)
- Wyświetlanie stanu FSRS (state, due, reps)
- Przywracanie poprzedniej wersji (rollback)
- Usuwanie fiszki (soft delete)

## 2. Routing widoku

**Ścieżka**: `/app/library/[id]`

**Plik strony**: `src/pages/app/library/[id].astro`

**Parametry URL**:
- `id` - UUID fiszki (wymagany, walidacja UUID v4)

**Dynamiczny routing Astro**:
```
src/pages/app/library/[id].astro
```

## 3. Struktura komponentów

```
FlashcardDetailPage (Astro)
└── FlashcardDetail (React, client:load)
    └── QueryClientProvider
        └── FlashcardDetailContent
            ├── Breadcrumbs
            ├── FlashcardDetailHeader
            │   └── ActionDropdownMenu
            │       ├── "View History" option
            │       └── "Rollback" option
            ├── FlashcardForm
            │   ├── ContentSection
            │   │   ├── MarkdownEditor (front)
            │   │   └── MarkdownEditor (back)
            │   ├── TagsSection
            │   │   └── TagSelector
            │   └── DecksSection
            │       └── DeckSelector
            ├── SourceSection (Accordion)
            ├── FSRSInfoSection
            └── ActionButtons
                ├── SaveButton
                └── DeleteButton
            └── DeleteConfirmDialog
            └── RollbackConfirmDialog
            └── UnsavedChangesDialog
```

## 4. Szczegóły komponentów

### FlashcardDetail

- **Opis komponentu**: Główny kontener React opakowujący widok w QueryClientProvider oraz Toaster. Odpowiada za inicjalizację React Query i przekazanie ID fiszki do komponentu treści.

- **Główne elementy**:
  - `QueryClientProvider` - provider dla React Query
  - `FlashcardDetailContent` - główna treść widoku
  - `Toaster` - komponent powiadomień (sonner)

- **Obsługiwane interakcje**: Brak bezpośrednich interakcji

- **Obsługiwana walidacja**: Brak

- **Typy**:
  - `FlashcardDetailProps` - props komponentu

- **Propsy**:
  ```typescript
  interface FlashcardDetailProps {
    flashcardId: string;
  }
  ```

### FlashcardDetailContent

- **Opis komponentu**: Komponent zarządzający stanem widoku, pobieraniem danych i koordynacją między sekcjami. Wykorzystuje React Query do pobierania danych fiszki i zarządzania mutacjami.

- **Główne elementy**:
  - Sekcja nagłówka z breadcrumbs i menu akcji
  - Formularz edycji fiszki
  - Sekcje informacyjne (Source, FSRS)
  - Przyciski akcji
  - Dialogi potwierdzenia

- **Obsługiwane interakcje**:
  - Nawigacja za pomocą breadcrumbs
  - Zapisywanie zmian (Ctrl+S)
  - Usuwanie fiszki
  - Rollback do poprzedniej wersji
  - Ostrzeżenie przed opuszczeniem z niezapisanymi zmianami

- **Obsługiwana walidacja**:
  - Sprawdzanie dirty state formularza
  - Walidacja przed zapisem

- **Typy**:
  - `FlashcardDetailDTO`
  - `FlashcardFormState`
  - `UseFlashcardDetailReturn`

- **Propsy**:
  ```typescript
  interface FlashcardDetailContentProps {
    flashcardId: string;
  }
  ```

### Breadcrumbs

- **Opis komponentu**: Komponent nawigacyjny wyświetlający ścieżkę: "Library > [Front fiszki obcięty do 50 znaków]".

- **Główne elementy**:
  - Link do `/app/library` ("Library")
  - Separator ">"
  - Tekst z obciętym frontem fiszki

- **Obsługiwane interakcje**:
  - Kliknięcie linku Library -> nawigacja do listy

- **Obsługiwana walidacja**: Brak

- **Typy**: Brak specjalnych typów

- **Propsy**:
  ```typescript
  interface BreadcrumbsProps {
    flashcardFront: string;
  }
  ```

### MarkdownEditor

- **Opis komponentu**: Reużywalny komponent edytora Markdown z przełączaniem trybu edycji/podglądu. Obsługuje live preview z debounce 300ms.

- **Główne elementy**:
  - Przycisk przełączania trybu (Edit/Preview)
  - Textarea dla trybu edycji
  - Div z renderowanym Markdown dla trybu preview
  - Licznik znaków
  - Komunikat błędu walidacji

- **Obsługiwane interakcje**:
  - Przełączanie trybu edycji/podglądu (Ctrl+E)
  - Wpisywanie tekstu
  - Live preview z debounce

- **Obsługiwana walidacja**:
  - Min 1 znak
  - Max 5000 znaków
  - Brak tagów HTML

- **Typy**:
  - `MarkdownEditorMode` - 'edit' | 'preview'

- **Propsy**:
  ```typescript
  interface MarkdownEditorProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    placeholder?: string;
    ariaLabel: string;
    maxLength?: number;
  }
  ```

### TagSelector

- **Opis komponentu**: Komponent wyboru tagów z wyszukiwaniem (search-and-match). Wykorzystuje Command z Shadcn/ui. Użytkownik nie może tworzyć nowych tagów - tylko wybierać z predefiniowanej listy.

- **Główne elementy**:
  - Label "Tags"
  - Command z wyszukiwaniem
  - Lista dostępnych tagów
  - Wybrane tagi jako Badge z przyciskiem usuwania

- **Obsługiwane interakcje**:
  - Wyszukiwanie tagów
  - Wybór tagu z listy
  - Usunięcie wybranego tagu

- **Obsługiwana walidacja**:
  - Tag musi istnieć w systemie (is_active = true)

- **Typy**:
  - `TagDTO`
  - `TagReference`

- **Propsy**:
  ```typescript
  interface TagSelectorProps {
    availableTags: TagDTO[];
    selectedTagIds: string[];
    onChange: (tagIds: string[]) => void;
    isLoading?: boolean;
  }
  ```

### DeckSelector

- **Opis komponentu**: Komponent multi-select do przypisywania fiszki do talii. Wyświetla checkboxy dla wszystkich talii użytkownika.

- **Główne elementy**:
  - Label "Assign to Decks"
  - Lista talii z checkboxami
  - Komunikat gdy brak talii

- **Obsługiwane interakcje**:
  - Zaznaczanie/odznaczanie talii

- **Obsługiwana walidacja**:
  - Talia musi należeć do użytkownika
  - Talia musi być typu "manual" (nie można przypisać do dynamicznych)

- **Typy**:
  - `DeckListItemDTO`
  - `DeckReference`

- **Propsy**:
  ```typescript
  interface DeckSelectorProps {
    availableDecks: DeckListItemDTO[];
    selectedDeckIds: string[];
    onChange: (deckIds: string[]) => void;
    isLoading?: boolean;
  }
  ```

### SourceSection

- **Opis komponentu**: Rozwijana sekcja (Accordion) wyświetlająca metadane źródłowe dla fiszek wygenerowanych przez AI. Domyślnie zwinięta.

- **Główne elementy**:
  - Accordion z Shadcn/ui
  - Tytuł "Source"
  - Excerpt (read-only text)
  - Offsets info: "Characters X-Y from original text"

- **Obsługiwane interakcje**:
  - Rozwijanie/zwijanie sekcji

- **Obsługiwana walidacja**: Brak

- **Typy**:
  - `SourceMetadata`

- **Propsy**:
  ```typescript
  interface SourceSectionProps {
    sourceMetadata: SourceMetadata | null;
  }
  ```

### FSRSInfoSection

- **Opis komponentu**: Sekcja wyświetlająca informacje o stanie nauki fiszki według algorytmu FSRS. Pokazuje stan, termin następnej powtórki i liczbę powtórzeń.

- **Główne elementy**:
  - State badge (kolorowany według stanu)
  - Due date: "Next review: [data]" lub "No review scheduled"
  - Reps count: "Reviewed X times"

- **Obsługiwane interakcje**: Brak (tylko wyświetlanie)

- **Obsługiwana walidacja**: Brak

- **Typy**:
  - `CardState`

- **Propsy**:
  ```typescript
  interface FSRSInfoSectionProps {
    state: CardState;
    due: string | null;
    reps: number;
    lastReview: string | null;
  }
  ```

### ActionDropdownMenu

- **Opis komponentu**: Menu rozwijane w nagłówku z opcjami dotyczącymi historii i rollbacku.

- **Główne elementy**:
  - Przycisk "Actions" z ikoną (3 kropki)
  - Menu item: "View History" (disabled jeśli brak backupu)
  - Menu item: "Rollback to Previous Version" (disabled jeśli brak backupu lub wygasł TTL)

- **Obsługiwane interakcje**:
  - Otwarcie/zamknięcie menu
  - Kliknięcie opcji rollback -> otwarcie dialogu potwierdzenia

- **Obsługiwana walidacja**:
  - Sprawdzenie has_backup
  - Sprawdzenie TTL backupu (24h)

- **Typy**: Brak specjalnych typów

- **Propsy**:
  ```typescript
  interface ActionDropdownMenuProps {
    hasBackup: boolean;
    onRollbackClick: () => void;
  }
  ```

### RollbackConfirmDialog

- **Opis komponentu**: Dialog potwierdzający rollback z podglądem różnic (side-by-side diff przed/po).

- **Główne elementy**:
  - Tytuł: "Restore Previous Version?"
  - Opis ostrzegający
  - Podgląd różnic (opcjonalnie - dla MVP może być uproszczony)
  - Przycisk "Restore" (primary)
  - Przycisk "Cancel" (secondary)

- **Obsługiwane interakcje**:
  - Potwierdzenie rollbacku
  - Anulowanie

- **Obsługiwana walidacja**: Brak (walidacja po stronie API)

- **Typy**: Brak specjalnych typów

- **Propsy**:
  ```typescript
  interface RollbackConfirmDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
    isLoading: boolean;
  }
  ```

### DeleteConfirmDialog

- **Opis komponentu**: Dialog potwierdzający usunięcie fiszki. Może być współdzielony z widokiem Library.

- **Główne elementy**:
  - AlertDialog z Shadcn/ui
  - Tytuł: "Delete Flashcard?"
  - Opis z ostrzeżeniem
  - Przycisk "Delete" (destructive)
  - Przycisk "Cancel"

- **Obsługiwane interakcje**:
  - Potwierdzenie usunięcia
  - Anulowanie

- **Obsługiwana walidacja**: Brak

- **Typy**: Brak specjalnych typów

- **Propsy**:
  ```typescript
  interface DeleteConfirmDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
    isLoading: boolean;
  }
  ```

### UnsavedChangesDialog

- **Opis komponentu**: Dialog ostrzegający przed opuszczeniem strony z niezapisanymi zmianami.

- **Główne elementy**:
  - AlertDialog z Shadcn/ui
  - Tytuł: "Unsaved Changes"
  - Opis: "You have unsaved changes. Are you sure you want to leave?"
  - Przycisk "Leave" (destructive)
  - Przycisk "Stay"

- **Obsługiwane interakcje**:
  - Potwierdzenie opuszczenia (odrzucenie zmian)
  - Pozostanie na stronie

- **Obsługiwana walidacja**: Brak

- **Typy**: Brak specjalnych typów

- **Propsy**:
  ```typescript
  interface UnsavedChangesDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirmLeave: () => void;
  }
  ```

### ActionButtons

- **Opis komponentu**: Sekcja z przyciskami akcji Save i Delete.

- **Główne elementy**:
  - Przycisk "Save" (primary) - disabled gdy brak zmian lub loading
  - Przycisk "Delete" (destructive/outline)

- **Obsługiwane interakcje**:
  - Kliknięcie Save -> zapis zmian
  - Kliknięcie Delete -> otwarcie dialogu potwierdzenia

- **Obsługiwana walidacja**: Brak

- **Typy**: Brak specjalnych typów

- **Propsy**:
  ```typescript
  interface ActionButtonsProps {
    onSave: () => void;
    onDelete: () => void;
    isSaving: boolean;
    isDeleting: boolean;
    isDirty: boolean;
    hasValidationErrors: boolean;
  }
  ```

## 5. Typy

### Istniejące typy do wykorzystania

```typescript
// Z src/types.ts
import type {
  FlashcardDetailDTO,
  TagDTO,
  TagReference,
  DeckReference,
  DeckListItemDTO,
  SourceMetadata,
  CardState,
  UpdateFlashcardCommand,
  SuccessResponse,
  ErrorResponse,
} from '@/types';
```

### Nowe typy dla widoku

```typescript
// src/components/flashcard-detail/types.ts

/**
 * Stan formularza edycji fiszki
 */
export interface FlashcardFormState {
  front: string;
  back: string;
  tag_ids: string[];
  deck_ids: string[];
}

/**
 * Stan walidacji pól formularza
 */
export interface FlashcardFormErrors {
  front?: string;
  back?: string;
  tag_ids?: string;
  deck_ids?: string;
}

/**
 * ViewModel dla widoku szczegółów fiszki
 */
export interface FlashcardDetailViewModel {
  flashcard: FlashcardDetailDTO | null;
  formState: FlashcardFormState;
  originalState: FlashcardFormState | null;
  errors: FlashcardFormErrors;
  isDirty: boolean;
  isEditing: boolean;
  canRollback: boolean;
  isLoading: boolean;
  isSaving: boolean;
  isDeleting: boolean;
  isRollingBack: boolean;
}

/**
 * Tryb edytora Markdown
 */
export type MarkdownEditorMode = 'edit' | 'preview';

/**
 * Props głównego komponentu
 */
export interface FlashcardDetailProps {
  flashcardId: string;
}

/**
 * Props dla FlashcardDetailContent
 */
export interface FlashcardDetailContentProps {
  flashcardId: string;
}

/**
 * Stałe konfiguracyjne
 */
export const FLASHCARD_DETAIL_CONFIG = {
  MAX_CONTENT_LENGTH: 5000,
  MIN_CONTENT_LENGTH: 1,
  DEBOUNCE_PREVIEW_MS: 300,
  DRAFT_STORAGE_KEY_PREFIX: 'flashcard_draft_',
  FRONT_TRUNCATE_LENGTH: 50,
} as const;

/**
 * Mapowanie stanów FSRS na konfigurację badge
 */
export const FSRS_STATE_CONFIG: Record<CardState, {
  label: string;
  className: string;
}> = {
  new: {
    label: 'Nowa',
    className: 'bg-blue-500 text-white',
  },
  learning: {
    label: 'W nauce',
    className: 'bg-yellow-500 text-white',
  },
  review: {
    label: 'Do powtórki',
    className: 'bg-green-500 text-white',
  },
  relearning: {
    label: 'Powtórna nauka',
    className: 'bg-orange-500 text-white',
  },
};
```

## 6. Zarządzanie stanem

### Główny hook: useFlashcardDetail

```typescript
// src/components/flashcard-detail/hooks/useFlashcardDetail.ts

interface UseFlashcardDetailReturn {
  // Dane
  flashcard: FlashcardDetailDTO | null;
  formState: FlashcardFormState;
  errors: FlashcardFormErrors;
  
  // Stan UI
  isLoading: boolean;
  isSaving: boolean;
  isDeleting: boolean;
  isRollingBack: boolean;
  isDirty: boolean;
  canRollback: boolean;
  
  // Akcje formularza
  updateField: (field: keyof FlashcardFormState, value: any) => void;
  resetForm: () => void;
  
  // Akcje API
  saveFlashcard: () => Promise<void>;
  deleteFlashcard: () => Promise<void>;
  rollbackFlashcard: () => Promise<void>;
  
  // Walidacja
  validateForm: () => boolean;
  
  // Draft
  saveDraft: () => void;
  loadDraft: () => FlashcardFormState | null;
  clearDraft: () => void;
}
```

**Funkcjonalności hooka:**

1. **Pobieranie danych** - React Query `useQuery` dla GET /api/flashcards/:id
2. **Zarządzanie formularzem** - useState dla formState z inicjalizacją z pobranych danych
3. **Śledzenie zmian (dirty state)** - porównanie formState z oryginalnym stanem
4. **Walidacja** - Zod schema dla front/back (1-5000 znaków, brak HTML)
5. **Mutacje** - React Query `useMutation` dla PUT, DELETE, POST rollback
6. **Draft localStorage** - auto-save co 5 sekund gdy dirty

### Hook: useMarkdownPreview

```typescript
// src/components/flashcard-detail/hooks/useMarkdownPreview.ts

interface UseMarkdownPreviewReturn {
  mode: MarkdownEditorMode;
  toggleMode: () => void;
  previewContent: string;
}
```

**Funkcjonalności:**
- Przełączanie między trybem edit/preview
- Debounce 300ms dla renderowania preview
- Wsparcie dla skrótu Ctrl+E

### Hook: useUnsavedChangesWarning

```typescript
// src/components/flashcard-detail/hooks/useUnsavedChangesWarning.ts

interface UseUnsavedChangesWarningReturn {
  showDialog: boolean;
  pendingNavigation: string | null;
  confirmLeave: () => void;
  cancelLeave: () => void;
  checkBeforeNavigation: (to: string) => boolean;
}
```

**Funkcjonalności:**
- Nasłuchiwanie na beforeunload
- Przechwytywanie nawigacji w aplikacji
- Wyświetlanie dialogu potwierdzenia

### Hook: useKeyboardShortcuts

```typescript
// src/components/flashcard-detail/hooks/useKeyboardShortcuts.ts

interface UseKeyboardShortcutsOptions {
  onSave: () => void;
  onToggleMode: () => void;
  disabled?: boolean;
}
```

**Funkcjonalności:**
- Ctrl+S -> zapisz
- Ctrl+E -> przełącz tryb edycji/podglądu

### Hook: useAvailableDecks

```typescript
// src/components/flashcard-detail/hooks/useAvailableDecks.ts

interface UseAvailableDecksReturn {
  decks: DeckListItemDTO[];
  isLoading: boolean;
  error: Error | null;
}
```

**Uwaga**: Wymaga implementacji endpointu GET /api/decks lub pobrania danych z SSR.

## 7. Integracja API

### Pobieranie danych fiszki

**Endpoint**: `GET /api/flashcards/:id`

**Request**:
- Method: GET
- Path param: id (UUID)

**Response** (200 OK):
```typescript
type FlashcardDetailDTO = {
  id: string;
  front: string;
  back: string;
  tags: TagReference[];
  decks: DeckReference[];
  source_metadata: SourceMetadata | null;
  generation_batch_id: string | null;
  state: CardState;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  due: string | null;
  last_review: string | null;
  is_archived: boolean;
  has_backup: boolean;
  created_at: string;
  updated_at: string;
}
```

**React Query**:
```typescript
const { data, isLoading, error } = useQuery({
  queryKey: ['flashcard', flashcardId],
  queryFn: () => fetchFlashcard(flashcardId),
});
```

### Aktualizacja fiszki

**Endpoint**: `PUT /api/flashcards/:id`

**Request**:
```typescript
type UpdateFlashcardCommand = {
  front?: string;
  back?: string;
  tag_ids?: string[];
}
```

**Response** (200 OK): `FlashcardDetailDTO`

**React Query Mutation**:
```typescript
const updateMutation = useMutation({
  mutationFn: (data: UpdateFlashcardCommand) => 
    updateFlashcard(flashcardId, data),
  onSuccess: () => {
    queryClient.invalidateQueries(['flashcard', flashcardId]);
    toast.success('Flashcard updated');
  },
  onError: (error) => {
    toast.error('Failed to update flashcard');
  },
});
```

### Usuwanie fiszki

**Endpoint**: `DELETE /api/flashcards/:id`

**Response** (200 OK):
```typescript
type SuccessResponse = {
  success: true;
  message: string;
}
```

**React Query Mutation**:
```typescript
const deleteMutation = useMutation({
  mutationFn: () => deleteFlashcard(flashcardId),
  onSuccess: () => {
    toast.success('Flashcard archived');
    navigate('/app/library');
  },
});
```

### Rollback fiszki

**Endpoint**: `POST /api/flashcards/:id/rollback`

**Uwaga**: Ten endpoint NIE jest jeszcze zaimplementowany w backendzie. Należy go zaimplementować lub pominąć funkcjonalność rollback w pierwszej iteracji.

**Oczekiwana Response** (200 OK): `FlashcardDetailDTO`

### Pobieranie tagów

**Endpoint**: `GET /api/tags`

**Response** (200 OK):
```typescript
type TagsListResponseDTO = {
  tags: TagDTO[];
}
```

### Pobieranie talii

**Endpoint**: `GET /api/decks` (do weryfikacji czy istnieje)

**Response** (200 OK):
```typescript
type DecksListResponseDTO = {
  decks: DeckListItemDTO[];
}
```

## 8. Interakcje użytkownika

### 1. Wczytanie widoku
- System pobiera dane fiszki z API
- Wyświetlany jest skeleton loading
- Po załadowaniu inicjalizowany jest formularz
- Sprawdzany jest draft w localStorage

### 2. Edycja treści (front/back)
- Użytkownik klika w pole tekstowe
- Wpisuje/modyfikuje tekst
- Live preview aktualizuje się z debounce 300ms
- Walidacja wykonuje się na bieżąco
- Błędy wyświetlane pod polem
- Licznik znaków aktualizuje się

### 3. Przełączanie trybu edycji/podglądu
- Użytkownik klika przycisk "Edit"/"Preview" lub używa Ctrl+E
- Tryb przełącza się między edycją a podglądem Markdown
- Focus zarządzany odpowiednio

### 4. Zarządzanie tagami
- Użytkownik klika w pole tagów
- Otwiera się Command z wyszukiwaniem
- Wpisanie tekstu filtruje dostępne tagi
- Kliknięcie tagu dodaje go do wybranych
- Kliknięcie X na badge usuwa tag

### 5. Przypisanie do talii
- Użytkownik widzi listę swoich talii (tylko manual)
- Zaznacza/odznacza checkboxy
- Zmiany są częścią formularza do zapisania

### 6. Zapisanie zmian (Ctrl+S lub przycisk Save)
- System waliduje formularz
- Jeśli błędy - wyświetla komunikaty
- Jeśli OK - wysyła PUT request
- Wyświetla loading state
- Po sukcesie - toast "Flashcard updated"
- Czyści dirty state i draft

### 7. Usunięcie fiszki
- Użytkownik klika "Delete"
- Otwiera się dialog potwierdzenia
- Po potwierdzeniu - wysyła DELETE request
- Po sukcesie - toast i nawigacja do /app/library

### 8. Rollback do poprzedniej wersji
- Użytkownik klika menu Actions > Rollback
- Otwiera się dialog z podglądem (opcjonalnie)
- Po potwierdzeniu - wysyła POST rollback
- Po sukcesie - formularz aktualizowany nowymi danymi

### 9. Nawigacja z niezapisanymi zmianami
- Użytkownik próbuje opuścić stronę (link, back)
- System wykrywa dirty state
- Wyświetla dialog ostrzeżenia
- Użytkownik może zostać lub opuścić (tracąc zmiany)

### 10. Skróty klawiszowe
- Ctrl+S - zapisz zmiany (jeśli dirty i valid)
- Ctrl+E - przełącz tryb edycji/podglądu

## 9. Warunki i walidacja

### Walidacja pola front

| Warunek | Komunikat błędu | Sprawdzane |
|---------|----------------|------------|
| Wymagane | "Front content is required" | onChange, onSave |
| Min 1 znak | "Front content cannot be empty" | onChange, onSave |
| Max 5000 znaków | "Front content cannot exceed 5000 characters" | onChange, onSave |
| Brak HTML | "HTML tags are not allowed in front content" | onChange, onSave |

### Walidacja pola back

| Warunek | Komunikat błędu | Sprawdzane |
|---------|----------------|------------|
| Wymagane | "Back content is required" | onChange, onSave |
| Min 1 znak | "Back content cannot be empty" | onChange, onSave |
| Max 5000 znaków | "Back content cannot exceed 5000 characters" | onChange, onSave |
| Brak HTML | "HTML tags are not allowed in back content" | onChange, onSave |

### Walidacja tag_ids

| Warunek | Komunikat błędu | Sprawdzane |
|---------|----------------|------------|
| Valid UUIDs | "Invalid tag ID format" | onSave (API) |
| Tagi istnieją | "One or more tag IDs do not exist" | onSave (API 422) |

### Walidacja deck_ids

| Warunek | Komunikat błędu | Sprawdzane |
|---------|----------------|------------|
| Valid UUIDs | "Invalid deck ID format" | onSave (API) |
| Talie istnieją | "One or more deck IDs do not exist" | onSave (API 422) |
| Typ manual | "Cannot assign to dynamic deck" | onSave (API 422) |

### Walidacja rollback

| Warunek | Komunikat błędu | Sprawdzane |
|---------|----------------|------------|
| Backup istnieje | "No backup available" | UI disabled, API 404 |
| TTL nie wygasł | "Backup expired (>24h)" | API 410 |

### Schemat Zod dla formularza

```typescript
import { z } from 'zod';

const HTML_TAG_PATTERN = /<[^>]*>/;

export const FlashcardFormSchema = z.object({
  front: z
    .string()
    .trim()
    .min(1, 'Front content cannot be empty')
    .max(5000, 'Front content cannot exceed 5000 characters')
    .refine(
      (val) => !HTML_TAG_PATTERN.test(val),
      'HTML tags are not allowed in front content'
    ),
  back: z
    .string()
    .trim()
    .min(1, 'Back content cannot be empty')
    .max(5000, 'Back content cannot exceed 5000 characters')
    .refine(
      (val) => !HTML_TAG_PATTERN.test(val),
      'HTML tags are not allowed in back content'
    ),
  tag_ids: z.array(z.string().uuid('Invalid tag ID format')),
  deck_ids: z.array(z.string().uuid('Invalid deck ID format')),
});
```

## 10. Obsługa błędów

### Błędy sieciowe

| Scenariusz | Obsługa |
|------------|---------|
| Brak połączenia | Toast "Network error. Please check your connection." |
| Timeout | Toast "Request timed out. Please try again." |
| Server 500 | Toast "Server error. Please try again later." |

### Błędy autoryzacji

| Scenariusz | Obsługa |
|------------|---------|
| 401 Unauthorized | Przekierowanie do strony logowania |
| 403 Forbidden | Toast "You don't have permission to access this resource" |

### Błędy walidacji

| Scenariusz | Obsługa |
|------------|---------|
| 400 Bad Request | Wyświetlenie błędów przy odpowiednich polach |
| 422 Unprocessable Entity | Wyświetlenie szczegółowych błędów walidacji |

### Błędy specyficzne dla widoku

| Scenariusz | Obsługa |
|------------|---------|
| 404 Flashcard not found | Przekierowanie do /app/library z toast "Flashcard not found" |
| 410 Backup expired | Toast "Backup has expired (older than 24 hours)" |
| Invalid UUID in URL | Przekierowanie do /app/library z toast "Invalid flashcard ID" |

### React Query Error Handling

```typescript
const { data, error, isError } = useQuery({
  queryKey: ['flashcard', flashcardId],
  queryFn: () => fetchFlashcard(flashcardId),
  retry: (failureCount, error) => {
    // Nie ponawiaj dla 404, 403, 401
    if (error instanceof ApiError && [404, 403, 401].includes(error.status)) {
      return false;
    }
    return failureCount < 2;
  },
  onError: (error) => {
    if (error instanceof ApiError && error.status === 404) {
      toast.error('Flashcard not found');
      navigate('/app/library');
    }
  },
});
```

### Error Boundary

Komponent `ErrorBoundary` opakowujący widok dla nieoczekiwanych błędów React:

```typescript
<ErrorBoundary fallback={<FlashcardDetailError />}>
  <FlashcardDetailContent flashcardId={flashcardId} />
</ErrorBoundary>
```

## 11. Kroki implementacji

### Faza 1: Struktura i routing

1. **Utworzenie strony Astro**
   - Plik: `src/pages/app/library/[id].astro`
   - Ekstrakcja parametru `id` z URL
   - Walidacja UUID po stronie serwera
   - Przekazanie `id` do komponentu React

2. **Utworzenie struktury katalogów**
   ```
   src/components/flashcard-detail/
   ├── index.ts
   ├── types.ts
   ├── FlashcardDetail.tsx
   ├── FlashcardDetailContent.tsx
   └── hooks/
       └── index.ts
   ```

### Faza 2: Typy i konfiguracja

3. **Zdefiniowanie typów**
   - Plik: `src/components/flashcard-detail/types.ts`
   - Interfejsy: FlashcardFormState, FlashcardFormErrors, ViewModel
   - Stałe konfiguracyjne
   - Mapowanie stanów FSRS

4. **Utworzenie schematu walidacji Zod**
   - Plik: `src/lib/validation/flashcard-detail.validation.ts`
   - Schema dla formularza edycji

### Faza 3: Hooki

5. **Implementacja useFlashcardDetail**
   - Pobieranie danych (React Query)
   - Zarządzanie stanem formularza
   - Śledzenie dirty state
   - Walidacja
   - Mutacje (save, delete, rollback)

6. **Implementacja useMarkdownPreview**
   - Przełączanie trybów
   - Debounce preview

7. **Implementacja useUnsavedChangesWarning**
   - beforeunload listener
   - Dialog state

8. **Implementacja useKeyboardShortcuts**
   - Event listeners dla Ctrl+S, Ctrl+E

9. **Implementacja useAvailableDecks** (jeśli potrzebne)
   - Pobieranie listy talii użytkownika

### Faza 4: Komponenty UI

10. **MarkdownEditor**
    - Textarea z licznikiem znaków
    - Toggle edit/preview
    - Renderowanie Markdown (react-markdown)
    - Walidacja i error display

11. **TagSelector**
    - Command z Shadcn/ui
    - Wyszukiwanie i selekcja
    - Badge z usuniętym tagiem

12. **DeckSelector**
    - Lista checkboxów
    - Multi-select

13. **SourceSection**
    - Accordion z Shadcn/ui
    - Wyświetlanie excerpt i offsets

14. **FSRSInfoSection**
    - Badge stanu
    - Formatowanie dat

15. **ActionDropdownMenu**
    - DropdownMenu z Shadcn/ui
    - Opcje View History, Rollback

16. **Breadcrumbs**
    - Link do biblioteki
    - Obcięty tytuł fiszki

17. **ActionButtons**
    - Save i Delete buttons

18. **Dialogi**
    - DeleteConfirmDialog (może być reużyty z library)
    - RollbackConfirmDialog
    - UnsavedChangesDialog

### Faza 5: Integracja

19. **FlashcardDetailContent**
    - Połączenie wszystkich komponentów
    - Obsługa stanów loading/error
    - Koordynacja między sekcjami

20. **FlashcardDetail**
    - QueryClientProvider wrapper
    - Toaster

21. **Integracja ze stroną Astro**
    - Import i renderowanie komponentu
    - client:load directive

### Faza 6: Polish i testy

22. **Obsługa błędów**
    - Error boundaries
    - Toast notifications
    - Fallback UI

23. **Dostępność**
    - ARIA labels
    - Focus management
    - Keyboard navigation

24. **Responsywność**
    - Mobile layout
    - Touch interactions

25. **Testy manualne**
    - Wszystkie scenariusze użytkownika
    - Edge cases
    - Różne przeglądarki

### Uwagi implementacyjne

1. **Endpoint rollback**: Endpoint `POST /api/flashcards/:id/rollback` nie jest zaimplementowany. W pierwszej iteracji można:
   - Pominąć funkcjonalność rollback
   - Lub zaimplementować endpoint jako część tego zadania

2. **Endpoint decks**: Sprawdzić czy `GET /api/decks` jest dostępny. Jeśli nie - albo zaimplementować, albo przekazać dane z SSR.

3. **react-markdown**: Dodać zależność `react-markdown` do projektu jeśli nie istnieje.

4. **Reużycie komponentów**: 
   - `DeleteConfirmDialog` może być współdzielony z widokiem Library
   - `TagSelector` może być podobny do tego w GenerateFlashcardsView

5. **localStorage draft**: Klucz draftu powinien zawierać ID fiszki, np. `flashcard_draft_${flashcardId}`
