# Plan implementacji widoku Deck Detail

## 1. Przegląd

Widok Deck Detail (`/app/decks/:id`) służy do zarządzania zawartością pojedynczej talii. W zależności od typu talii (manual/dynamic), widok oferuje różne funkcjonalności:

- **Talie manualne**: Wyszukiwanie i dodawanie fiszek, przeglądanie i usuwanie przypisanych fiszek
- **Talie dynamiczne**: Edycja filtrów tagów z podglądem liczby pasujących fiszek na żywo

Widok zawiera również statystyki talii (liczba kart, karty do nauki) oraz przycisk rozpoczęcia sesji nauki.

## 2. Routing widoku

**Ścieżka**: `/app/decks/:id`  
**Parametr**: `id` - UUID talii  
**Layout**: `AppLayout`  
**Plik strony**: `src/pages/app/decks/[id].astro`

## 3. Struktura komponentów

```
DeckDetailPage.astro
└── DeckDetail (React Island, client:load)
    ├── DeckDetailHeader
    │   ├── Breadcrumb (shadcn)
    │   ├── DeckNameSection
    │   │   ├── Heading (h1)
    │   │   └── EditButton → EditDeckDialog
    │   └── TypeBadge
    ├── DeckStatsCards
    │   ├── StatCard (Total Cards)
    │   └── StatCard (Due Cards)
    ├── StartLearningButton
    ├── ManualDeckContent (renderowany dla type="manual")
    │   ├── AddCardsSection
    │   │   ├── SearchInput
    │   │   ├── SearchResultsList
    │   │   │   └── SearchResultItem[] (z checkbox)
    │   │   └── AddSelectedButton
    │   └── CurrentCardsSection
    │       ├── SectionHeader
    │       └── CurrentCardsTable
    │           └── CurrentCardRow[]
    │               └── RemoveButton → RemoveCardConfirmDialog
    └── DynamicDeckContent (renderowany dla type="dynamic")
        ├── FiltersEditorSection
        │   ├── TagsSelector
        │   └── LiveCountBadge
        └── SaveFiltersButton
```

## 4. Szczegóły komponentów

### 4.1 DeckDetail

- **Opis**: Główny komponent kontenerowy widoku. Zarządza stanem całego widoku, pobiera dane talii i koordynuje komunikację między komponentami dziećmi.
- **Główne elementy**: 
  - React Query Provider wrapper
  - Warunkowe renderowanie ManualDeckContent lub DynamicDeckContent
  - Obsługa stanów ładowania i błędów
- **Obsługiwane interakcje**:
  - Inicjalne pobranie danych talii
  - Odświeżanie danych po mutacjach
- **Obsługiwana walidacja**: Sprawdzenie czy talia istnieje (404 handling)
- **Typy**: `DeckDetailDTO`, `DeckDetailViewState`
- **Propsy**:
  ```typescript
  interface DeckDetailProps {
    deckId: string;
    initialTags?: TagDTO[];
  }
  ```

### 4.2 DeckDetailHeader

- **Opis**: Nagłówek widoku zawierający breadcrumb, nazwę talii z możliwością edycji oraz badge typu talii.
- **Główne elementy**:
  - Breadcrumb: "Talie > [Nazwa talii]"
  - Nazwa talii (h1) + przycisk edycji (ikona ołówka)
  - TypeBadge (Manual/Dynamic)
- **Obsługiwane interakcje**:
  - Kliknięcie breadcrumb → nawigacja do `/app/decks`
  - Kliknięcie przycisku edycji → otwarcie EditDeckDialog
- **Obsługiwana walidacja**: Brak
- **Typy**: `DeckDetailDTO`, `DeckType`
- **Propsy**:
  ```typescript
  interface DeckDetailHeaderProps {
    deck: DeckDetailDTO;
    onEditClick: () => void;
  }
  ```

### 4.3 DeckStatsCards

- **Opis**: Sekcja z kartami statystyk wyświetlająca liczbę kart w talii oraz liczbę kart do nauki.
- **Główne elementy**:
  - Card "Total Cards" z ikoną i liczbą
  - Card "Cards Due" z ikoną i liczbą (wyróżniony jeśli > 0)
