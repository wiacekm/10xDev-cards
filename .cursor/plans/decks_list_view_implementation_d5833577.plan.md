---
name: Decks List View Implementation
overview: Plan implementacji widoku listy talii (Decks List) - `/app/decks` - umożliwiającego przeglądanie, tworzenie, edycję i usuwanie talii (manual i dynamic), z możliwością rozpoczęcia sesji nauki dla talii z kartami do przeglądu.
todos: []
isProject: false
---

# Plan implementacji widoku Decks List

## 1. Przegląd

Widok Decks List (`/app/decks`) to strona zarządzania taliami (decks) w aplikacji 10xCards. Umożliwia użytkownikowi:

- Przeglądanie wszystkich talii (manual i dynamic) w układzie grid/card
- Tworzenie nowych talii (manual lub dynamic z filtrami tagów)
- Edycję istniejących talii (nazwa, opis, filtry dla dynamic)
- Usuwanie talii (soft delete - archiwizacja)
- Rozpoczynanie sesji nauki (FSRS) dla talii z kartami do przeglądu (due > 0)
- Filtrowanie talii po typie (manual/dynamic) i statusie archiwizacji

Widok wspiera dwa typy talii:

- **Manual decks**: Użytkownik ręcznie dodaje/usuwa karty (many-to-many relacja)
- **Dynamic decks**: Automatyczne dopasowanie kart na podstawie filtrów tagów

## 2. Routing widoku

- **Ścieżka**: `/app/decks`
- **Plik**: `src/pages/app/decks.astro`
- **Layout**: `AppLayout` (z sidebar navigation i LimitsWidget)
- **Ochrona**: Middleware auth (wymagane uwierzytelnienie)
- **Metoda**: Server-side rendering (SSR) z React islands dla interaktywności

## 3. Struktura komponentów

```
DecksListPage (Astro)
└── DecksList (React Island - client:load)
    ├── DecksHeader
    │   ├── PageTitle ("Moje Talie")
    │   ├── FiltersBar
    │   │   ├── TypeFilter (Select)
    │   │   └── ArchivedToggle (Checkbox)
    │   └── CreateDeckButton (primary CTA)
    ├── DecksGrid (lub EmptyState)
    │   └── DeckCard[] (mapped)
    │       ├── DeckCardHeader
    │       │   ├── DeckName (editable)
    │       │   └── TypeBadge (Manual/Dynamic)
    │       ├── DeckDescription (truncated)
    │       ├── DeckStats ("X cards | Y due")
    │       └── DeckActions
    │           ├── StartLearningButton (primary, conditional)
    │           └── ActionsMenu (DropdownMenu)
    │               ├── EditAction
    │               ├── ViewDetailsAction
    │               └── DeleteAction
    ├── CreateDeckDialog
    │   ├── DialogHeader
    │   ├── DeckForm
    │   │   ├── NameInput (required)
    │   │   ├── DescriptionTextarea (optional)
    │   │   ├── TypeRadioGroup (Manual/Dynamic)
    │   │   └── DynamicFiltersSection (conditional)
    │   │       ├── TagsSelector (Command multi-select)
    │   │       └── LiveCountBadge ("X cards match")
    │   └── DialogFooter (Cancel/Create)
    ├── EditDeckDialog (struktura jak CreateDeckDialog)
    ├── DeleteConfirmDialog
    └── DecksSkeleton (loading state)
```

## 4. Szczegóły komponentów

### 4.1 DecksList (główny kontener)

- **Opis komponentu**: Główny kontener widoku zarządzający stanem filtrów, pobieraniem danych z API, oraz koordynujący wszystkie podkomponenty.
- **Główne elementy**:
  - `div` container z padding i max-width
  - `DecksHeader` - nagłówek z tytułem i akcjami
  - `DecksGrid` lub `EmptyState` (warunkowy)
  - `DecksSkeleton` (podczas ładowania)
  - Dialogi (Create, Edit, Delete)
- **Obsługiwane interakcje**:
  - Zmiana filtrów → refetch danych
  - Kliknięcie "Create Deck" → otwarcie CreateDeckDialog
  - Akcje na karcie → Edit/Delete/Start Learning
- **Obsługiwana walidacja**: Brak bezpośredniej (delegowana do formularzy)
- **Typy**:
  - `DecksListResponseDTO` (API response)
  - `DecksFilterState` (ViewModel)
  - `TagDTO[]` (dla TagsSelector)
- **Propsy**:
  - `initialTags: TagDTO[]` - lista tagów (SSR, z `/api/tags`)
  - `initialDecks: DeckListItemDTO[]` - początkowa lista talii (SSR, opcjonalnie)

### 4.2 DecksHeader

- **Opis komponentu**: Nagłówek strony z tytułem, filtrami i głównym CTA do tworzenia talii.
- **Główne elementy**:
  - `div` flex container (justify-between)
  - `h1` - "Moje Talie"
  - `FiltersBar` - filtry inline
  - `Button` - "Utwórz talię" (primary, large)
- **Obsługiwane interakcje**:
  - Kliknięcie "Utwórz talię" → callback `onCreateClick`
- **Obsługiwana walidacja**: Brak
- **Typy**: Brak specyficznych
- **Propsy**:
  - `onCreateClick: () => void`
  - `filters: DecksFilterState`
  - `onFiltersChange: (filters: Partial<DecksFilterState>) => void`

