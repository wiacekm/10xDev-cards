# Plan implementacji widoku Flashcards Library

## 1. Przegląd

Widok Flashcards Library (`/app/library`) to centralne miejsce do przeglądania, wyszukiwania i zarządzania wszystkimi fiszkami użytkownika. Widok umożliwia:
- Wyszukiwanie fiszek po treści (pole `front`)
- Filtrowanie po tagach, taliach, stanie FSRS i statusie archiwizacji
- Sortowanie wyników według daty utworzenia, aktualizacji lub terminu przeglądu
- Zaznaczanie wielu fiszek i wykonywanie operacji zbiorczych (usuwanie, dodawanie do talii)
- Nawigację do szczegółowego widoku pojedynczej fiszki

Widok jest zoptymalizowany dla dużych zbiorów danych (1000+ fiszek) poprzez paginację po stronie serwera i ładowanie szkieletów (skeleton loading).

## 2. Routing widoku

- **Ścieżka**: `/app/library`
- **Plik**: `src/pages/app/library.astro`
- **Layout**: `AppLayout` (z sidebar navigation i LimitsWidget)
- **Ochrona**: Middleware auth (wymagane uwierzytelnienie)

## 3. Struktura komponentów

```
FlashcardsLibraryPage (Astro)
└── FlashcardsLibrary (React Island - client:load)
    ├── SearchBar
    ├── FiltersPanel
    │   ├── TagsFilter (Command + Popover)
    │   ├── DeckFilter (Select)
    │   ├── StateFilter (Select)
    │   ├── ArchivedToggle (Checkbox)
    │   └── ClearFiltersButton (Button)
    ├── SortDropdown (Select)
    ├── BatchOperationsBar (fixed top, conditional)
    │   ├── SelectedCount (Text)
    │   ├── BulkDeleteButton (Button danger)
    │   ├── AddToDeckButton (Button + Dialog)
    │   └── DeselectAllButton (Button)
    ├── FlashcardsTable
    │   ├── TableHeader
    │   │   ├── SelectAllCheckbox
    │   │   └── Sortable Column Headers
    │   └── FlashcardTableRow[] (mapped)
    │       ├── RowCheckbox
    │       ├── FrontCell (truncated, clickable)
    │       ├── TagsBadges
    │       ├── StateBadge
    │       ├── DueDateCell
    │       └── ActionsMenu (DropdownMenu)
    ├── FlashcardsSkeleton (loading state)
    ├── Pagination (Shadcn/ui)
    └── EmptyState (conditional)
```

## 4. Szczegóły komponentów

### 4.1 FlashcardsLibrary

- **Opis**: Główny kontener widoku biblioteki. Zarządza stanem filtrów, paginacji i selekcji. Wykorzystuje React Query do pobierania danych i synchronizuje stan z URL.
- **Główne elementy**: 
  - `div` container z układem flex-column
  - Toolbar (search + filters + sort)
  - BatchOperationsBar (warunkowy)
  - Content area (table lub empty state)
  - Pagination footer
- **Obsługiwane interakcje**:
  - Zmiana filtrów → aktualizacja URL + refetch
  - Zmiana strony → aktualizacja URL + refetch
  - Zmiana sortowania → aktualizacja URL + refetch
- **Obsługiwana walidacja**: Brak bezpośredniej walidacji (delegowana do komponentów dzieci)
- **Typy**:
  - `FlashcardsFilterState` (ViewModel)
  - `SelectionState` (ViewModel)
  - `PaginatedResponse<FlashcardListItemDTO>` (API response)
- **Propsy**:
  - `initialTags: TagDTO[]` - lista dostępnych tagów (SSR)
  - `initialDecks: DeckListItemDTO[]` - lista dostępnych talii (SSR)

### 4.2 SearchBar

- **Opis**: Pole wyszukiwania z debounce (500ms), ikoną search, przyciskiem clear i spinner podczas wyszukiwania.
- **Główne elementy**:
  - `div` wrapper z relative positioning
  - `Search` icon (Lucide)
  - `Input` (Shadcn/ui)
  - `X` icon button (clear, conditional)
  - `Loader2` spinner (conditional)
- **Obsługiwane interakcje**:
  - `onChange` → debounced update filtra `q`
  - `onClear` → reset filtra `q` do pustego stringa
  - `onSubmit` (Enter) → natychmiastowe wyszukiwanie