- **Obsługiwane interakcje**: Brak (tylko wyświetlanie)
- **Obsługiwana walidacja**: Brak
- **Typy**: `number` (card_count, due_count)
- **Propsy**:
  ```typescript
  interface DeckStatsCardsProps {
    totalCards: number;
    dueCards: number;
  }
  ```

### 4.4 StartLearningButton

- **Opis**: Prominentny przycisk rozpoczynający sesję nauki. Wyłączony gdy brak kart do nauki.
- **Główne elementy**:
  - Button (primary, duży) z ikoną "play"
  - Tooltip z informacją gdy disabled
- **Obsługiwane interakcje**:
  - Kliknięcie → tworzenie sesji i nawigacja do `/app/session/:id`
  - Hover gdy disabled → pokazanie tooltip "Brak kart do nauki"
- **Obsługiwana walidacja**: 
  - Disabled gdy `due_count === 0`
- **Typy**: Brak specyficznych
- **Propsy**:
  ```typescript
  interface StartLearningButtonProps {
    deckId: string;
    dueCount: number;
    disabled?: boolean;
  }
  ```

### 4.5 ManualDeckContent

- **Opis**: Kontener dla funkcjonalności specyficznych dla talii manualnych - dodawanie i usuwanie fiszek.
- **Główne elementy**:
  - AddCardsSection
  - CurrentCardsSection
- **Obsługiwane interakcje**: Delegowane do komponentów dzieci
- **Obsługiwana walidacja**: Brak
- **Typy**: `string` (deckId)
- **Propsy**:
  ```typescript
  interface ManualDeckContentProps {
    deckId: string;
    onCardsUpdated: () => void;
  }
  ```

### 4.6 AddCardsSection

- **Opis**: Sekcja umożliwiająca wyszukiwanie i dodawanie fiszek do talii manualnej.
- **Główne elementy**:
  - SearchInput z placeholder "Szukaj fiszek do dodania..."
  - Lista wyników wyszukiwania z checkboxami (multi-select)
  - Przycisk "Dodaj wybrane (X)" - aktywny gdy X > 0
  - Loading spinner podczas wyszukiwania
- **Obsługiwane interakcje**:
  - Wpisywanie w search input → debounce 500ms → wyszukiwanie
  - Zaznaczanie/odznaczanie checkboxów → aktualizacja selekcji
  - Kliknięcie "Dodaj wybrane" → POST /api/decks/:id/cards
  - Enter na search input → dodanie zaznaczonych
- **Obsługiwana walidacja**:
  - Filtrowanie wyników - wykluczenie fiszek już w talii
  - Minimum 1 zaznaczona fiszka do włączenia przycisku
- **Typy**: `FlashcardListItemDTO`, `AddCardsSelectionState`
- **Propsy**:
  ```typescript
  interface AddCardsSectionProps {
    deckId: string;
    currentCardIds: string[];
    onCardsAdded: (count: number) => void;
  }
  ```

### 4.7 SearchResultItem

- **Opis**: Pojedynczy element na liście wyników wyszukiwania z checkboxem do zaznaczenia.
- **Główne elementy**:
  - Checkbox
  - Treść fiszki (front) - skrócona do 80 znaków
  - Tagi jako badges
- **Obsługiwane interakcje**:
  - Kliknięcie checkbox → toggle selekcji
  - Kliknięcie całego wiersza → toggle selekcji
- **Obsługiwana walidacja**: Brak
- **Typy**: `FlashcardListItemDTO`, `boolean` (isSelected)
- **Propsy**:
  ```typescript
  interface SearchResultItemProps {
    flashcard: FlashcardListItemDTO;
    isSelected: boolean;
    onToggleSelect: () => void;
  }
  ```

### 4.8 CurrentCardsSection

- **Opis**: Sekcja wyświetlająca listę fiszek aktualnie przypisanych do talii.
- **Główne elementy**:
  - Nagłówek sekcji "Fiszki w talii (X)"
  - Tabela z fiszkami
  - Stan pusty gdy brak fiszek