### 4.3 FiltersBar

- **Opis komponentu**: Pasek z filtrami do zawężania wyświetlanych talii.
- **Główne elementy**:
  - `div` flex container (gap)
  - `TypeFilter` (Select)
  - `ArchivedToggle` (Checkbox + Label)
- **Obsługiwane interakcje**:
  - Zmiana typu → callback `onFiltersChange`
  - Toggle archived → callback `onFiltersChange`
- **Obsługiwana walidacja**: Brak
- **Typy**:
  - `DecksFilterState`
- **Propsy**:
  - `filters: DecksFilterState`
  - `onFiltersChange: (filters: Partial<DecksFilterState>) => void`

### 4.4 TypeFilter

- **Opis komponentu**: Dropdown do filtrowania talii po typie (wszystkie/manual/dynamic).
- **Główne elementy**:
  - `Select` (Shadcn/ui)
  - `SelectTrigger` z etykietą "Typ"
  - `SelectContent`
  - `SelectItem[]` - opcje: "Wszystkie", "Manual", "Dynamic"
- **Obsługiwane interakcje**:
  - `onValueChange` → update filtra typu
- **Obsługiwana walidacja**:
  - Tylko wartości: 'all' | 'manual' | 'dynamic'
- **Typy**:
  - `DeckType | 'all'`
- **Propsy**:
  - `value: DeckType | 'all'`
  - `onChange: (type: DeckType | 'all') => void`

### 4.5 ArchivedToggle

- **Opis komponentu**: Checkbox do pokazywania/ukrywania zarchiwizowanych talii.
- **Główne elementy**:
  - `div` flex container
  - `Checkbox` (Shadcn/ui)
  - `Label` - "Pokaż zarchiwizowane"
- **Obsługiwane interakcje**:
  - `onCheckedChange` → toggle wartości `include_archived`
- **Obsługiwana walidacja**: Brak
- **Typy**:
  - `boolean`
- **Propsy**:
  - `checked: boolean`
  - `onCheckedChange: (checked: boolean) => void`

### 4.6 DecksGrid

- **Opis komponentu**: Grid layout wyświetlający karty talii w responsywnym układzie (3 kolumny desktop, 2 tablet, 1 mobile).
- **Główne elementy**:
  - `div` grid container (grid-cols-1 md:grid-cols-2 lg:grid-cols-3)
  - `DeckCard[]` - mapowane z danych
- **Obsługiwane interakcje**: Brak bezpośrednich (delegowane do DeckCard)
- **Obsługiwana walidacja**: Brak
- **Typy**:
  - `DeckListItemDTO[]`
- **Propsy**:
  - `decks: DeckListItemDTO[]`
  - `onStartLearning: (deckId: string) => void`
  - `onEdit: (deck: DeckListItemDTO) => void`
  - `onDelete: (deckId: string) => void`
  - `onViewDetails: (deckId: string) => void`

### 4.7 DeckCard

- **Opis komponentu**: Pojedyncza karta reprezentująca talię, z hover effects i podstawowymi informacjami.
- **Główne elementy**:
  - `Card` (Shadcn/ui) - hover elevation
  - `CardHeader`
    - `div` flex justify-between
    - `h3` - nazwa talii
    - `TypeBadge` - badge z typem (Manual/Dynamic)
  - `CardContent`
    - `p` - opis (truncated do 150 znaków)
    - `div` - statystyki ("45 cards | 12 due")
  - `CardFooter`
    - `Button` "Rozpocznij naukę" (primary, conditional)
    - `DropdownMenu` - menu akcji
- **Obsługiwane interakcje**:
  - Hover → subtle elevation
  - Kliknięcie "Rozpocznij naukę" → callback `onStartLearning`
  - Menu akcje:
    - Edit → callback `onEdit`
    - View Details → callback `onViewDetails`
    - Delete → callback `onDelete`
- **Obsługiwana walidacja**:
  - "Rozpocznij naukę" disabled gdy `due_count === 0`
- **Typy**:
  - `DeckListItemDTO`
- **Propsy**:
  - `deck: DeckListItemDTO`
  - `onStartLearning: () => void`
  - `onEdit: () => void`
  - `onDelete: () => void`
  - `onViewDetails: () => void`

### 4.8 TypeBadge

- **Opis komponentu**: Badge wyświetlający typ talii (Manual/Dynamic) z odpowiednim kolorem.
- **Główne elementy**:
  - `Badge` (Shadcn/ui)
  - Tekst: "Manual" lub "Dynamic"
- **Obsługiwane interakcje**: Brak
- **Obsługiwana walidacja**: Brak
- **Typy**:
  - `DeckType`
- **Propsy**:
  - `type: DeckType`

### 4.9 CreateDeckDialog