- **Obsługiwana walidacja**:
  - Max 500 znaków (zgodnie z API)
- **Typy**:
  - `string` (wartość wyszukiwania)
- **Propsy**:
  - `value: string`
  - `onChange: (value: string) => void`
  - `isLoading: boolean`
  - `placeholder?: string` (default: "Szukaj fiszek...")

### 4.3 FiltersPanel

- **Opis**: Panel zawierający wszystkie filtry: tagi, talia, stan FSRS, archiwizacja. Układ responsywny (grid na desktop, stack na mobile).
- **Główne elementy**:
  - `div` container z grid layout
  - `TagsFilter`
  - `DeckFilter`
  - `StateFilter`
  - `ArchivedToggle`
  - `ClearFiltersButton`
- **Obsługiwane interakcje**:
  - Zmiana dowolnego filtra → propagacja do rodzica
  - Clear all → reset wszystkich filtrów
- **Obsługiwana walidacja**: Brak
- **Typy**:
  - `FlashcardsFilterState`
  - `TagDTO[]`
  - `DeckListItemDTO[]`
- **Propsy**:
  - `filters: FlashcardsFilterState`
  - `onFiltersChange: (filters: Partial<FlashcardsFilterState>) => void`
  - `availableTags: TagDTO[]`
  - `availableDecks: DeckListItemDTO[]`
  - `onClearFilters: () => void`

### 4.4 TagsFilter

- **Opis**: Multi-select filter dla tagów. Wykorzystuje Command component z Shadcn/ui wewnątrz Popover dla search-and-match UX.
- **Główne elementy**:
  - `Popover` (Shadcn/ui)
  - `PopoverTrigger` - Button z liczbą wybranych tagów
  - `PopoverContent`
  - `Command` (Shadcn/ui)
  - `CommandInput` - wyszukiwarka tagów
  - `CommandList` + `CommandItem` - lista tagów z checkboxami
  - `Badge[]` - wybrane tagi (w triggerze)
- **Obsługiwane interakcje**:
  - `onSelect` → toggle tag w liście wybranych
  - `onSearch` → filtrowanie listy tagów
  - `onRemove` → usunięcie tagu z badge
- **Obsługiwana walidacja**:
  - Tylko istniejące tagi z listy `availableTags`
- **Typy**:
  - `TagDTO[]`
  - `string[]` (selected tag IDs)
- **Propsy**:
  - `availableTags: TagDTO[]`
  - `selectedTagIds: string[]`
  - `onChange: (tagIds: string[]) => void`

### 4.5 DeckFilter

- **Opis**: Single-select dropdown dla filtrowania po talii.
- **Główne elementy**:
  - `Select` (Shadcn/ui)
  - `SelectTrigger`
  - `SelectContent`
  - `SelectItem[]` - opcje talii + "Wszystkie"
- **Obsługiwane interakcje**:
  - `onValueChange` → zmiana wybranej talii
- **Obsługiwana walidacja**:
  - Tylko istniejące talie z listy `availableDecks` + null (wszystkie)
- **Typy**:
  - `DeckListItemDTO[]`
  - `string | null` (selected deck ID)
- **Propsy**:
  - `availableDecks: DeckListItemDTO[]`
  - `selectedDeckId: string | null`
  - `onChange: (deckId: string | null) => void`

### 4.6 StateFilter

- **Opis**: Single-select dropdown dla filtrowania po stanie FSRS karty.
- **Główne elementy**:
  - `Select` (Shadcn/ui)
  - `SelectTrigger`
  - `SelectContent`
  - `SelectItem[]` - opcje stanów + "Wszystkie"
- **Obsługiwane interakcje**:
  - `onValueChange` → zmiana wybranego stanu
- **Obsługiwana walidacja**:
  - Tylko wartości: 'all' | 'new' | 'learning' | 'review' | 'relearning'
- **Typy**:
  - `CardState | 'all'`
- **Propsy**:
  - `value: CardState | 'all'`
  - `onChange: (state: CardState | 'all') => void`

### 4.7 ArchivedToggle

- **Opis**: Checkbox do przełączania widoczności zarchiwizowanych fiszek.
- **Główne elementy**:
  - `div` wrapper z flex layout
  - `Checkbox` (Shadcn/ui)
  - `Label` - "Pokaż zarchiwizowane"
- **Obsługiwane interakcje**:
  - `onCheckedChange` → toggle wartości archived