- **Obsługiwane interakcje**: Delegowane do CurrentCardsTable
- **Obsługiwana walidacja**: Brak
- **Typy**: `FlashcardListItemDTO[]`
- **Propsy**:
  ```typescript
  interface CurrentCardsSectionProps {
    deckId: string;
    cards: FlashcardListItemDTO[];
    isLoading: boolean;
    onCardRemoved: () => void;
  }
  ```

### 4.9 CurrentCardsTable

- **Opis**: Tabela wyświetlająca fiszki w talii z możliwością usunięcia.
- **Główne elementy**:
  - Kolumny: Treść (front), Tagi, Termin (due), Akcje
  - Wiersz dla każdej fiszki
  - Responsywność - niektóre kolumny ukryte na mobile
- **Obsługiwane interakcje**:
  - Kliknięcie wiersza → nawigacja do `/app/library/:id`
  - Kliknięcie przycisku usuwania → otwarcie RemoveCardConfirmDialog
- **Obsługiwana walidacja**: Brak
- **Typy**: `FlashcardListItemDTO[]`
- **Propsy**:
  ```typescript
  interface CurrentCardsTableProps {
    cards: FlashcardListItemDTO[];
    onRowClick: (cardId: string) => void;
    onRemoveClick: (cardId: string) => void;
    removingCardId: string | null;
  }
  ```

### 4.10 CurrentCardRow

- **Opis**: Pojedynczy wiersz w tabeli fiszek w talii.
- **Główne elementy**:
  - Treść fiszki (front) - skrócona do 100 znaków
  - Tagi jako badges (max 3, pozostałe jako "+X")
  - Data due (sformatowana)
  - Przycisk usuwania (ikona kosza)
- **Obsługiwane interakcje**:
  - Kliknięcie wiersza → onRowClick
  - Kliknięcie przycisku usuwania → onRemoveClick
  - Keyboard: Delete → onRemoveClick (gdy fokus na wierszu)
- **Obsługiwana walidacja**: Brak
- **Typy**: `FlashcardListItemDTO`
- **Propsy**:
  ```typescript
  interface CurrentCardRowProps {
    card: FlashcardListItemDTO;
    onRowClick: () => void;
    onRemoveClick: () => void;
    isRemoving: boolean;
  }
  ```

### 4.11 RemoveCardConfirmDialog

- **Opis**: Dialog potwierdzenia usunięcia fiszki z talii.
- **Główne elementy**:
  - AlertDialog z shadcn/ui
  - Tytuł: "Usuń fiszkę z talii?"
  - Treść: "Fiszka pozostanie w bibliotece, ale zostanie usunięta z tej talii."
  - Przyciski: "Anuluj", "Usuń"
- **Obsługiwane interakcje**:
  - Kliknięcie "Usuń" → DELETE /api/decks/:id/cards/:card_id
  - Kliknięcie "Anuluj" → zamknięcie dialogu
  - Escape → zamknięcie dialogu
- **Obsługiwana walidacja**: Brak
- **Typy**: Brak specyficznych
- **Propsy**:
  ```typescript
  interface RemoveCardConfirmDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
    isLoading: boolean;
    cardFront: string;
  }
  ```

### 4.12 DynamicDeckContent

- **Opis**: Kontener dla funkcjonalności specyficznych dla talii dynamicznych - edycja filtrów tagów.
- **Główne elementy**:
  - FiltersEditorSection
  - SaveFiltersButton
- **Obsługiwane interakcje**: Delegowane do komponentów dzieci
- **Obsługiwana walidacja**: Brak
- **Typy**: `DeckFilter`, `TagDTO[]`
- **Propsy**:
  ```typescript
  interface DynamicDeckContentProps {
    deckId: string;
    currentFilter?: DeckFilter;
    availableTags: TagDTO[];
    onFiltersSaved: () => void;
  }
  ```

### 4.13 FiltersEditorSection

- **Opis**: Sekcja edycji filtrów tagów dla talii dynamicznej z podglądem liczby pasujących fiszek.
- **Główne elementy**:
  - TagsSelector (Command component z multi-select)
  - LiveCountBadge wyświetlający liczbę pasujących kart
  - Komunikat gdy brak wybranych tagów
- **Obsługiwane interakcje**:
  - Wybór/usunięcie taga → aktualizacja filtra i przeliczenie count
  - Debounce 500ms dla przeliczenia count