- **Opis komponentu**: Dialog formularza tworzenia nowej talii (manual lub dynamic).
- **Główne elementy**:
  - `Dialog` (Shadcn/ui)
  - `DialogContent`
  - `DialogHeader`
    - `DialogTitle` - "Utwórz nową talię"
  - `Form` (React Hook Form + Zod)
    - `Input` - Nazwa (required, max 100 znaków)
    - `Textarea` - Opis (optional, max 500 znaków)
    - `RadioGroup` - Typ (Manual/Dynamic)
    - `DynamicFiltersSection` (conditional, gdy type === 'dynamic')
      - `TagsSelector` - multi-select tagów
      - `LiveCountBadge` - live count kart ("23 cards match")
  - `DialogFooter`
    - `Button` "Anuluj" (variant: ghost)
    - `Button` "Utwórz talię" (primary, disabled gdy invalid/loading)
- **Obsługiwane interakcje**:
  - Zmiana typu → pokazanie/ukrycie DynamicFiltersSection
  - Zmiana tagów (dla dynamic) → live update count (debounce 500ms)
  - Submit → POST `/api/decks` → onSuccess → zamknięcie + refetch
  - Cancel → zamknięcie + reset formy
- **Obsługiwana walidacja**:
  - Nazwa: required, max 100 znaków, trim
  - Opis: optional, max 500 znaków
  - Typ: required ('manual' | 'dynamic')
  - Filter (dla dynamic): required, minimum 1 tag
- **Typy**:
  - `CreateDeckCommand` (request)
  - `DeckDetailDTO` (response)
  - `CreateDeckFormData` (ViewModel dla formy)
- **Propsy**:
  - `open: boolean`
  - `onOpenChange: (open: boolean) => void`
  - `availableTags: TagDTO[]`
  - `onSuccess: () => void`

### 4.10 EditDeckDialog

- **Opis komponentu**: Dialog formularza edycji istniejącej talii (struktura analogiczna do CreateDeckDialog).
- **Główne elementy**: Jak CreateDeckDialog
- **Obsługiwane interakcje**:
  - Analogiczne jak CreateDeckDialog
  - Submit → PATCH `/api/decks/:id`
- **Obsługiwana walidacja**: Jak CreateDeckDialog
- **Typy**:
  - `UpdateDeckCommand` (request)
  - `DeckDetailDTO` (response, initial values)
- **Propsy**:
  - `open: boolean`
  - `onOpenChange: (open: boolean) => void`
  - `deck: DeckListItemDTO | null` (dane do edycji)
  - `availableTags: TagDTO[]`
  - `onSuccess: () => void`

### 4.11 TagsSelector

- **Opis komponentu**: Multi-select dla tagów wykorzystujący Command component (search-and-match UX).
- **Główne elementy**:
  - `Popover` (Shadcn/ui)
  - `PopoverTrigger` - Button z liczbą wybranych tagów
  - `PopoverContent`
  - `Command`
    - `CommandInput` - search tagów
    - `CommandList`
    - `CommandEmpty` - "Nie znaleziono tagów"
    - `CommandGroup`
    - `CommandItem[]` - tagi z checkboxami
  - `Badge[]` - wybrane tagi (w triggerze, removable)
- **Obsługiwane interakcje**:
  - Search → filtrowanie tagów
  - Click item → toggle tag
  - Click badge X → usunięcie tagu
- **Obsługiwana walidacja**:
  - Tylko istniejące tagi z `availableTags`
- **Typy**:
  - `TagDTO[]`
  - `string[]` (selected IDs)
- **Propsy**:
  - `availableTags: TagDTO[]`
  - `selectedTagIds: string[]`
  - `onChange: (tagIds: string[]) => void`

### 4.12 LiveCountBadge

- **Opis komponentu**: Badge wyświetlający liczbę kart pasujących do aktualnych filtrów dynamic deck (live update z debounce).
- **Główne elementy**:
  - `Badge` (Shadcn/ui, variant: secondary)
  - Icon (optional, np. Hash)
  - Tekst: "23 cards match" lub "Loading..."
- **Obsługiwane interakcje**: Brak (read-only)
- **Obsługiwana walidacja**: Brak
- **Typy**:
  - `number | null` (count)
  - `boolean` (isLoading)
- **Propsy**:
  - `count: number | null`
  - `isLoading: boolean`

### 4.13 DeleteConfirmDialog

- **Opis komponentu**: Dialog potwierdzenia usunięcia talii.
- **Główne elementy**:
  - `AlertDialog` (Shadcn/ui)
  - `AlertDialogContent`
  - `AlertDialogHeader`
    - `AlertDialogTitle` - "Czy na pewno?"
    - `AlertDialogDescription` - "Talia zostanie zarchiwizowana. Karty pozostaną w bibliotece."
  - `AlertDialogFooter`
    - `AlertDialogCancel` - "Anuluj"
    - `AlertDialogAction` - "Usuń talię" (variant: destructive)
- **Obsługiwane interakcje**:
  - Cancel → zamknięcie
  - Confirm → DELETE `/api/decks/:id` → onSuccess → zamknięcie + refetch + toast
- **Obsługiwana walidacja**: Brak
- **Typy**: Brak specyficznych
- **Propsy**:
  - `open: boolean`
  - `onOpenChange: (open: boolean) => void`
  - `deckName: string`
  - `onConfirm: () => void`
  - `isLoading: boolean`

### 4.14 EmptyState

- **Opis komponentu**: Komunikat wyświetlany gdy brak talii (pusta lista lub brak wyników filtrowania).
- **Główne elementy**:
  - `div` container text-center
  - Icon (Lucide - Layers lub Search)
  - `h3` - tytuł ("Brak talii" lub "Nie znaleziono talii")
  - `p` - opis
  - `Button` CTA - "Utwórz pierwszą talię" (conditional)