- **Obsługiwana walidacja**: Brak
- **Typy**:
  - `boolean`
- **Propsy**:
  - `checked: boolean`
  - `onCheckedChange: (checked: boolean) => void`

### 4.8 SortDropdown

- **Opis**: Dropdown do wyboru sortowania wyników.
- **Główne elementy**:
  - `Select` (Shadcn/ui)
  - `SelectTrigger` z ikoną sortowania
  - `SelectContent`
  - `SelectItem[]` - opcje sortowania
- **Obsługiwane interakcje**:
  - `onValueChange` → zmiana sortowania
- **Obsługiwana walidacja**:
  - Tylko dozwolone wartości sortowania
- **Typy**:
  - `SortOption`
- **Propsy**:
  - `value: SortOption`
  - `onChange: (sort: SortOption) => void`

### 4.9 BatchOperationsBar

- **Opis**: Pasek operacji zbiorczych, widoczny gdy co najmniej jedna fiszka jest zaznaczona. Fixed position na górze contentu.
- **Główne elementy**:
  - `div` container z fixed positioning i tłem
  - `span` - liczba zaznaczonych ("X fiszek zaznaczonych")
  - `Button` "Usuń zaznaczone" (variant: destructive)
  - `Button` "Dodaj do talii" (opens Dialog)
  - `Button` "Odznacz wszystko" (variant: ghost)
- **Obsługiwane interakcje**:
  - `onBulkDelete` → otwarcie dialogu potwierdzenia + usunięcie
  - `onAddToDeck` → otwarcie dialogu wyboru talii
  - `onDeselectAll` → wyczyszczenie selekcji
- **Obsługiwana walidacja**:
  - Minimum 1 zaznaczona fiszka (kontrola widoczności)
- **Typy**:
  - `SelectionState`
- **Propsy**:
  - `selectedCount: number`
  - `onBulkDelete: () => void`
  - `onAddToDeck: () => void`
  - `onDeselectAll: () => void`
  - `isDeleting: boolean`
  - `isAddingToDeck: boolean`

### 4.10 FlashcardsTable

- **Opis**: Tabela wyświetlająca listę fiszek z checkboxami, kolumnami danych i menu akcji.
- **Główne elementy**:
  - `Table` (Shadcn/ui)
  - `TableHeader`
  - `TableHead[]` - nagłówki kolumn (Checkbox, Front, Tagi, Stan, Termin, Akcje)
  - `TableBody`
  - `TableRow[]` - wiersze z danymi fiszek
- **Obsługiwane interakcje**:
  - Header checkbox → select/deselect all on page
  - Row checkbox → toggle selection
  - Row click → navigate to detail
  - Actions menu → Edit, Delete
- **Obsługiwana walidacja**: Brak
- **Typy**:
  - `FlashcardListItemDTO[]`
  - `SelectionState`
- **Propsy**:
  - `flashcards: FlashcardListItemDTO[]`
  - `selectedIds: Set<string>`
  - `onSelectionChange: (id: string, selected: boolean) => void`
  - `onSelectAll: (selected: boolean) => void`
  - `onRowClick: (id: string) => void`
  - `onEdit: (id: string) => void`
  - `onDelete: (id: string) => void`

### 4.11 FlashcardTableRow

- **Opis**: Pojedynczy wiersz tabeli reprezentujący fiszkę.
- **Główne elementy**:
  - `TableRow` (Shadcn/ui) - kliknięty nawiguje do szczegółów
  - `TableCell` z `Checkbox`
  - `TableCell` z treścią front (truncated do 100 znaków)
  - `TableCell` z `Badge[]` dla tagów
  - `TableCell` z `Badge` dla stanu (color-coded)
  - `TableCell` z datą due (sformatowaną)
  - `TableCell` z `DropdownMenu` dla akcji
- **Obsługiwane interakcje**:
  - Checkbox click → toggle selection (stopPropagation)
  - Row click → navigate to `/app/library/:id`
  - Edit action → navigate to `/app/library/:id?edit=true`
  - Delete action → confirmation dialog → delete
- **Obsługiwana walidacja**: Brak
- **Typy**:
  - `FlashcardListItemDTO`
- **Propsy**:
  - `flashcard: FlashcardListItemDTO`
  - `isSelected: boolean`
  - `onSelectionChange: (selected: boolean) => void`
  - `onRowClick: () => void`
  - `onEdit: () => void`
  - `onDelete: () => void`

### 4.12 EmptyState