- **Obsługiwana walidacja**:
  - Minimum 1 tag wymagany do zapisania
  - Tag IDs muszą istnieć i być aktywne
- **Typy**: `TagDTO[]`, `string[]` (selectedTagIds), `DynamicDeckCountState`
- **Propsy**:
  ```typescript
  interface FiltersEditorSectionProps {
    availableTags: TagDTO[];
    selectedTagIds: string[];
    onTagsChange: (tagIds: string[]) => void;
    matchCount: number | null;
    isCountLoading: boolean;
  }
  ```

### 4.14 EditDeckDialog

- **Opis**: Dialog do edycji nazwy i opisu talii.
- **Główne elementy**:
  - Dialog z shadcn/ui
  - Formularz z polami: name (wymagane), description (opcjonalne)
  - Przyciski: "Anuluj", "Zapisz"
- **Obsługiwane interakcje**:
  - Zmiana pól formularza
  - Submit → PATCH /api/decks/:id
  - Kliknięcie "Anuluj" → zamknięcie bez zapisu
- **Obsługiwana walidacja**:
  - name: wymagane, 1-100 znaków
  - description: opcjonalne, max 500 znaków
- **Typy**: `UpdateDeckCommand`, `DeckDetailDTO`
- **Propsy**:
  ```typescript
  interface EditDeckDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    deck: DeckDetailDTO;
    onSuccess: () => void;
  }
  ```

## 5. Typy

### 5.1 Typy z API (istniejące w types.ts)

```typescript
// Szczegóły talii
interface DeckDetailDTO {
  id: string;
  name: string;
  description: string | null;
  type: DeckType; // "manual" | "dynamic"
  filter?: DeckFilter;
  card_count: number;
  due_count: number;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

// Filtr talii dynamicznej
interface DeckFilter {
  tag_ids: string[];
}

// Element listy fiszek
interface FlashcardListItemDTO {
  id: string;
  front: string;
  back: string;
  tags: TagReference[];
  state: CardState;
  due: string | null;
  created_at: string;
  updated_at: string;
}

// Referencja taga
interface TagReference {
  id: string;
  name: string;
}

// Tag pełny
interface TagDTO {
  id: string;
  name: string;
  is_active: boolean;
  created_at: string;
}

// Komenda dodania kart
interface AddCardsToDeckCommand {
  card_ids: string[];
}

// Odpowiedź dodania kart
interface AddCardsToDeckResponseDTO {
  added: number;
  deck_id: string;
  card_count: number;
}

// Odpowiedź usunięcia karty
interface RemoveCardFromDeckResponseDTO {
  success: true;
  message: string;
  card_count: number;
}

// Komenda aktualizacji talii
interface UpdateDeckCommand {
  name?: string;
  description?: string;
  filter?: DeckFilter;
}
```

### 5.2 Nowe typy widoku (do utworzenia w types.ts)

```typescript
// Stan selekcji dla dodawania kart
interface AddCardsSelectionState {
  searchQuery: string;
  selectedIds: Set<string>;
}

// Stan widoku Deck Detail
interface DeckDetailViewState {
  isEditDialogOpen: boolean;
  removeConfirmCard: FlashcardListItemDTO | null;
}

// Props dla strony Astro
interface DeckDetailPageProps {
  deckId: string;
}

// Stan wyszukiwania fiszek
interface SearchFlashcardsState {
  query: string;
  results: FlashcardListItemDTO[];
  isSearching: boolean;
  error: Error | null;
}

// Stan edytora filtrów dynamicznych
interface FiltersEditorState {
  selectedTagIds: string[];
  isDirty: boolean;
  matchCount: number | null;
  isCountLoading: boolean;
}
```

## 6. Zarządzanie stanem

### 6.1 Server State (React Query)

**useDeckDetailQuery(deckId: string)**
- Query key: `['deck', deckId]`
- Endpoint: `GET /api/decks/:id`
- staleTime: 30 sekund
- Zwraca: `DeckDetailDTO`

**useDeckCardsQuery(deckId: string)**
- Query key: `['deck-cards', deckId]`
- Endpoint: `GET /api/flashcards?deck_id=${deckId}&limit=100`
- staleTime: 30 sekund
- Zwraca: `PaginatedResponse<FlashcardListItemDTO>`