- **Obsługiwane interakcje**:
  - CTA click → otwarcie CreateDeckDialog
- **Obsługiwana walidacja**: Brak
- **Typy**: Brak
- **Propsy**:
  - `variant: 'no-decks' | 'no-results'`
  - `onCreateClick?: () => void`

### 4.15 DecksSkeleton

- **Opis komponentu**: Skeleton loading placeholder dla grid talii.
- **Główne elementy**:
  - Grid layout (jak DecksGrid)
  - `Skeleton` cards (Shadcn/ui)
- **Obsługiwane interakcje**: Brak
- **Obsługiwana walidacja**: Brak
- **Typy**: Brak
- **Propsy**:
  - `count?: number` (default: 6)

## 5. Typy

### 5.1 ViewModels (nowe typy dla widoku)

```typescript
/**
 * Stan filtrów dla widoku Decks List
 */
interface DecksFilterState {
  type: DeckType | 'all';           // Filtr typu talii
  include_archived: boolean;        // Pokaż zarchiwizowane
}

/**
 * Dane formularza tworzenia/edycji talii
 */
interface CreateDeckFormData {
  name: string;
  description: string;
  type: DeckType;
  filter?: DeckFilter;              // Tylko dla dynamic decks
}

/**
 * Stan live count dla dynamic deck (debounced query)
 */
interface DynamicDeckCountState {
  tagIds: string[];
  count: number | null;
  isLoading: boolean;
  error: string | null;
}
```

### 5.2 Istniejące typy z `src/types.ts` (wykorzystywane)

```typescript
// Z API DTOs
import type {
  DeckListItemDTO,        // Item listy talii
  DeckDetailDTO,          // Szczegóły talii (response create/update)
  DecksListResponseDTO,   // Response GET /api/decks
  CreateDeckCommand,      // Request POST /api/decks
  UpdateDeckCommand,      // Request PATCH /api/decks/:id
  TagDTO,                 // Tag (dla selektora)
  DeckType,               // 'manual' | 'dynamic'
  DeckFilter,             // { tag_ids: string[] }
  SuccessResponse,        // Response DELETE
} from '@/types';
```

### 5.3 Struktura typów z `src/types.ts` (referencja)

Wykorzystujemy następujące typy zdefiniowane w `src/types.ts`:

**DeckListItemDTO** (linia 460-470):

```typescript
{
  id: string;
  name: string;
  description: string | null;
  type: DeckType;                  // 'manual' | 'dynamic'
  filter?: DeckFilter;              // Tylko dla dynamic
  card_count: number;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}
```

**CreateDeckCommand** (linia 494-514):

```typescript
// Dla manual
{
  name: string;
  description?: string;
  type: 'manual';
}

// Dla dynamic
{
  name: string;
  description?: string;
  type: 'dynamic';
  filter: DeckFilter;
}
```

**DeckFilter** (linia 451-453):

```typescript
{
  tag_ids: string[];
}
```

## 6. Zarządzanie stanem

### 6.1 Server State (React Query)

**Query keys**:

- `['decks', filters]` - lista talii z filtrami
- `['tags']` - lista dostępnych tagów
- `['decks', 'count', tagIds]` - live count dla dynamic deck (debounced)

**Queries**:

```typescript
// Pobieranie listy talii
const { data: decksResponse, isLoading, refetch } = useQuery({
  queryKey: ['decks', filters],
  queryFn: () => fetchDecks(filters),
  staleTime: 30000, // 30s
});

// Pobieranie tagów (cache)
const { data: tags } = useQuery({
  queryKey: ['tags'],
  queryFn: fetchTags,
  staleTime: 300000, // 5min
  initialData: initialTags, // Z SSR
});

// Live count dla dynamic deck (debounced)
const { data: countData, isLoading: isCountLoading } = useQuery({
  queryKey: ['decks', 'count', selectedTagIds],
  queryFn: () => fetchDynamicDeckCount(selectedTagIds),
  enabled: selectedTagIds.length > 0,
  staleTime: 10000, // 10s
});
```

**Mutations**:

```typescript
// Tworzenie talii
const createDeckMutation = useMutation({
  mutationFn: (data: CreateDeckCommand) => 
    fetch('/api/decks', {
      method: 'POST',
      body: JSON.stringify(data),
    }).then(res => res.json()),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['decks'] });
    toast.success('Talia utworzona pomyślnie');
  },
  onError: (error) => {
    toast.error('Nie udało się utworzyć talii');
  },
});

// Edycja talii
const updateDeckMutation = useMutation({
  mutationFn: ({ id, data }: { id: string, data: UpdateDeckCommand }) =>
    fetch(`/api/decks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }).then(res => res.json()),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['decks'] });
    toast.success('Talia zaktualizowana');
  },
});

// Usuwanie talii
const deleteDeckMutation = useMutation({
  mutationFn: (id: string) =>
    fetch(`/api/decks/${id}`, { method: 'DELETE' })
      .then(res => res.json()),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['decks'] });
    toast.success('Talia usunięta');
  },
});
```

### 6.2 Client State (React useState/useReducer)

```typescript
// Stan filtrów (synchronizowany z URL opcjonalnie)
const [filters, setFilters] = useState<DecksFilterState>({
  type: 'all',
  include_archived: false,
});