- **Opis**: Komunikat wyświetlany gdy brak fiszek (pusta biblioteka lub brak wyników filtrowania).
- **Główne elementy**:
  - `div` container z text-center
  - Icon (Lucide - FileQuestion lub Search)
  - Heading - tytuł komunikatu
  - Description - opis
  - CTA Button (warunkowy) - link do generowania
- **Obsługiwane interakcje**:
  - CTA click → navigate to `/app/generate`
- **Obsługiwana walidacja**: Brak
- **Typy**: Brak
- **Propsy**:
  - `variant: 'no-flashcards' | 'no-results'`
  - `onClearFilters?: () => void`

### 4.13 DeleteConfirmDialog

- **Opis**: Dialog potwierdzenia usunięcia (pojedynczej fiszki lub wielu).
- **Główne elementy**:
  - `AlertDialog` (Shadcn/ui)
  - `AlertDialogContent`
  - `AlertDialogHeader` - tytuł i opis
  - `AlertDialogFooter` - przyciski Cancel i Delete
- **Obsługiwane interakcje**:
  - Cancel → zamknięcie dialogu
  - Delete → wywołanie onConfirm + zamknięcie
- **Obsługiwana walidacja**: Brak
- **Typy**: Brak
- **Propsy**:
  - `open: boolean`
  - `onOpenChange: (open: boolean) => void`
  - `onConfirm: () => void`
  - `count: number` (liczba fiszek do usunięcia)
  - `isLoading: boolean`

### 4.14 AddToDeckDialog

- **Opis**: Dialog wyboru talii do której dodać zaznaczone fiszki.
- **Główne elementy**:
  - `Dialog` (Shadcn/ui)
  - `DialogContent`
  - `DialogHeader` - tytuł
  - `Select` - wybór talii (tylko manual decks)
  - `DialogFooter` - Cancel i Add buttons
- **Obsługiwane interakcje**:
  - Deck selection → update selected deck
  - Cancel → close dialog
  - Add → wywołanie onConfirm z deck ID
- **Obsługiwana walidacja**:
  - Wymagany wybór talii przed dodaniem
  - Tylko talie typu 'manual' są dostępne
- **Typy**:
  - `DeckListItemDTO[]`
- **Propsy**:
  - `open: boolean`
  - `onOpenChange: (open: boolean) => void`
  - `availableDecks: DeckListItemDTO[]`
  - `onConfirm: (deckId: string) => void`
  - `isLoading: boolean`
  - `selectedCount: number`

## 5. Typy

### 5.1 ViewModels (nowe typy dla widoku)

```typescript
/**
 * Stan filtrów zsynchronizowany z URL
 */
interface FlashcardsFilterState {
  q: string;                    // Search query
  tags: string[];               // Selected tag IDs
  deck_id: string | null;       // Selected deck ID
  state: CardState | 'all';     // FSRS state filter
  archived: boolean;            // Show archived
  sort: SortOption;             // Sort field and direction
  page: number;                 // Current page
}

/**
 * Opcje sortowania
 */
type SortOption = 
  | 'created_at:desc'   // Utworzone (najnowsze)
  | 'created_at:asc'    // Utworzone (najstarsze)
  | 'updated_at:desc'   // Zaktualizowane (najnowsze)
  | 'due:asc';          // Termin (najbliższe)

/**
 * Stan selekcji fiszek
 */
interface SelectionState {
  selectedIds: Set<string>;
  isAllOnPageSelected: boolean;
}

/**
 * Domyślne wartości filtrów
 */
const DEFAULT_FILTERS: FlashcardsFilterState = {
  q: '',
  tags: [],
  deck_id: null,
  state: 'all',
  archived: false,
  sort: 'created_at:desc',
  page: 1,
};
```

### 5.2 Wykorzystywane typy z `src/types.ts`

```typescript
// Importowane z src/types.ts
import type {
  FlashcardListItemDTO,
  TagDTO,
  TagReference,
  DeckListItemDTO,
  PaginatedResponse,
  PaginationMeta,
  CardState,
  SuccessResponse,
  ErrorResponse,
} from '@/types';
```

### 5.3 API Query Parameters Type