**useSearchFlashcardsQuery(query: string, excludeIds: string[])**
- Query key: `['search-flashcards', query]`
- Endpoint: `GET /api/flashcards?q=${query}&limit=20`
- enabled: `query.length >= 2`
- staleTime: 60 sekund
- Filtrowanie excludeIds wykonywane client-side

**useDynamicDeckCountQuery(tagIds: string[])**
- Query key: `['dynamic-deck-count', tagIds]`
- Endpoint: `GET /api/flashcards?tags=${tagIds.join(',')}&limit=1`
- enabled: `tagIds.length > 0`
- staleTime: 30 sekund

### 6.2 Mutations (React Query)

**useAddCardsToDeckMutation(deckId: string)**
- Endpoint: `POST /api/decks/:id/cards`
- onSuccess: invalidate `['deck', deckId]` i `['deck-cards', deckId]`
- Optimistic update: dodanie kart do cache przed response

**useRemoveCardFromDeckMutation(deckId: string)**
- Endpoint: `DELETE /api/decks/:id/cards/:card_id`
- onSuccess: invalidate `['deck', deckId]` i `['deck-cards', deckId]`
- Optimistic update: usunięcie karty z cache przed response

**useUpdateDeckMutation()**
- Endpoint: `PATCH /api/decks/:id`
- onSuccess: invalidate `['deck', deckId]`

### 6.3 Local State (useState/useReducer)

**W DeckDetail:**
```typescript
const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
const [removeConfirmCard, setRemoveConfirmCard] = useState<FlashcardListItemDTO | null>(null);
```

**W AddCardsSection:**
```typescript
const [searchQuery, setSearchQuery] = useState('');
const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
const debouncedQuery = useDebounce(searchQuery, 500);
```

**W FiltersEditorSection:**
```typescript
const [selectedTagIds, setSelectedTagIds] = useState<string[]>(initialTagIds);
const debouncedTagIds = useDebounce(selectedTagIds, 500);
```

### 6.4 Custom Hooks (do utworzenia)

**useDeckDetail(deckId: string)**
```typescript
interface UseDeckDetailReturn {
  deck: DeckDetailDTO | undefined;
  cards: FlashcardListItemDTO[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}
```

**useAddCards(deckId: string, currentCardIds: string[])**
```typescript
interface UseAddCardsReturn {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchResults: FlashcardListItemDTO[];
  isSearching: boolean;
  selectedIds: Set<string>;
  toggleSelection: (id: string) => void;
  clearSelection: () => void;
  addSelectedCards: () => Promise<void>;
  isAdding: boolean;
}
```

**useRemoveCard(deckId: string)**
```typescript
interface UseRemoveCardReturn {
  removeCard: (cardId: string) => Promise<void>;
  isRemoving: boolean;
  removingCardId: string | null;
}
```

## 7. Integracja API

### 7.1 Pobieranie szczegółów talii

**Endpoint**: `GET /api/decks/:id`

**Request**: Brak body, parametr `:id` w URL

**Response** (200 OK):
```typescript
{
  id: string;
  name: string;
  description: string | null;
  type: "manual" | "dynamic";
  filter?: { tag_ids: string[] };
  card_count: number;
  due_count: number;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}
```

**Błędy**:
- 404: Talia nie znaleziona lub nie należy do użytkownika

### 7.2 Pobieranie fiszek w talii

**Endpoint**: `GET /api/flashcards?deck_id=:id&limit=100`

**Response** (200 OK):
```typescript
{
  data: FlashcardListItemDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  }
}
```

### 7.3 Wyszukiwanie fiszek

**Endpoint**: `GET /api/flashcards?q=:query&limit=20`

**Response**: Jak powyżej

### 7.4 Dodawanie fiszek do talii

**Endpoint**: `POST /api/decks/:id/cards`

**Request**:
```typescript
{
  card_ids: string[]
}
```

**Response** (200 OK):
```typescript
{
  added: number;
  deck_id: string;
  card_count: number;
}
```