// Stan dialogów
const [createDialogOpen, setCreateDialogOpen] = useState(false);
const [editDialogOpen, setEditDialogOpen] = useState(false);
const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
const [deckToEdit, setDeckToEdit] = useState<DeckListItemDTO | null>(null);
const [deckToDelete, setDeckToDelete] = useState<string | null>(null);
```

### 6.3 Custom Hooks

**useDecksFilters** - zarządzanie stanem filtrów:

```typescript
function useDecksFilters() {
  const [filters, setFilters] = useState<DecksFilterState>({
    type: 'all',
    include_archived: false,
  });

  const updateFilters = (partial: Partial<DecksFilterState>) => {
    setFilters(prev => ({ ...prev, ...partial }));
  };

  const resetFilters = () => {
    setFilters({ type: 'all', include_archived: false });
  };

  return { filters, updateFilters, resetFilters };
}
```

**useDynamicDeckCount** - debounced live count:

```typescript
function useDynamicDeckCount(tagIds: string[]) {
  const debouncedTagIds = useDebounce(tagIds, 500);

  return useQuery({
    queryKey: ['decks', 'count', debouncedTagIds],
    queryFn: async () => {
      // Wywołanie GET /api/flashcards?tags=...&count_only=true
      // Lub dedykowany endpoint jeśli dostępny
      const params = new URLSearchParams({
        tags: debouncedTagIds.join(','),
      });
      const res = await fetch(`/api/flashcards?${params}`);
      const data = await res.json();
      return data.pagination.total;
    },
    enabled: debouncedTagIds.length > 0,
  });
}
```

**useDeckActions** - enkapsulacja akcji CRUD:

```typescript
function useDeckActions() {
  const queryClient = useQueryClient();

  const createDeck = useMutation({
    mutationFn: (data: CreateDeckCommand) => 
      apiClient.post('/api/decks', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      toast.success('Talia utworzona');
    },
  });

  const updateDeck = useMutation({
    mutationFn: ({ id, data }: { id: string, data: UpdateDeckCommand }) =>
      apiClient.patch(`/api/decks/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      toast.success('Zaktualizowano talię');
    },
  });

  const deleteDeck = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/api/decks/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      toast.success('Talia usunięta');
    },
  });

  return { createDeck, updateDeck, deleteDeck };
}
```

## 7. Integracja API

### 7.1 GET /api/decks

**Endpoint**: `GET /api/decks`

**Query params**:

- `include_archived` (boolean, optional) - domyślnie false
- `type` (string, optional) - 'manual' | 'dynamic'

**Request**:

```typescript
async function fetchDecks(filters: DecksFilterState): Promise<DecksListResponseDTO> {
  const params = new URLSearchParams();
  
  if (filters.include_archived) {
    params.set('include_archived', 'true');
  }
  
  if (filters.type !== 'all') {
    params.set('type', filters.type);
  }

  const response = await fetch(`/api/decks?${params}`, {
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch decks');
  }

  return response.json();
}
```

**Response Type**: `DecksListResponseDTO`

```typescript
{
  decks: DeckListItemDTO[]
}
```

### 7.2 POST /api/decks

**Endpoint**: `POST /api/decks`

**Request Type**: `CreateDeckCommand`

```typescript
// Manual deck
{
  name: string;
  description?: string;
  type: 'manual';
}

// Dynamic deck
{
  name: string;
  description?: string;
  type: 'dynamic';
  filter: {
    tag_ids: string[];
  };
}
```

**Request**:

```typescript
async function createDeck(data: CreateDeckCommand): Promise<DeckDetailDTO> {
  const response = await fetch('/api/decks', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error.message || 'Failed to create deck');
  }

  return response.json();
}
```

**Response Type**: `DeckDetailDTO`
**Status**: 201 Created

### 7.3 PATCH /api/decks/:id

**Endpoint**: `PATCH /api/decks/:id`

**Request Type**: `UpdateDeckCommand`

```typescript
{
  name?: string;
  description?: string;
  filter?: {
    tag_ids: string[];
  };
}
```

**Request**:

```typescript
async function updateDeck(id: string, data: UpdateDeckCommand): Promise<DeckDetailDTO> {
  const response = await fetch(`/api/decks/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error.message || 'Failed to update deck');
  }

  return response.json();
}
```

**Response Type**: `DeckDetailDTO`
**Status**: 200 OK

### 7.4 DELETE /api/decks/:id

**Endpoint**: `DELETE /api/decks/:id`

**Request**:

```typescript
async function deleteDeck(id: string): Promise<SuccessResponse> {
  const response = await fetch(`/api/decks/${id}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error.message || 'Failed to delete deck');
  }

  return response.json();
}
```

**Response Type**: `SuccessResponse`

```typescript
{
  success: true;
  message: "Deck archived successfully";
}
```

**Status**: 200 OK

### 7.5 GET /api/tags

**Endpoint**: `GET /api/tags`

**Request**:

```typescript
async function fetchTags(): Promise<TagDTO[]> {
  const response = await fetch('/api/tags');
  
  if (!response.ok) {
    throw new Error('Failed to fetch tags');
  }

  const data: TagsListResponseDTO = await response.json();
  return data.tags;
}
```

**Response Type**: `TagsListResponseDTO`

```typescript
{
  tags: TagDTO[]
}
```

## 8. Interakcje użytkownika

### 8.1 Przeglądanie listy talii

**Flow**:

1. Użytkownik wchodzi na `/app/decks`
2. Widzi grid z kartami talii (lub EmptyState jeśli brak)
3. Każda karta pokazuje: nazwę, typ (badge), opis, statystyki (X cards, Y due)
4. Dla talii z due > 0, widoczny przycisk "Rozpocznij naukę"

**UX**:

- Skeleton loading podczas ładowania
- Hover effects na kartach (elevation)
- Responsywny grid (3 col → 2 col → 1 col)

### 8.2 Filtrowanie talii

**Flow**:

1. Użytkownik wybiera typ z dropdown (Wszystkie/Manual/Dynamic)
2. Lista talii aktualizuje się automatycznie
3. Opcjonalnie zaznacza checkbox "Pokaż zarchiwizowane"
4. Zarchiwizowane talie wyświetlane z wizualną oznaką (opacity/badge)

**UX**:

- Instant feedback (refetch w tle)
- Licznik wyników "(X talii)"
- EmptyState z informacją gdy brak wyników filtrowania

### 8.3 Tworzenie nowej talii

**Flow Manual Deck**:

1. Kliknięcie "Utwórz talię"
2. Otwarcie CreateDeckDialog
3. Wypełnienie nazwy (required)
4. Opcjonalnie opis
5. Wybór typu "Manual"
6. Kliknięcie "Utwórz talię"
7. POST `/api/decks`
8. Success → zamknięcie dialogu, refetch listy, toast

**Flow Dynamic Deck**:

1. Kliknięcie "Utwórz talię"
2. Otwarcie CreateDeckDialog
3. Wypełnienie nazwy (required)
4. Opcjonalnie opis
5. Wybór typu "Dynamic"
6. Wyświetlenie sekcji filtrów tagów
7. Wybór co najmniej 1 tagu (Command multi-select)
8. Live update count "X cards match" (debounce 500ms)
9. Kliknięcie "Utwórz talię"
10. POST `/api/decks` z filter
11. Success → zamknięcie, refetch, toast

**UX**:

- Real-time validation (nazwa required, min 1 tag dla dynamic)
- Disable submit gdy invalid
- Loading state na przycisku podczas submit
- Error handling z toast (np. "Nazwa jest wymagana")

### 8.4 Edycja talii

**Flow**:

1. Kliknięcie menu akcji (3 dots) na karcie
2. Wybór "Edytuj"
3. Otwarcie EditDeckDialog z pre-filled danymi
4. Modyfikacja pól (nazwa, opis, filtry dla dynamic)
5. Live update count przy zmianie tagów (dla dynamic)
6. Kliknięcie "Zapisz zmiany"
7. PATCH `/api/decks/:id`
8. Success → zamknięcie, refetch, toast

**UX**:

- Analogiczne walidacje jak przy tworzeniu
- Informacja o typie talii (read-only, nie można zmienić typu po utworzeniu)

### 8.5 Usuwanie talii

**Flow**:

1. Kliknięcie menu akcji → "Usuń"
2. Otwarcie DeleteConfirmDialog
3. Dialog wyjaśnia: "Talia zostanie zarchiwizowana. Karty pozostaną w bibliotece."
4. Kliknięcie "Usuń talię" (destructive)
5. DELETE `/api/decks/:id` (soft delete - archiwizacja)
6. Success → zamknięcie, refetch, toast

**UX**:

- Wyraźne potwierdzenie (AlertDialog)
- Destructive styling przycisku
- Informacja o skutkach (karty pozostają)

### 8.6 Rozpoczynanie sesji nauki

**Flow**:

1. Kliknięcie "Rozpocznij naukę" na karcie talii
2. Nawigacja do `/app/session/new?deck_id={deckId}`
3. Lub bezpośrednie POST `/api/sessions` i redirect do `/app/session/:sessionId`

**UX**:

- Przycisk disabled gdy `due_count === 0`
- Tooltip na disabled: "Brak kart do przeglądu"
- Przycisk primary styling (wyróżniony)

### 8.7 Nawigacja do szczegółów talii

**Flow**:

1. Kliknięcie menu akcji → "Zobacz szczegóły"
2. Lub kliknięcie w nazwę talii
3. Nawigacja do `/app/decks/:id`

**UX**:

- Link styling na nazwie (cursor pointer, underline on hover)

## 9. Warunki i walidacja

### 9.1 Walidacja formularza CreateDeck/EditDeck

**Schemat Zod**:

```typescript
const CreateDeckFormSchema = z.discriminatedUnion('type', [
  // Manual deck
  z.object({
    name: z.string()
      .min(1, 'Nazwa jest wymagana')
      .max(100, 'Nazwa może mieć maksymalnie 100 znaków')
      .trim(),
    description: z.string()
      .max(500, 'Opis może mieć maksymalnie 500 znaków')
      .optional(),
    type: z.literal('manual'),
  }),
  // Dynamic deck
  z.object({
    name: z.string()
      .min(1, 'Nazwa jest wymagana')
      .max(100, 'Nazwa może mieć maksymalnie 100 znaków')
      .trim(),
    description: z.string()
      .max(500, 'Opis może mieć maksymalnie 500 znaków')
      .optional(),
    type: z.literal('dynamic'),
    filter: z.object({
      tag_ids: z.array(z.string().uuid())
        .min(1, 'Wybierz co najmniej jeden tag'),
    }),
  }),
]);
```

**Warunki walidacji w UI**:

- **Pole nazwa**:
  - Required: Pokazanie errora "Nazwa jest wymagana" pod polem
  - Max length: Counter "X/100" obok pola
  - Błąd wyświetlany on blur i on submit
- **Pole opis**:
  - Optional
  - Max length: Counter "X/500"
- **Typ**:
  - Required (radio buttons, jeden zawsze wybrany)
- **Filtry tagów (dynamic)**:
  - Minimum 1 tag: Error message "Wybierz co najmniej jeden tag"
  - Disable submit gdy brak tagów
  - Visual indicator liczby wybranych tagów

**Disable submit button gdy**:

- Form invalid (Zod validation fails)
- isSubmitting (mutation in progress)
- Brak zmian (dla edit - opcjonalne)

### 9.2 Warunki wyświetlania elementów

**"Rozpocznij naukę" button**:

```typescript
const isStartLearningDisabled = deck.due_count === 0;
```

- Disabled gdy `due_count === 0`
- Tooltip: "Brak kart do przeglądu"

**DynamicFiltersSection**:

```typescript
const showFilters = formData.type === 'dynamic';
```

- Widoczna tylko gdy typ === 'dynamic'

**EmptyState**:

```typescript
const showEmptyState = !isLoading && decks.length === 0;
const emptyVariant = filters.type !== 'all' || filters.include_archived 
  ? 'no-results' 
  : 'no-decks';
```

- Pokazywany gdy brak talii i nie loading
- Wariant zależny od aktywnych filtrów

**LiveCountBadge**:

```typescript
const showCount = selectedTagIds.length > 0;
```

- Widoczny tylko gdy wybrano tagi (dla dynamic deck)
- Loading state podczas fetch

### 9.3 Walidacja API responses

**Error handling**:

```typescript
// 400 Bad Request - walidacja
if (response.status === 400) {
  const error = await response.json();
  // Wyświetlenie błędów walidacji w formie
  setFormErrors(error.error.details);
}

// 422 Unprocessable Entity - business logic
if (response.status === 422) {
  const error = await response.json();
  toast.error(error.error.message);
  // Np. "Invalid tag IDs provided"
}

// 404 Not Found
if (response.status === 404) {
  toast.error('Talia nie została znaleziona');
  navigate('/app/decks');
}

// 401 Unauthorized
if (response.status === 401) {
  // Redirect do login (obsługa w interceptorze)
}
```

## 10. Obsługa błędów

### 10.1 Błędy sieciowe

**Scenario**: Brak połączenia lub timeout

```typescript
try {
  const data = await fetchDecks(filters);
} catch (error) {
  if (error instanceof TypeError && error.message === 'Failed to fetch') {
    toast.error('Brak połączenia z serwerem. Sprawdź swoje połączenie internetowe.');
  } else {
    toast.error('Wystąpił nieoczekiwany błąd. Spróbuj ponownie.');
  }
}
```

**UX**:

- Toast error notification
- Retry button w EmptyState (opcjonalnie)
- Zachowanie poprzedniego stanu (stale data z React Query)

### 10.2 Błędy API (4xx, 5xx)

**400 Bad Request** (walidacja):

```typescript
// Response body
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": {
      "name": "Nazwa jest wymagana",
      "filter.tag_ids": "Wybierz co najmniej jeden tag"
    }
  }
}
```

**Handling**: Wyświetlenie błędów w formularzu (pod polami)

**404 Not Found** (edit/delete nieistniejącej talii):

```typescript
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Deck not found or not owned by user"
  }
}
```

**Handling**: Toast error + zamknięcie dialogu + refetch listy

**422 Unprocessable Entity** (invalid tag IDs):

```typescript
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid filter for dynamic deck",
    "details": {
      "tag_ids": ["invalid-uuid-1"]
    }
  }
}
```

**Handling**: Toast error + highlight problematycznych tagów

**500 Internal Server Error**:

```typescript
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred"
  }
}
```

**Handling**: Toast error ogólny + logowanie (Sentry/console)

### 10.3 Błędy stanu (race conditions)

**Scenario**: Użytkownik edytuje talię, która została usunięta przez innego użytkownika/sesję

```typescript
const updateDeckMutation = useMutation({
  mutationFn: updateDeck,
  onError: (error: any) => {
    if (error.response?.status === 404) {
      toast.error('Ta talia już nie istnieje');
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      setEditDialogOpen(false);
    }
  },
});
```

**UX**:

- Informacja o sytuacji
- Automatyczne odświeżenie listy
- Zamknięcie dialogu edycji

### 10.4 Obsługa timeout live count

**Scenario**: Live count query trwa > 5s (duża ilość kart)

```typescript
const { data: countData, isLoading, isError } = useQuery({
  queryKey: ['decks', 'count', debouncedTagIds],
  queryFn: fetchDynamicDeckCount,
  enabled: debouncedTagIds.length > 0,
  staleTime: 10000,
  retry: 1,
  timeout: 5000, // Cancel po 5s
});

// W komponencie LiveCountBadge
if (isLoading) {
  return <Badge>Liczenie...</Badge>;
}

if (isError) {
  return <Badge variant="destructive">Błąd liczenia</Badge>;
}

if (countData === null) {
  return <Badge>-</Badge>;
}

return <Badge>{countData} cards match</Badge>;
```

**UX**:

- Loading indicator podczas query
- Fallback message przy błędzie
- Nie blokuje submit (count jest informacją pomocniczą)

### 10.5 Error Boundary

**Global Error Boundary** dla całego widoku:

```typescript
<ErrorBoundary
  fallback={({ error, resetErrorBoundary }) => (
    <div className="p-8 text-center">
      <AlertCircle className="mx-auto h-12 w-12 text-destructive" />
      <h2 className="mt-4 text-lg font-semibold">
        Coś poszło nie tak
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {error.message}
      </p>
      <Button onClick={resetErrorBoundary} className="mt-4">
        Spróbuj ponownie
      </Button>
    </div>
  )}
  onError={(error) => {
    console.error('[DecksList Error Boundary]', error);
    // Send to Sentry
  }}
>
  <DecksList />
</ErrorBoundary>
```

## 11. Kroki implementacji

### 1. Przygotowanie struktur typów i walidacji

- Dodanie `DecksFilterState`, `CreateDeckFormData`, `DynamicDeckCountState` do ViewModels
- Utworzenie schematu Zod `CreateDeckFormSchema` w `src/lib/validation/deck.validation.ts`
- Weryfikacja typów API w `src/types.ts` (DeckListItemDTO, CreateDeckCommand, etc.)

### 2. Utworzenie funkcji API client

- Plik: `src/lib/api/decks.api.ts`
- Funkcje: `fetchDecks`, `createDeck`, `updateDeck`, `deleteDeck`
- Plik: `src/lib/api/tags.api.ts` (jeśli nie istnieje)
- Funkcja: `fetchTags`

### 3. Implementacja custom hooks

- `useDecksFilters` - zarządzanie filtrami
- `useDynamicDeckCount` - debounced live count
- `useDeckActions` - enkapsulacja mutations (create, update, delete)

### 4. Implementacja atomowych komponentów UI

W kolejności od najprostszych:

- `TypeBadge` - badge typu talii
- `LiveCountBadge` - badge live count
- `ArchivedToggle` - checkbox zarchiwizowanych
- `TypeFilter` - dropdown typu
- `EmptyState` - empty state
- `DecksSkeleton` - skeleton loading

### 5. Implementacja komponentu TagsSelector

- Wykorzystanie Command + Popover z Shadcn/ui
- Multi-select z search
- Badge dla wybranych tagów

### 6. Implementacja dialogów

W kolejności:

- `DeleteConfirmDialog` - najprostszy (AlertDialog)
- `CreateDeckDialog` - formularz z React Hook Form + Zod
- `EditDeckDialog` - rozszerzenie CreateDeckDialog

### 7. Implementacja komponentów grid i kart

- `DeckCard` - pojedyncza karta talii
- `DecksGrid` - grid layout
- `FiltersBar` - pasek filtrów
- `DecksHeader` - nagłówek z CTA

### 8. Implementacja głównego kontenera DecksList

- Integracja wszystkich podkomponentów
- Setup React Query (queries, mutations)
- Obsługa dialogów (state management)
- Integracja custom hooks

### 9. Utworzenie strony Astro

- Plik: `src/pages/app/decks.astro`
- SSR fetch tagów (dla initialData)
- Renderowanie `<DecksList client:load />` jako React island
- Dodanie layoutu `AppLayout`

### 10. Testowanie i edge cases

- Pusta lista talii (EmptyState)
- Brak wyników filtrowania (EmptyState variant)
- Loading states (Skeleton)
- Error states (toasts, error messages)
- Walidacja formularzy (błędy inline)
- Disabled states (przycisk "Rozpocznij naukę" gdy due = 0)

### 11. Responsive design

- Testowanie na różnych breakpointach
- Grid responsywność (3 col → 2 col → 1 col)
- Dialog responsywność (mobile)
- Filtry responsywność (stack na mobile)

### 12. Accessibility (A11y)

- Keyboard navigation (Tab, Enter, Escape)
- Focus management (dialogi, focus trap)
- ARIA labels ("Start learning Computer Science deck")
- Screen reader announcements (toast messages)
- High contrast (przycisk destructive wyróżniony)

### 13. Optymalizacje

- React Query staleTime tuning
- Debounce live count (500ms)
- Memoization komponentów (React.memo dla DeckCard)
- Virtual scrolling jeśli > 100 talii (opcjonalne)

### 14. Integracja z nawigacją

- Dodanie linku "Talie" do sidebar navigation
- Breadcrumb na stronie (opcjonalnie)
- Nawigacja do `/app/decks/:id` (detail view)
- Nawigacja do `/app/session/:id` (start learning)

### 15. Dokumentacja i cleanup

- JSDoc dla głównych komponentów i funkcji
- README z opisem komponentów (opcjonalnie)
- Cleanup console.logs
- Code review i refactoring