```typescript
/**
 * Parametry zapytania dla GET /api/flashcards
 * (zgodne z GetFlashcardsQuerySchema)
 */
interface FlashcardsQueryParams {
  page?: number;           // default: 1
  limit?: number;          // default: 20, max: 100
  q?: string;              // max: 500 chars
  tags?: string;           // comma-separated UUIDs
  deck_id?: string;        // UUID
  state?: CardState;       // 'new' | 'learning' | 'review' | 'relearning'
  archived?: 'true' | 'false';
  sort?: string;           // format: 'field:direction'
}
```

## 6. Zarządzanie stanem

### 6.1 URL State (React Router / Astro)

Stan filtrów, wyszukiwania, sortowania i paginacji jest synchronizowany z URL query parameters. Pozwala to na:
- Bookmarking filtered views
- Sharing links z aktywnym filtrem
- Nawigacja browser back/forward

```typescript
// Hook do zarządzania URL state
function useFlashcardFilters() {
  // Read from URL
  const searchParams = new URLSearchParams(window.location.search);
  
  const filters: FlashcardsFilterState = {
    q: searchParams.get('q') ?? '',
    tags: searchParams.get('tags')?.split(',').filter(Boolean) ?? [],
    deck_id: searchParams.get('deck_id'),
    state: (searchParams.get('state') as CardState) ?? 'all',
    archived: searchParams.get('archived') === 'true',
    sort: (searchParams.get('sort') as SortOption) ?? 'created_at:desc',
    page: parseInt(searchParams.get('page') ?? '1', 10),
  };
  
  // Update URL without page reload
  const setFilters = (updates: Partial<FlashcardsFilterState>) => {
    const newParams = new URLSearchParams();
    const merged = { ...filters, ...updates };
    
    // Only add non-default values
    if (merged.q) newParams.set('q', merged.q);
    if (merged.tags.length) newParams.set('tags', merged.tags.join(','));
    if (merged.deck_id) newParams.set('deck_id', merged.deck_id);
    if (merged.state !== 'all') newParams.set('state', merged.state);
    if (merged.archived) newParams.set('archived', 'true');
    if (merged.sort !== 'created_at:desc') newParams.set('sort', merged.sort);
    if (merged.page > 1) newParams.set('page', merged.page.toString());
    
    window.history.pushState({}, '', `?${newParams.toString()}`);
  };
  
  return { filters, setFilters };
}
```

### 6.2 Server State (React Query)

```typescript
// Hook do pobierania fiszek
function useFlashcardsQuery(filters: FlashcardsFilterState) {
  return useQuery({
    queryKey: ['flashcards', filters],
    queryFn: () => fetchFlashcards(filters),
    keepPreviousData: true,  // Zachowaj poprzednie dane podczas paginacji
    staleTime: 30_000,       // 30 sekund cache
  });
}

// Hook do pobierania tagów (jednorazowo)
function useAvailableTagsQuery() {
  return useQuery({
    queryKey: ['tags'],
    queryFn: fetchTags,
    staleTime: 5 * 60_000,  // 5 minut cache
  });
}

// Hook do pobierania talii
function useAvailableDecksQuery() {
  return useQuery({
    queryKey: ['decks'],
    queryFn: fetchDecks,
    staleTime: 5 * 60_000,
  });
}
```

### 6.3 Client State (useState)

```typescript
// Stan selekcji (local state - nie synchronizowany z URL)
const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

// Reset selekcji przy zmianie filtrów/strony
useEffect(() => {
  setSelectedIds(new Set());
}, [filters.page, filters.q, filters.tags, filters.state]);
```

### 6.4 Mutations

```typescript
// Usunięcie pojedynczej fiszki
function useDeleteFlashcard() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => deleteFlashcard(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['flashcards']);
      toast.success('Fiszka została usunięta');
    },
    onError: () => {
      toast.error('Nie udało się usunąć fiszki');
    },
  });
}

// Usunięcie wielu fiszek (bulk)
function useBulkDeleteFlashcards() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (ids: string[]) => Promise.all(ids.map(deleteFlashcard)),
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries(['flashcards']);
      toast.success(`Usunięto ${ids.length} fiszek`);
    },
    onError: () => {
      toast.error('Nie udało się usunąć niektórych fiszek');
    },
  });
}

// Dodanie do talii (bulk)
function useBulkAddToDeck() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ deckId, cardIds }: { deckId: string; cardIds: string[] }) =>
      addCardsToDeck(deckId, cardIds),
    onSuccess: (_, { cardIds }) => {
      queryClient.invalidateQueries(['flashcards']);
      queryClient.invalidateQueries(['decks']);
      toast.success(`Dodano ${cardIds.length} fiszek do talii`);
    },
    onError: () => {
      toast.error('Nie udało się dodać fiszek do talii');
    },
  });
}
```