**Błędy**:
- 400: Nieprawidłowe card_ids lub talia nie jest typu manual
- 404: Talia nie znaleziona
- 422: Niektóre karty nie należą do użytkownika

### 7.5 Usuwanie fiszki z talii

**Endpoint**: `DELETE /api/decks/:id/cards/:card_id`

**Request**: Brak body

**Response** (200 OK):
```typescript
{
  success: true;
  message: "Card removed from deck";
  card_count: number;
}
```

**Błędy**:
- 400: Talia nie jest typu manual
- 404: Talia, karta lub powiązanie nie znalezione

### 7.6 Aktualizacja talii

**Endpoint**: `PATCH /api/decks/:id`

**Request**:
```typescript
{
  name?: string;
  description?: string;
  filter?: { tag_ids: string[] };
}
```

**Response** (200 OK): `DeckDetailDTO`

**Błędy**:
- 400: Nieprawidłowe dane
- 404: Talia nie znaleziona

## 8. Interakcje użytkownika

### 8.1 Przeglądanie szczegółów talii
1. Użytkownik otwiera stronę `/app/decks/:id`
2. System pobiera dane talii i fiszek
3. Wyświetlane są: nagłówek, statystyki, lista kart (manual) lub filtry (dynamic)

### 8.2 Edycja nazwy/opisu talii
1. Użytkownik klika przycisk edycji w nagłówku
2. Otwiera się dialog z formularzem
3. Użytkownik modyfikuje pola
4. Kliknięcie "Zapisz" → PATCH /api/decks/:id
5. Toast sukcesu, dialog zamyka się, dane odświeżone

### 8.3 Wyszukiwanie i dodawanie fiszek (Manual)
1. Użytkownik wpisuje w pole wyszukiwania
2. Po 500ms debounce → GET /api/flashcards?q=...
3. Wyniki wyświetlone z checkboxami (bez kart już w talii)
4. Użytkownik zaznacza wybrane fiszki
5. Kliknięcie "Dodaj wybrane (X)" → POST /api/decks/:id/cards
6. Optimistic update - karty pojawiają się w tabeli
7. Toast: "Dodano X fiszek do talii"

### 8.4 Usuwanie fiszki z talii (Manual)
1. Użytkownik klika przycisk kosza przy fiszce
2. Otwiera się dialog potwierdzenia
3. Użytkownik klika "Usuń"
4. DELETE /api/decks/:id/cards/:card_id
5. Optimistic update - karta znika z tabeli
6. Toast: "Fiszka usunięta z talii"

### 8.5 Edycja filtrów (Dynamic)
1. Użytkownik modyfikuje wybrane tagi
2. Po 500ms debounce → przeliczenie liczby pasujących kart
3. LiveCountBadge aktualizuje się
4. Kliknięcie "Zapisz filtry" → PATCH /api/decks/:id
5. Toast: "Filtry zaktualizowane (X kart pasuje)"

### 8.6 Rozpoczęcie nauki
1. Użytkownik klika "Rozpocznij naukę"
2. POST /api/sessions (tworzenie sesji)
3. Nawigacja do `/app/session/:session_id`

## 9. Warunki i walidacja

### 9.1 Walidacja po stronie klienta

| Warunek | Komponent | Efekt |
|---------|-----------|-------|
| Nazwa talii 1-100 znaków | EditDeckDialog | Disabled submit, komunikat błędu |
| Opis max 500 znaków | EditDeckDialog | Disabled submit, komunikat błędu |
| Min. 1 zaznaczona fiszka | AddCardsSection | Disabled przycisk "Dodaj wybrane" |
| Min. 1 tag (dynamic) | FiltersEditorSection | Disabled przycisk "Zapisz filtry" |
| due_count > 0 | StartLearningButton | Disabled gdy 0, tooltip |
| Query min. 2 znaki | AddCardsSection | Brak wyszukiwania |

### 9.2 Walidacja po stronie serwera

| Warunek | Endpoint | HTTP Status | Komunikat |
|---------|----------|-------------|-----------|
| Talia istnieje | Wszystkie | 404 | "Deck not found" |
| Talia należy do użytkownika | Wszystkie | 404 | "Deck not found" |
| Talia typu manual | POST/DELETE cards | 400 | "Deck is not manual type" |
| Karty istnieją | POST cards | 422 | "Some cards not found" |
| Karty należą do użytkownika | POST cards | 422 | "Some cards not owned" |
| Karta w talii | DELETE card | 404 | "Card not in deck" |
| Tag IDs istnieją | PATCH deck | 400 | "Invalid tag IDs" |