## 7. Integracja API

### 7.1 GET /api/flashcards

**Typ żądania**: Query parameters

```typescript
async function fetchFlashcards(
  filters: FlashcardsFilterState
): Promise<PaginatedResponse<FlashcardListItemDTO>> {
  const params = new URLSearchParams();
  
  params.set('page', filters.page.toString());
  params.set('limit', '20');
  
  if (filters.q) params.set('q', filters.q);
  if (filters.tags.length) params.set('tags', filters.tags.join(','));
  if (filters.deck_id) params.set('deck_id', filters.deck_id);
  if (filters.state !== 'all') params.set('state', filters.state);
  params.set('archived', filters.archived.toString());
  params.set('sort', filters.sort);
  
  const response = await fetch(`/api/flashcards?${params.toString()}`);
  
  if (!response.ok) {
    throw new Error('Failed to fetch flashcards');
  }
  
  return response.json();
}
```

**Typ odpowiedzi**:
```typescript
interface Response {
  data: FlashcardListItemDTO[];
  pagination: PaginationMeta;
}
```

### 7.2 DELETE /api/flashcards/:id

**Typ żądania**: Path parameter (id)

```typescript
async function deleteFlashcard(id: string): Promise<SuccessResponse> {
  const response = await fetch(`/api/flashcards/${id}`, {
    method: 'DELETE',
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message ?? 'Failed to delete flashcard');
  }
  
  return response.json();
}
```

**Typ odpowiedzi**:
```typescript
interface Response {
  success: true;
  message: string;
}
```

### 7.3 GET /api/tags

```typescript
async function fetchTags(): Promise<TagDTO[]> {
  const response = await fetch('/api/tags');
  
  if (!response.ok) {
    throw new Error('Failed to fetch tags');
  }
  
  const data = await response.json();
  return data.tags;
}
```

### 7.4 GET /api/decks

```typescript
async function fetchDecks(): Promise<DeckListItemDTO[]> {
  const response = await fetch('/api/decks');
  
  if (!response.ok) {
    throw new Error('Failed to fetch decks');
  }
  
  const data = await response.json();
  return data.decks;
}
```

### 7.5 POST /api/decks/:id/cards

```typescript
async function addCardsToDeck(
  deckId: string,
  cardIds: string[]
): Promise<{ added: number; card_count: number }> {
  const response = await fetch(`/api/decks/${deckId}/cards`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ card_ids: cardIds }),
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message ?? 'Failed to add cards to deck');
  }
  
  return response.json();
}
```

## 8. Interakcje użytkownika

### 8.1 Wyszukiwanie
1. Użytkownik wpisuje tekst w SearchBar
2. Po 500ms debounce, filtr `q` jest aktualizowany
3. URL jest aktualizowany z nowym query param
4. React Query wykonuje nowe zapytanie
5. Tabela pokazuje skeleton podczas ładowania
6. Wyniki są wyświetlone, selekcja jest wyczyszczona

### 8.2 Filtrowanie
1. Użytkownik zmienia wartość w dowolnym filtrze
2. Filtr jest natychmiast aktualizowany w URL
3. Strona jest resetowana do 1
4. React Query wykonuje nowe zapytanie
5. Wyniki są wyświetlone

### 8.3 Sortowanie
1. Użytkownik wybiera opcję sortowania z dropdown
2. Sort param jest aktualizowany w URL
3. Strona NIE jest resetowana (zachowujemy page)
4. React Query wykonuje nowe zapytanie

### 8.4 Selekcja fiszek
1. **Pojedyncza selekcja**: Klik na checkbox wiersza toggleuje selekcję
2. **Select all**: Klik na header checkbox zaznacza/odznacza wszystkie na bieżącej stronie
3. **Zmiana strony/filtrów**: Selekcja jest czyszczona

### 8.5 Usunięcie pojedynczej fiszki
1. Użytkownik klika menu akcji → "Usuń"
2. Otwiera się DeleteConfirmDialog
3. Po potwierdzeniu, wykonywane jest DELETE request
4. Toast sukcesu/błędu
5. Lista jest odświeżona (invalidate query)