## 10. Obsługa błędów

### 10.1 Błędy sieciowe

- **Brak połączenia**: Toast z komunikatem "Brak połączenia z serwerem. Sprawdź połączenie internetowe."
- **Timeout**: Toast z komunikatem "Przekroczono czas oczekiwania. Spróbuj ponownie."

### 10.2 Błędy HTTP

| Status | Obsługa |
|--------|---------|
| 401 | Przekierowanie do /login |
| 404 (talia) | Przekierowanie do /app/decks z komunikatem |
| 404 (karta) | Toast błędu, odświeżenie listy |
| 400 | Toast z komunikatem z API |
| 422 | Toast z komunikatem z API, podświetlenie błędnych pól |
| 500 | Toast "Wystąpił błąd serwera. Spróbuj ponownie później." |

### 10.3 Rollback optimistic updates

Dla operacji z optimistic update (dodawanie/usuwanie kart):
1. Przed mutacją - zapisanie poprzedniego stanu w kontekście
2. Przy błędzie - przywrócenie poprzedniego stanu z kontekstu
3. Toast z informacją o błędzie

### 10.4 Stan pusty i edge cases

- **Talia bez fiszek (manual)**: Komunikat "Ta talia nie zawiera jeszcze żadnych fiszek. Wyszukaj i dodaj fiszki powyżej."
- **Brak wyników wyszukiwania**: Komunikat "Nie znaleziono fiszek pasujących do zapytania."
- **Wszystkie fiszki już w talii**: Komunikat "Wszystkie pasujące fiszki są już w tej talii."

## 11. Kroki implementacji

### Faza 1: Struktura i typy
1. Utworzenie pliku strony `src/pages/app/decks/[id].astro`
2. Utworzenie katalogu `src/components/deck-detail/`
3. Utworzenie pliku typów `src/components/deck-detail/types.ts`
4. Utworzenie pliku API client `src/components/deck-detail/api.ts`

### Faza 2: Główne komponenty
5. Implementacja `DeckDetail.tsx` - główny kontener
6. Implementacja `DeckDetailHeader.tsx` z breadcrumb i TypeBadge
7. Implementacja `DeckStatsCards.tsx`
8. Implementacja `StartLearningButton.tsx`

### Faza 3: Hooks
9. Implementacja `useDeckDetail.ts` (query + cards)
10. Implementacja `useAddCards.ts` (search + selection + mutation)
11. Implementacja `useRemoveCard.ts` (mutation)
12. Implementacja `useUpdateDeck.ts` (mutation)

### Faza 4: Talie manualne
13. Implementacja `ManualDeckContent.tsx`
14. Implementacja `AddCardsSection.tsx` z SearchInput
15. Implementacja `SearchResultItem.tsx`
16. Implementacja `CurrentCardsSection.tsx`
17. Implementacja `CurrentCardsTable.tsx` i `CurrentCardRow.tsx`
18. Implementacja `RemoveCardConfirmDialog.tsx`

### Faza 5: Talie dynamiczne
19. Implementacja `DynamicDeckContent.tsx`
20. Implementacja `FiltersEditorSection.tsx` z TagsSelector
21. Integracja z istniejącym `LiveCountBadge` z decks

### Faza 6: Dialogi i pomocnicze
22. Implementacja `EditDeckDialog.tsx`
23. Eksport publiczny z `src/components/deck-detail/index.ts`

### Faza 7: Integracja i testy
24. Podłączenie komponentów w stronie Astro
25. Testowanie wszystkich przepływów użytkownika
26. Obsługa błędów i edge cases
27. Optymalizacja (memoizacja, lazy loading)

### Faza 8: Polish
28. Dodanie animacji przejść (framer-motion opcjonalnie)
29. Responsywność - testy na różnych rozdzielczościach
30. Dostępność - ARIA labels, focus management
31. Toast notifications - ujednolicenie komunikatów