### 8.6 Bulk Delete
1. Użytkownik zaznacza fiszki (BatchOperationsBar staje się widoczny)
2. Klik "Usuń zaznaczone"
3. DeleteConfirmDialog z liczbą fiszek
4. Po potwierdzeniu, wykonywane są równoległe DELETE requesty
5. Toast sukcesu z liczbą usuniętych
6. Lista jest odświeżona, selekcja wyczyszczona

### 8.7 Dodawanie do talii
1. Użytkownik zaznacza fiszki
2. Klik "Dodaj do talii"
3. AddToDeckDialog z listą talii (tylko manual)
4. Wybór talii i klik "Dodaj"
5. POST request do /api/decks/:id/cards
6. Toast sukcesu
7. Selekcja wyczyszczona

### 8.8 Nawigacja do szczegółów
1. Klik na wiersz tabeli (poza checkboxem i menu)
2. Nawigacja do `/app/library/:id`

### 8.9 Paginacja
1. Klik na numer strony lub Prev/Next
2. URL `page` param jest aktualizowany
3. Scroll to top
4. Nowe dane są pobierane
5. Selekcja jest wyczyszczona

## 9. Warunki i walidacja

### 9.1 Walidacja Search Query
- **Komponent**: SearchBar
- **Warunek**: Max 500 znaków
- **Wpływ**: Obcięcie tekstu powyżej limitu, brak blokady UI

### 9.2 Walidacja Pagination
- **Komponent**: Pagination, useFlashcardFilters
- **Warunki**:
  - `page >= 1`
  - `page <= total_pages`
- **Wpływ**: Automatyczna korekta do valid range

### 9.3 Walidacja Tag IDs
- **Komponent**: TagsFilter
- **Warunek**: Tylko UUID z listy availableTags
- **Wpływ**: Niemożliwość wybrania nieistniejących tagów

### 9.4 Walidacja State Filter
- **Komponent**: StateFilter
- **Warunek**: Wartość z enum CardState lub 'all'
- **Wpływ**: Kontrola przez Select component (brak free-text)

### 9.5 Walidacja Sort
- **Komponent**: SortDropdown
- **Warunek**: Wartość z SortOption type
- **Wpływ**: Kontrola przez Select component

### 9.6 Walidacja Bulk Operations
- **Komponent**: BatchOperationsBar
- **Warunki**:
  - `selectedIds.size > 0` dla widoczności
  - Valid UUIDs (zagwarantowane przez źródło danych)
- **Wpływ**: Bar niewidoczny gdy brak selekcji

### 9.7 Walidacja Add to Deck
- **Komponent**: AddToDeckDialog
- **Warunki**:
  - Deck musi być wybrany
  - Deck musi być typu 'manual'
- **Wpływ**: Button "Dodaj" disabled gdy brak wyboru

## 10. Obsługa błędów

### 10.1 Błędy sieciowe (fetch failed)

```typescript
// W useFlashcardsQuery
onError: (error) => {
  toast.error('Nie udało się pobrać fiszek. Sprawdź połączenie internetowe.');
}

// UI: Wyświetl error state z przyciskiem "Spróbuj ponownie"
```

### 10.2 Błąd 401 Unauthorized

```typescript
// W API client lub middleware
if (response.status === 401) {
  // Redirect to login
  window.location.href = '/login';
}
```

### 10.3 Błąd 429 Rate Limit

```typescript
if (response.status === 429) {
  const data = await response.json();
  toast.error(`Przekroczono limit zapytań. Reset o ${formatTime(data.error.details.reset_at)}`);
}
```

### 10.4 Błąd 404 Not Found (flashcard)

```typescript
// Przy próbie usunięcia nieistniejącej fiszki
if (response.status === 404) {
  toast.error('Fiszka nie istnieje lub została już usunięta');
  queryClient.invalidateQueries(['flashcards']);
}
```

### 10.5 Błędy walidacji (400/422)

```typescript
if (response.status === 400 || response.status === 422) {
  const data = await response.json();
  toast.error(data.error.message);
}
```

### 10.6 Błąd serwera (500)

```typescript
if (response.status >= 500) {
  toast.error('Wystąpił błąd serwera. Spróbuj ponownie później.');
}
```

### 10.7 Partial Failure (Bulk Operations)

```typescript
// Przy bulk delete, jeśli niektóre się nie powiodą
const results = await Promise.allSettled(ids.map(deleteFlashcard));
const failed = results.filter(r => r.status === 'rejected');

if (failed.length > 0 && failed.length < ids.length) {
  toast.warning(`Usunięto ${ids.length - failed.length} z ${ids.length} fiszek`);
} else if (failed.length === ids.length) {
  toast.error('Nie udało się usunąć żadnej fiszki');
}

queryClient.invalidateQueries(['flashcards']);
```

### 10.8 Empty Results

```typescript
// W FlashcardsLibrary
if (flashcards.length === 0) {
  return hasActiveFilters 
    ? <EmptyState variant="no-results" onClearFilters={clearFilters} />
    : <EmptyState variant="no-flashcards" />;
}
```

## 11. Kroki implementacji

### Krok 1: Przygotowanie struktury plików

1. Utwórz `src/pages/app/library.astro` z podstawowym layoutem
2. Utwórz folder `src/components/library/` dla komponentów React
3. Dodaj niezbędne komponenty Shadcn/ui:
   ```bash
   npx shadcn@latest add table checkbox command popover select badge pagination alert-dialog dialog
   ```

### Krok 2: Implementacja typów i hooków

1. Utwórz `src/components/library/types.ts` z ViewModels
2. Utwórz `src/components/library/hooks/useFlashcardFilters.ts` do zarządzania URL state
3. Utwórz `src/components/library/hooks/useFlashcardsQuery.ts` z React Query hooks
4. Utwórz `src/components/library/hooks/useBulkOperations.ts` z mutations

### Krok 3: Implementacja API client functions

1. Utwórz/rozszerz `src/lib/api/flashcards.ts` z funkcjami fetch
2. Dodaj `fetchFlashcards`, `deleteFlashcard`
3. Dodaj `fetchTags`, `fetchDecks`
4. Dodaj `addCardsToDeck`

### Krok 4: Implementacja komponentów UI (bottom-up)

1. **Komponenty atomowe**:
   - `SearchBar.tsx`
   - `StateFilter.tsx`
   - `ArchivedToggle.tsx`
   - `SortDropdown.tsx`
   - `TagsBadges.tsx`
   - `StateBadge.tsx`

2. **Komponenty złożone - filtry**:
   - `TagsFilter.tsx`
   - `DeckFilter.tsx`
   - `FiltersPanel.tsx`

3. **Komponenty tabeli**:
   - `FlashcardTableRow.tsx`
   - `FlashcardsTable.tsx`
   - `FlashcardsSkeleton.tsx`

4. **Komponenty operacji**:
   - `DeleteConfirmDialog.tsx`
   - `AddToDeckDialog.tsx`
   - `BatchOperationsBar.tsx`

5. **Komponenty pomocnicze**:
   - `EmptyState.tsx`
   - `Pagination.tsx` (wrapper na Shadcn)

### Krok 5: Implementacja głównego komponentu

1. Utwórz `FlashcardsLibrary.tsx` łączący wszystkie komponenty
2. Zintegruj URL state management
3. Zintegruj React Query
4. Dodaj obsługę selekcji

### Krok 6: Integracja ze stroną Astro

1. Zaktualizuj `library.astro` z React island (`client:load`)
2. Przekaż początkowe dane (SSR) dla tagów i decks
3. Dodaj SEO meta tags

### Krok 7: Implementacja endpoint DELETE /api/flashcards/:id

1. Dodaj handler DELETE do `src/pages/api/flashcards/[id].ts`
2. Zaimplementuj soft delete w service layer
3. Przetestuj endpoint

### Krok 8: Styling i responsywność

1. Dodaj Tailwind classes dla responsywnego layoutu
2. Zaimplementuj mobile-friendly filters (collapsible)
3. Dostosuj tabelę dla mniejszych ekranów (ukryj niektóre kolumny)

### Krok 9: Dostępność

1. Dodaj aria-labels do wszystkich interaktywnych elementów
2. Zaimplementuj keyboard navigation w tabeli
3. Dodaj focus management w dialogach
4. Dodaj aria-live region dla results count

### Krok 10: Testowanie

1. Napisz testy jednostkowe dla hooków
2. Napisz testy integracyjne dla głównych flow
3. Przetestuj edge cases (pusta lista, błędy API)
4. Przetestuj dostępność (keyboard, screen reader)

### Krok 11: Optymalizacja

1. Dodaj React.memo do FlashcardTableRow
2. Zoptymalizuj re-renders przy selekcji
3. Dodaj prefetching dla następnej strony paginacji
4. Zaimplementuj optimistic updates dla delete operations
