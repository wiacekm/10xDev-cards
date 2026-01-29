# Architektura UI dla 10xCards

## 1. Przegląd struktury UI

### 1.1 Filozofia projektu

10xCards to aplikacja webowa do szybkiego tworzenia i nauki fiszek z wykorzystaniem AI oraz algorytmu powtórek FSRS. Architektura interfejsu użytkownika została zaprojektowana z naciskiem na:

- **Prostotę i klarowność**: Minimalizacja kroków wymaganych do realizacji głównych zadań
- **Desktop-first approach**: Optymalizacja dla użytkowników desktopowych z podstawową responsywnością mobilną
- **Feedback i transparentność**: Jasna komunikacja limitów, stanów ładowania i wyników akcji
- **Dostępność**: WCAG 2.1 AA compliance dla wszystkich interaktywnych elementów

### 1.2 Stack technologiczny

- **Frontend Framework**: Astro 5 (SSR) + React 19 (interactive islands)
- **Styling**: Tailwind CSS 4
- **UI Components**: Shadcn/ui (accessible React components)
- **Type Safety**: TypeScript 5 (strict mode)
- **State Management**: React Query (TanStack Query) dla server state + React Context dla client state
- **Forms**: React Hook Form + Zod validation
- **Routing**: Astro file-based routing z middleware auth

### 1.3 Struktura routingu

```
/                          → Landing Page (PublicLayout)
/login                     → Login with Google OAuth (PublicLayout)

/app/*                     → Authenticated routes (AppLayout + Auth Middleware)
  /app/dashboard           → Dashboard (central hub)
  /app/generate            → Generate Flashcards (AI flow)
  /app/library             → Flashcards Library (list + search)
  /app/library/:id         → Flashcard Detail (view/edit single card)
  /app/decks               → Decks Management (list)
  /app/decks/:id           → Deck Detail (view/edit deck)
  /app/session/:id         → Learning Session (FSRS review)
  /app/profile             → User Profile & Settings
  /app/usage               → Usage Statistics (detailed history)

/admin/*                   → Admin routes (AdminLayout + Admin role check)
  /admin/dashboard         → Admin Dashboard
  /admin/settings          → System Settings Management
  /admin/tags              → Tags CRUD
  /admin/stats             → System-wide Statistics
```

### 1.4 Główne założenia MVP

- **Mobile nie jest priorytetem**: Desktop-first design z podstawową responsywnością
- **Prostota nad feature richness**: Wybór prostszych implementacji (pagination vs infinite scroll)
- **Brak offline access**: Wymagane stałe połączenie internetowe
- **Brak dark mode** w MVP
- **Focus na core flow**: Generate → Review → Learn → Manage

---

## 2. Lista widoków

### 2.1 Landing Page (/)

**Ścieżka**: `/`  
**Layout**: PublicLayout

**Główny cel**: Przyciągnąć użytkowników, pokazać wartość produktu i zainicjować proces rejestracji.

**Kluczowe informacje do wyświetlenia**:
- Value proposition: "Generuj fiszki z AI w sekundach. Ucz się efektywnie z FSRS."
- Główne funkcje: AI generation, Smart scheduling (FSRS), Search & organize
- Call-to-action: "Sign in with Google" button

**Kluczowe komponenty widoku**:
- Hero section z headline i CTA
- Features grid (3 kolumny): AI Generation, FSRS Learning, Organization
- Footer z linkami (Privacy Policy, Terms of Service)

**UX, dostępność i względy bezpieczeństwa**:
- **UX**: Minimalistyczny design, wyraźny CTA, social proof (opcjonalnie: stats "X cards generated")
- **Dostępność**: Skip links, semantic HTML, alt text dla ikon, keyboard navigation
- **Bezpieczeństwo**: HTTPS only, CSP headers, no tracking cookies przed consent

---

### 2.2 Login (/login)

**Ścieżka**: `/login`  
**Layout**: PublicLayout

**Główny cel**: Umożliwić użytkownikom zalogowanie się przez OAuth Google.

**Kluczowe informacje do wyświetlenia**:
- Komunikat: "Sign in to 10xCards"
- OAuth button: "Continue with Google"
- Privacy note: "We never share your data"

**Kluczowe komponenty widoku**:
- Centered card z logo i OAuth button
- Loading state podczas redirectu

**UX, dostępność i względy bezpieczeństwa**:
- **UX**: Redirect flow (preferowany: popup modal, fallback: redirect), loading indicator
- **Dostępność**: Focus na button, keyboard Enter, ARIA label "Sign in with Google"
- **Bezpieczeństwo**: OAuth 2.0 via Supabase, httpOnly cookies, PKCE flow, redirect validation

---

### 2.3 Dashboard (/app/dashboard)

**Ścieżka**: `/app/dashboard`  
**Layout**: AppLayout (sidebar navigation)

**Główny cel**: Centralny hub dla szybkiego dostępu do głównych akcji i przeglądu aktywności.

**Kluczowe informacje do wyświetlenia**:
- Due cards count: "12 cards due today"
- Quick actions: "Generate Cards", "Start Learning" (select deck)
- Recent activity: Ostatnio dodane fiszki, ukończone sesje
- Statistics: Total cards, Today's reviews, Learning streak

**Kluczowe komponenty widoku**:
- Hero section: Welcome message + due cards count (prominent)
- Quick action buttons: 2 primary buttons (Generate, Start Learning)
- Statistics cards grid: 4 cards (Total, Due, Reviewed today, Streak)
- Recent activity feed: List z timestamp i action type
- Empty state (dla nowych userów): "Welcome! Generate your first cards to get started."

**UX, dostępność i względy bezpieczeństwa**:
- **UX**: Dashboard jako pierwszy ekran po zalogowaniu (OAuth redirect), fokus na CTA dla pustego stanu
- **Dostępność**: Headings hierarchy (h1: Dashboard, h2: Quick Actions), ARIA labels dla stats cards
- **Bezpieczeństwo**: Auth middleware protection, RLS filtering dla recent activity

---

### 2.4 Generate Flashcards (/app/generate)

**Ścieżka**: `/app/generate`  
**Layout**: AppLayout

**Główny cel**: Umożliwić użytkownikom wygenerowanie fiszek z AI na podstawie wklejanego tekstu.

**Kluczowe informacje do wyświetlenia**:
- Input form: Text area (input_text), Language selector, Count slider (1-20)
- Limits widget (persistent): Remaining tokens/generations z progress bars
- Generated cards preview: Accordion list z inline edit
- Batch actions: Save selected, Cancel

**Kluczowe komponenty widoku**:
- **Form Section**:
  - Textarea: placeholder "Paste your study material here..." (min 100 chars, max 50,000)
  - Select: Language (en, pl, etc.)
  - Slider: Flashcard count (1-20, default 10)
  - Button: "Generate" (primary, disabled if limits exceeded)
- **Limits Widget** (top bar, always visible):
  - Progress bar: Tokens (e.g., "45,000 / 100,000")
  - Progress bar: Generations (e.g., "5 / 50")
  - Countdown to reset: "Resets in 8h 23m"
  - Refresh interval: 1 min (configurable via admin)
- **Loading State**:
  - Spinner + Alert: "Generating flashcards... This usually takes 10-30 seconds."
  - Disable all inputs
- **Review Generated Cards** (po wygenerowaniu):
  - Accordion component (Shadcn/ui)
  - Collapsed state: Front (80 chars) + Back (80 chars) preview + Checkbox
  - Expanded state: Full Textarea dla front/back (inline editable), Tag selector (Command component), Checkbox
  - Batch action bar: "Save Selected (X)" button (primary), "Cancel" (secondary)

**UX, dostępność i względy bezpieczeństwa**:
- **UX**: 
  - Debounce token estimation (show estimated tokens after typing stops)
  - Optimistic UI: Expand first card automatically po wygenerowaniu
  - Toast success po zapisie: "8 flashcards saved!" z linkiem do Library
  - Error handling: 429 (limits exceeded) → Show countdown timer
- **Dostępność**: 
  - Form labels explicitly associated (htmlFor)
  - Slider accessible (keyboard arrows, aria-valuemin/max/now)
  - Accordion keyboard navigation (Arrow up/down, Space/Enter)
- **Bezpieczeństwo**: 
  - Client-side validation (Zod schema): min/max length, count range
  - Server-side validation + sanitization: Markdown only, no HTML
  - Token estimation before API call (prevent limits bypass)

---

### 2.5 Flashcards Library (/app/library)

**Ścieżka**: `/app/library`  
**Layout**: AppLayout

**Główny cel**: Przeglądanie, wyszukiwanie i zarządzanie wszystkimi fiszkami użytkownika.

**Kluczowe informacje do wyświetlenia**:
- Search bar z debounce (500ms)
- Filters: Tags (multi-select), Deck (single select), State (new/learning/review), Archived toggle
- Sort options: created_at, updated_at, due (asc/desc)
- Flashcards list: Paginated table/grid (20 per page)
- Batch operations bar (gdy karty zaznaczone): Bulk delete, Bulk add to deck

**Kluczowe komponenty widoku**:
- **Search Bar**: 
  - Input z icon search, clear button, loading spinner (podczas search)
  - Debounce 500ms (lub on submit fallback)
  - Query param sync: `?q=search-term`
- **Filters Panel**:
  - Tags filter: Command component (search-and-match, multi-select)
  - Deck filter: Select dropdown (all decks)
  - State filter: Select (All, New, Learning, Review, Relearning)
  - Archived toggle: Checkbox "Show archived"
  - Clear filters button
- **Sort Dropdown**:
  - Options: Created (newest), Created (oldest), Updated (newest), Due (soonest)
- **Flashcards List** (Table variant):
  - Columns: Checkbox, Front (truncated 100 chars), Tags (badges), State (badge), Due, Actions (menu)
  - Click row → Navigate do Flashcard Detail
  - Actions menu: Edit, Delete
- **Batch Operations Bar** (fixed top, visible gdy selected > 0):
  - Text: "X cards selected"
  - Button: "Bulk Delete" (danger)
  - Button: "Add to Deck" (opens dialog z deck selector)
  - Button: "Deselect All"
- **Pagination**:
  - Shadcn/ui Pagination component
  - Shows: Prev, 1, 2, 3, ..., Next
  - Sync z URL: `?page=2`
- **Empty State**:
  - Icon + Message: "No flashcards yet."
  - CTA: "Generate your first cards" (link do /app/generate)

**UX, dostępność i względy bezpieczeństwa**:
- **UX**: 
  - Loading skeletons podczas fetch (zamiast spinner)
  - URL state dla filters/search/sort (bookmarking, sharing)
  - Optimistic update dla bulk operations (rollback on error)
  - Toast notifications dla bulk actions: "5 cards deleted", "8 cards added to deck"
- **Dostępność**: 
  - Table z proper headers (th), ARIA sort attributes
  - Search input: aria-label "Search flashcards", aria-live region dla results count
  - Keyboard navigation: Tab przez checkboxes, Enter dla row click
- **Bezpieczeństwo**: 
  - Server-side pagination (nie zwracaj wszystkich kart)
  - RLS filtering (automatic user_id check)
  - Rate limiting: 1000 req/min per user

---

### 2.6 Flashcard Detail (/app/library/:id)

**Ścieżka**: `/app/library/:id`  
**Layout**: AppLayout

**Główny cel**: Szczegółowy widok i edycja pojedynczej fiszki z wszystkimi metadanymi.

**Kluczowe informacje do wyświetlenia**:
- Breadcrumb: "Library > [Flashcard front truncated]"
- Content: Front/back (Markdown editor z toggle edit/preview)
- Tags: Inline search-and-match selector
- Decks: Multi-select assignment
- Source: Collapsible section z excerpt + offsets
- FSRS Info: State, Due date, Reps (technical details ukryte)
- History: Rollback option (jeśli backup exists)

**Kluczowe komponenty widoku**:
- **Breadcrumbs**: "Library > What is TypeScript?"
- **Content Section**:
  - MarkdownEditor component (reusable)
  - Toggle: "Edit" / "Preview" mode
  - Textarea dla edit, react-markdown dla preview
  - Sanitization: no HTML tags allowed
- **Tags Section**:
  - Label: "Tags"
  - Command component: Search + select z predefined tags
  - Selected tags: Badges z remove button
- **Decks Section**:
  - Label: "Assign to Decks"
  - Multi-select: Checkboxes dla all user decks
- **Source Section** (collapsible, Accordion):
  - Label: "Source" (collapsed by default)
  - Excerpt: Read-only text
  - Offsets: "Characters 150-250 from original text"
- **FSRS Info Section**:
  - State badge: "Review" (color-coded)
  - Due: "Next review: Jan 28, 2026 10:00 AM"
  - Reps: "Reviewed 5 times"
  - Technical details hidden: stability, difficulty (admin-only via direct DB access)
- **History Section** (dropdown menu):
  - Button: "Actions" (3 dots icon)
  - Menu items: "View History", "Rollback to Previous Version"
  - Rollback: Shows dialog z preview (side-by-side diff przed/po)
  - Confirmation: "Restore this version?" (primary: Restore, secondary: Cancel)
- **Action Buttons**:
  - "Save" (primary)
  - "Delete" (danger, shows confirmation dialog)

**UX, dostępność i względy bezpieczeństwa**:
- **UX**: 
  - Auto-save draft do localStorage (prevent data loss)
  - Toast feedback: "Flashcard updated", "Rollback successful"
  - Unsaved changes warning: Prompt on navigation if dirty form
  - Markdown preview live update (debounce 300ms)
- **Dostępność**: 
  - Keyboard shortcuts: Ctrl+S (save), Ctrl+E (toggle edit/preview)
  - Focus management: Po save, focus wraca do Save button
  - ARIA labels: "Edit front content", "Preview mode enabled"
- **Bezpieczeństwo**: 
  - Client validation: Zod schema (max length 5000 chars)
  - Server validation: Markdown sanitization, RLS check (user_id)
  - Rollback validation: Check backup TTL (24h), excerpt match

---

### 2.7 Decks List (/app/decks)

**Ścieżka**: `/app/decks`  
**Layout**: AppLayout

**Główny cel**: Przeglądanie i zarządzanie taliami (manual + dynamic).

**Kluczowe informacje do wyświetlenia**:
- Decks grid: Name, Description, Type badge, Card count, Due count
- Create Deck button (primary)
- Start Learning button na każdym decku (jeśli due > 0)

**Kluczowe komponenty widoku**:
- **Create Deck Button**: Prominent CTA (top right)
- **Decks Grid** (Card layout):
  - Each card:
    - Header: Deck name + Type badge (Manual/Dynamic)
    - Description: Truncated 150 chars
    - Stats: "45 cards | 12 due"
    - Actions: "Start Learning" button (primary), Actions menu (Edit, Delete)
- **Create/Edit Deck Dialog** (Shadcn/ui Dialog):
  - Form fields:
    - Name: Input (required, max 100 chars)
    - Description: Textarea (optional, max 500 chars)
    - Type: Radio buttons (Manual, Dynamic)
    - If Dynamic: Tag filters (Command multi-select)
    - Live count: "23 cards match these filters" (debounce 500ms)
  - Actions: "Create Deck" / "Save Changes" (primary), "Cancel" (secondary)
- **Empty State**:
  - Icon + Message: "No decks yet."
  - CTA: "Create your first deck"

**UX, dostępność i względy bezpieczeństwa**:
- **UX**: 
  - Hover states na cards (subtle elevation)
  - "Start Learning" disabled jeśli due = 0 (tooltip: "No cards due")
  - Toast success: "Deck created!", "Deck deleted"
  - Confirmation dialog dla delete: "Delete 'Computer Science'? Cards will remain in Library."
- **Dostępność**: 
  - Grid navigation: Tab przez cards, Enter dla "Start Learning"
  - Dialog focus trap (focus na first input on open, Escape to close)
  - ARIA labels: "Start learning Computer Science deck"
- **Bezpieczeństwo**: 
  - RLS: Only own decks visible
  - Validation: Deck name required, tag IDs must exist and be active

---

### 2.8 Deck Detail (/app/decks/:id)

**Ścieżka**: `/app/decks/:id`  
**Layout**: AppLayout

**Główny cel**: Zarządzanie zawartością talii (manual: add/remove cards, dynamic: edit filters).

**Kluczowe informacje do wyświetlenia**:
- Deck header: Name, Description, Type badge
- Stats: Total cards, Due cards
- For Manual: Search + add cards, List of current cards
- For Dynamic: Tag filters editor, Live count
- Start Learning button (primary)

**Kluczowe komponenty widoku**:
- **Header**:
  - Breadcrumb: "Decks > [Deck name]"
  - Name + Edit button
  - Type badge: "Manual" / "Dynamic"
- **Stats Cards**:
  - "45 Total Cards"
  - "12 Cards Due"
- **Manual Deck - Add Cards Section**:
  - Search input: "Search flashcards to add..."
  - Results list: Flashcards z checkbox (multi-select)
  - Button: "Add Selected (X)" (primary)
- **Manual Deck - Current Cards List**:
  - Table: Front, Tags, Due, Actions (Remove button)
- **Dynamic Deck - Filters Section**:
  - Tag multi-select: Command component
  - Live count: "23 cards match" (updates z debounce 500ms)
  - Button: "Save Filters" (primary)
- **Start Learning Button**: 
  - Prominent placement (top right)
  - Disabled jeśli due = 0

**UX, dostępność i względy bezpieczeństwa**:
- **UX**: 
  - Optimistic update: Karty dodane instantly (rollback on error)
  - Toast: "3 cards added to deck", "Filters updated (23 cards match)"
  - Confirmation dla remove: "Remove card from deck? Card will remain in Library."
- **Dostępność**: 
  - Search debounce z loading spinner
  - Keyboard shortcuts: Enter dla add, Delete dla remove
- **Bezpieczeństwo**: 
  - RLS: Only own decks and cards
  - Validation: Card IDs must exist and be owned by user

---

### 2.9 Learning Session (/app/session/:id)

**Ścieżka**: `/app/session/:id`  
**Layout**: AppLayout (simplified - hide sidebar opcjonalnie)

**Główny cel**: Aktywna nauka z FSRS - review cards z rating buttons.

**Kluczowe informacje do wyświetlenia**:
- Progress bar: "7 / 12 cards"
- Card display: Front/Back (full text, nie truncated)
- Show Answer button (reveals back)
- Rating buttons: Again (1), Hard (2), Good (3), Easy (4)
- Session info: Deck name, Elapsed time

**Kluczowe komponenty widoku**:
- **Progress Bar** (top):
  - Shadcn/ui Progress component
  - Text: "7 / 12 cards"
  - Percentage: 58%
- **Card Display** (centered, large):
  - Front view: Large card z pytaniem
  - "Show Answer" button (primary, large)
  - Back view (after reveal): Large card z odpowiedzią
  - Markdown rendering: react-markdown
- **Rating Buttons** (tylko po reveal):
  - 4 buttons w row (równej szerokości):
    - Again: Red, icon ❌, label "Again", shortcut (1)
    - Hard: Yellow, icon ⚠️, label "Hard", shortcut (2)
    - Good: Green, icon ✓, label "Good", shortcut (3)
    - Easy: Blue, icon ✓✓, label "Easy", shortcut (4)
  - Keyboard shortcuts visible (badge na button)
- **Session Footer**:
  - Deck name: "Computer Science Basics"
  - Elapsed time: "12:34"
- **Session Summary** (po complete):
  - Card z stats: "Completed 12/12 cards"
  - Duration: "15 minutes"
  - Breakdown: "Again: 2, Hard: 3, Good: 6, Easy: 1"
  - Buttons: "Back to Dashboard" (primary), "Review Another Deck" (secondary)

**UX, dostępność i względy bezpieczeństwa**:
- **UX**: 
  - Immersive mode: Hide sidebar (opcjonalnie, toggle)
  - Keyboard shortcuts: 1/2/3/4 (ratings), Space (show answer), Escape (exit session)
  - Loading next card: Smooth transition (fade in/out)
  - Progress feedback: Progress bar updates instantly
  - Session completion: Redirect to summary (no intermediate state)
- **Dostępność**: 
  - Focus management: Po show answer, focus na Good button (default action)
  - Keyboard-only navigation: Tab, Space, Number keys
  - Screen reader: Announce progress "7 out of 12 cards"
  - High contrast: Rating button colors distinct
- **Bezpieczeństwo**: 
  - Session ID validation: Must be owned by user
  - Snapshot enforcement: Only cards from session snapshot can be reviewed
  - Review logging: Immutable audit trail (review_logs table)

---

### 2.10 User Profile (/app/profile)

**Ścieżka**: `/app/profile`  
**Layout**: AppLayout

**Główny cel**: Zarządzanie ustawieniami użytkownika i preferencjami.

**Kluczowe informacje do wyświetlenia**:
- User info: Email, Role (user/admin)
- Preferences: Language (en/pl)
- Usage limits: Current usage (read-only), Daily limits
- Dangerous zone: Delete Account button

**Kluczowe komponenty widoku**:
- **Profile Section**:
  - Avatar: Initials badge (brak upload images w MVP)
  - Email: Read-only (from OAuth)
  - Role badge: "User" / "Admin"
- **Preferences Section**:
  - Language selector: Radio buttons (English, Polski)
  - (Theme removed z MVP - no dark mode)
- **Usage Limits Section**:
  - Card z stats:
    - "Tokens Used: 45,000 / 100,000"
    - "Generations Used: 5 / 50"
    - "Resets in: 8h 23m"
  - Link: "View detailed usage history" → /app/usage
- **Dangerous Zone** (separated, red border):
  - Warning text: "Permanently delete your account and all data"
  - Button: "Delete Account" (danger styling)
  - Click → AlertDialog:
    - Title: "Are you absolutely sure?"
    - Description: "This action cannot be undone. All your flashcards, decks, and progress will be permanently deleted."
    - Input: "Type your password to confirm"
    - Checkbox: "I understand my data will be deleted"
    - Actions: "Permanently Delete Account" (danger, disabled until checkbox + password), "Cancel"

**UX, dostępność i względy bezpieczeństwa**:
- **UX**: 
  - Auto-save preferences (no explicit Save button)
  - Toast: "Language changed to Polski"
  - Delete flow: Multi-step confirmation (prevent accidental deletion)
- **Dostępność**: 
  - Dangerous actions clearly labeled (red, warning icon)
  - Focus na Cancel button w delete dialog (safer default)
- **Bezpieczeństwo**: 
  - Password confirm dla delete (via Supabase re-authentication)
  - Header `X-Confirm-Deletion: true` required
  - Cascade delete via DB constraints (all user data)

---

### 2.11 Usage Statistics (/app/usage)

**Ścieżka**: `/app/usage`  
**Layout**: AppLayout

**Główny cel**: Szczegółowa historia użycia tokenów i generacji AI.

**Kluczowe informacje do wyświetlenia**:
- Usage history: Last 7-90 days (selectable)
- Daily breakdown: Date, Tokens used, Generations count
- Chart: Line/bar chart z usage over time

**Kluczowe komponenty widoku**:
- **Date Range Selector**: Tabs (7 days, 30 days, 90 days)
- **Usage Chart**: Recharts component (line chart)
- **Usage Table**: 
  - Columns: Date, Tokens, Generations
  - Sort: Date descending (newest first)
- **Summary Stats**: Total tokens (period), Total generations (period)

**UX, dostępność i względy bezpieczeństwa**:
- **UX**: Chart interactive (hover tooltips), Export CSV button (optional)
- **Dostępność**: Table accessible, Chart alt text "Usage over time"
- **Bezpieczeństwo**: RLS filtering (tylko własne dane)

---

### 2.12 Admin Dashboard (/admin/dashboard)

**Ścieżka**: `/admin/dashboard`  
**Layout**: AdminLayout (osobny layout, admin nav)

**Główny cel**: Przegląd systemu dla administratorów.

**Kluczowe informacje do wyświetlenia**:
- System stats: Total users, Total flashcards, Total tokens used
- Recent activity: User registrations, Flashcard generations

**Kluczowe komponenty widoku**:
- Stats cards grid: Users, Flashcards, AI Generations, Acceptance Rate
- Activity feed: Recent events

**UX, dostępność i względy bezpieczeństwa**:
- **UX**: Real-time updates (opcjonalnie, polling every 30s)
- **Dostępność**: Stats cards keyboard navigable
- **Bezpieczeństwo**: Admin role check w middleware, 403 Forbidden dla non-admins

---

### 2.13 System Settings (/admin/settings)

**Ścieżka**: `/admin/settings`  
**Layout**: AdminLayout

**Główny cel**: Zarządzanie ustawieniami systemowymi (limity, języki, itp.).

**Kluczowe informacje do wyświetlenia**:
- System settings list: Key-value pairs
- Edit forms: Inline lub modal

**Kluczowe komponenty widoku**:
- Settings table: Key, Value, Description, Actions (Edit)
- Edit dialog: Form z input dla value, Save/Cancel

**UX, dostępność i względy bezpieczeństwa**:
- **UX**: Inline editing z auto-save lub explicit Save button
- **Dostępność**: Form labels, keyboard navigation
- **Bezpieczeństwo**: Admin-only, validation dla values (e.g., limits > 0)

---

### 2.14 Tags Management (/admin/tags)

**Ścieżka**: `/admin/tags`  
**Layout**: AdminLayout

**Główny cel**: CRUD operations dla predefined tags list.

**Kluczowe informacje do wyświetlenia**:
- Tags table: Name, Is Active, Actions (Edit, Delete)
- Create Tag button

**Kluczowe komponenty widoku**:
- Tags table z DataTable component (TanStack Table)
- Create/Edit dialog: Name input, Is Active checkbox
- Delete confirmation: "Delete 'programming'? Cards with this tag will keep it but can't assign new."

**UX, dostępność i względy bezpieczeństwa**:
- **UX**: Search/filter w table, Toast success/error
- **Dostępność**: Table accessible, Dialog focus trap
- **Bezpieczeństwo**: Admin-only, CASCADE delete dla card_tags

---

### 2.15 System Statistics (/admin/stats)

**Ścieżka**: `/admin/stats`  
**Layout**: AdminLayout

**Główny cel**: System-wide analytics i metryki (MVP success criteria).

**Kluczowe informacje do wyświetlenia**:
- Acceptance rate: (AI-generated saved) / (AI-generated total) * 100
- Modified ratio: Levenshtein distance dla edited cards
- User stats: Total, Active last 7 days, New this period
- Flashcard stats: Total, AI-generated, Manual
- Token usage: Total, Avg per user
- Reviews: Total, Rating distribution

**Kluczowe komponenty widoku**:
- **Key Metrics Cards**:
  - Acceptance Rate: "78%" (target ≥75%)
  - Color-coded: Green jeśli ≥75%, Red jeśli <75%
- **Charts**:
  - Acceptance rate over time (line chart)
  - Rating distribution (pie chart)
  - Token usage over time (bar chart)
- **Tables**:
  - Top users by flashcards
  - Top users by tokens used

**UX, dostępność i względy bezpieczeństwa**:
- **UX**: Date range selector (last 7/30/90 days), Export CSV
- **Dostępność**: Charts alt text, Tables accessible
- **Bezpieczeństwo**: Admin-only, aggregated data (no individual user PII)

---

## 3. Mapa podróży użytkownika

### 3.1 Flow 1: Pierwszy użytkownik (Cold Start)

**Cel**: Onboarding nowego użytkownika od landing page do pierwszych wygenerowanych fiszek.

**Kroki**:

1. **Landing Page** (`/`)
   - User widzi value proposition: "Generate flashcards with AI in seconds"
   - Click: "Sign in with Google" button

2. **OAuth Flow** (`/login` → Google → callback)
   - Redirect do Google OAuth
   - User autoryzuje aplikację
   - Callback z JWT token

3. **Dashboard - Empty State** (`/app/dashboard`)
   - First screen po zalogowaniu
   - Empty state: "Welcome! Generate your first cards to get started."
   - CTA: "Generate Cards" button (prominent)

4. **Generate Flashcards** (`/app/generate`)
   - User pasuje tekst (np. notatki z wykładu)
   - Wybiera język: "English"
   - Ustawia liczbę: 10 fiszek
   - Sprawdza limits widget: "100,000 tokens remaining"
   - Click: "Generate"

5. **Loading State**
   - Spinner + Alert: "Generating... 10-30 seconds"
   - Disable inputs

6. **Review Generated Cards**
   - Accordion list z 10 kartami (collapsed)
   - User expand pierwszą kartę
   - Inline edit: Poprawia typo w "back"
   - Select/deselect: Zaznacza 8 z 10 kart (odrzuca 2 słabe)
   - Click: "Save Selected (8)"

7. **Success Toast + Redirect**
   - Toast: "8 flashcards saved!"
   - Link w toast: "View in Library"
   - Auto redirect do `/app/library` (lub Dashboard)

8. **Library - First Cards** (`/app/library`)
   - User widzi swoje pierwsze 8 fiszek w liście
   - End of flow

**Pain points rozwiązane**:
- ✅ Szybki start: Od pustego stanu do pierwszych kart w <5 minut
- ✅ Transparentność: Limits widget pokazuje pozostałe zasoby
- ✅ Kontrola: User może edytować i odrzucać wygenerowane karty

---

### 3.2 Flow 2: Core MVP - Generowanie i nauka

**Cel**: Główny przypadek użycia - wygenerowanie fiszek i nauka z FSRS.

**Kroki**:

1. **Dashboard** (`/app/dashboard`)
   - User widzi: "12 cards due today"
   - Decyduje się najpierw wygenerować nowe fiszki
   - Click: "Generate Cards"

2. **Generate Flashcards** (`/app/generate`)
   - Paste text: Długi artykuł (5000 chars)
   - Language: "English"
   - Count: 15 fiszek
   - Sprawdza limits: "45,000 / 100,000 tokens" (wystarczy)
   - Click: "Generate"

3. **AI Generation** (backend)
   - POST /api/flashcards/generate
   - Estymacja tokenów: ~2500
   - AI generuje 15 kart z source excerpts
   - Response: batch_id, cards[], tokens_used

4. **Review & Edit**
   - Accordion z 15 kartami
   - User expand kilka kart: 
     - Karta 3: Edit back (dodaje więcej detali)
     - Karta 7: Edit front (uprość pytanie)
     - Karta 12: Deselect (słaba karta)
   - Selected: 14 z 15
   - Click: "Save Selected (14)"

5. **Batch Save** (backend)
   - POST /api/flashcards/batch
   - Walidacja: Source excerpts must match input_text
   - Insert 14 kart do DB
   - Increment usage: tokens_used, generation_count

6. **Success + Limits Update**
   - Toast: "14 flashcards saved!"
   - Limits widget: "47,500 / 100,000 tokens" (live update)
   - Redirect: Dashboard

7. **Dashboard - Due Cards** (`/app/dashboard`)
   - User widzi: "26 cards due today" (12 old + 14 new)
   - Click: "Start Learning"
   - Dialog: "Select a deck" (list z decks)
   - User select: "All Cards" (default deck)

8. **Create Session** (backend)
   - POST /api/sessions { deck_id: "all-cards", max_cards: 20 }
   - Snapshot: 20 due cards z deck (fixed for session)
   - Response: session_id, snapshot_card_ids

9. **Learning Session** (`/app/session/:id`)
   - Progress: "1 / 20 cards"
   - Card front: "What is polymorphism?"
   - User reads → Click: "Show Answer"
   - Card back revealed: "The ability of objects to take multiple forms..."
   - User thinks: "Easy!"
   - Click: "Easy (4)" lub keyboard: Press 4

10. **Submit Review** (backend)
    - POST /api/sessions/:id/reviews { card_id, rating: "easy" }
    - FSRS algorithm: Update stability, difficulty, due date
    - Log review: snapshot state_before/after

11. **Next Card** (loop steps 9-10)
    - GET /api/sessions/:id/next
    - Progress: "2 / 20 cards"
    - Repeat for remaining cards

12. **Session Complete** (po 20 kartach)
    - POST /api/sessions/:id/complete
    - Session Summary: "Completed 20/20 cards"
    - Duration: "15 minutes"
    - Breakdown: "Again: 3, Hard: 5, Good: 9, Easy: 3"
    - Buttons: "Back to Dashboard", "Review Another Deck"

13. **Dashboard - Updated State** (`/app/dashboard`)
    - Due cards: "6 cards due today" (26 - 20 reviewed)
    - Stats updated: "20 reviews today"
    - End of flow

**Pain points rozwiązane**:
- ✅ Szybkie generowanie: AI tworzy 15 kart w ~20s
- ✅ Kontrola jakości: User edytuje i odrzuca słabe karty (acceptance rate tracking)
- ✅ Efektywna nauka: FSRS scheduling, keyboard shortcuts, progress tracking

---

### 3.3 Flow 3: Zarządzanie biblioteką

**Cel**: Wyszukiwanie, filtrowanie i edycja istniejących fiszek.

**Kroki**:

1. **Dashboard** (`/app/dashboard`)
   - User przypomina sobie konkretną fiszkę do edycji
   - Click: "Library" (sidebar nav)

2. **Library - Search** (`/app/library`)
   - Full list: 150 fiszek (paginated, 20 per page)
   - User wpisuje w search: "polymorphism"
   - Debounce 500ms → API call
   - Results: 3 fiszki match

3. **Flashcard Detail** (`/app/library/:id`)
   - User click na pierwszą kartę
   - Breadcrumb: "Library > What is polymorphism?"
   - Widzi content: front/back w preview mode
   - Click: Toggle do "Edit" mode

4. **Edit Content**
   - Markdown editor w edit mode
   - User dodaje przykład kodu do "back"
   - Tags: Dodaje nowy tag "object-oriented"
   - Decks: Przypisuje do "Computer Science 101"

5. **Save Changes**
   - Click: "Save" button
   - Backup trigger: Previous version saved (24h TTL)
   - Toast: "Flashcard updated"
   - FSRS state: Pozostaje bez zmian (update nie resetuje schedule)

6. **Browse More Cards**
   - Click: Breadcrumb "Library" → Back do list
   - Search cleared (lub persist query)
   - User browse dalej
   - End of flow

**Pain points rozwiązane**:
- ✅ Szybkie wyszukiwanie: Debounced search, server-side filtering
- ✅ Safety net: Rollback 1-poziomowy (24h) dla przypadkowych zmian
- ✅ Organization: Tags + Decks dla categorization

---

### 3.4 Flow 4: Talie (Manual + Dynamic)

**Cel**: Tworzenie talii do organizacji i targeted learning.

**Kroki**:

1. **Dashboard** (`/app/dashboard`)
   - User chce stworzyć talię dla konkretnego tematu
   - Click: "Decks" (sidebar nav)

2. **Decks List** (`/app/decks`)
   - User widzi istniejące talie: "Computer Science", "Mathematics"
   - Click: "Create Deck" button

3. **Create Deck Dialog**
   - Name: "Python Programming"
   - Description: "All Python-related flashcards"
   - Type: Radio button "Dynamic" (selected)
   - Tag filters: Search "python" → Select tag "python"
   - Live count: "23 cards match these filters"
   - Click: "Create Deck"

4. **Deck Created**
   - Toast: "Deck created!"
   - Redirect: Deck Detail (`/app/decks/:id`)

5. **Deck Detail - Dynamic** (`/app/decks/:id`)
   - Header: "Python Programming" (Dynamic badge)
   - Stats: "23 Total Cards | 8 Cards Due"
   - Filters section: Tag "python" (editable)
   - Click: "Start Learning"

6. **Create Session** (backend)
   - POST /api/sessions { deck_id }
   - Query cards: WHERE tag_id = 'python' AND due < NOW()
   - Snapshot: 8 due cards (fixed for session)

7. **Learning Session** (`/app/session/:id`)
   - Progress: "1 / 8 cards"
   - (Flow identyczny jak 3.2 steps 9-12)

8. **Manual Deck Creation** (alternative path)
   - User tworzy nową talię: Type "Manual"
   - Deck Detail: Search cards to add
   - Search: "algorithm"
   - Results: 15 fiszek
   - Multi-select: Zaznacza 10 kart
   - Click: "Add Selected (10)"
   - Toast: "10 cards added to deck"

**Pain points rozwiązane**:
- ✅ Flexible organization: Manual (explicit) vs Dynamic (filters)
- ✅ Targeted learning: Start session dla specific deck
- ✅ Live feedback: Count updates dla dynamic decks

---

### 3.5 Flow 5: Edge Case - Limits Exceeded

**Cel**: Obsługa scenariusza, gdy user przekracza daily limits.

**Kroki**:

1. **Generate Flashcards** (`/app/generate`)
   - User paste duży tekst (30,000 chars)
   - Count: 20 fiszek
   - Limits widget: "95,000 / 100,000 tokens used"
   - Click: "Generate"

2. **Token Estimation** (backend)
   - Estimate: ~8000 tokens needed
   - Current usage: 95,000
   - Calculation: 95,000 + 8000 = 103,000 > 100,000 (limit)
   - Response: 429 Too Many Requests

3. **Limits Exceeded UI**
   - Error toast: "Daily limit exceeded"
   - Message: "You've used 95,000 / 100,000 tokens today"
   - Countdown: "Limit resets in 8h 23m"
   - Generate button: Disabled
   - Limits widget: Red progress bar (95%)

4. **User Options**
   - Option 1: Wait dla reset (00:00 UTC)
   - Option 2: Reduce request size:
     - User reduces count: 20 → 10 fiszek
     - Shorter text: 30,000 → 15,000 chars
     - New estimate: ~3500 tokens
     - 95,000 + 3500 = 98,500 < 100,000 ✅
     - Click: "Generate" → Success

**Pain points rozwiązane**:
- ✅ Transparentność: Clear limits communication
- ✅ Kontrola kosztów: Hard limits prevent overuse
- ✅ Guidance: Countdown do reset, suggestion to reduce size

---

## 4. Układ i struktura nawigacji

### 4.1 Primary Navigation (Sidebar)

**Desktop (≥1024px)**: Persistent sidebar (left side, 240px width)

**Struktura**:
```
┌─────────────────────┐
│ 10xCards Logo       │
├─────────────────────┤
│ 🏠 Dashboard        │
│ ✨ Generate         │
│ 📚 Library          │
│ 📁 Decks            │
│ 👤 Profile          │
│ [🔧 Admin]          │ ← Only dla admin role
├─────────────────────┤
│ User Menu           │
│ • Usage Stats       │
│ • Logout            │
└─────────────────────┘
```

**Mobile/Tablet (<1024px)**: Hamburger menu (Sheet component)

**Struktur**a:
```
Top Bar:
┌─────────────────────────────────┐
│ ☰  10xCards Logo      [Limits] │
└─────────────────────────────────┘

Sheet (overlay po click hamburger):
┌─────────────────────┐
│ 🏠 Dashboard        │
│ ✨ Generate         │
│ 📚 Library          │
│ 📁 Decks            │
│ 👤 Profile          │
│ ─────────────────── │
│ 📊 Usage Stats      │
│ 🚪 Logout           │
└─────────────────────┘
```

**Navigation Behaviors**:
- **Active state**: Highlighted (bg-primary/10, border-l-2)
- **Hover state**: Subtle bg-gray-100 (light mode)
- **Icons**: 20px, consistent style (Lucide icons)
- **Labels**: Always visible on desktop, hidden on collapsed sidebar (future)
- **Keyboard**: Tab navigation, Enter to activate

### 4.2 Top Bar (Global)

**Layout** (fixed top, full width):
```
┌────────────────────────────────────────────────────────────┐
│ [Breadcrumbs]           [Limits Widget]     [User Menu]    │
└────────────────────────────────────────────────────────────┘
```

**Components**:

1. **Breadcrumbs** (left):
   - Pokazywane tylko w detail views
   - Example: "Library > What is polymorphism?"
   - Separator: "/"
   - Links: Clickable (except last item)

2. **Limits Widget** (center):
   - Persistent visibility (wszystkie authenticated pages)
   - Layout (horizontal):
     ```
     [⚡ 45K/100K] [🎯 5/50] [🕐 8h 23m]
     ```
   - Components:
     - Tokens: Progress bar (mini, 80px width)
     - Generations: Progress bar (mini, 60px width)
     - Reset countdown: Text (updates every minute)
   - States:
     - Normal: Green/Blue
     - Warning (>80%): Yellow
     - Critical (>95%): Red
   - Click: Tooltip z details (lub link do /app/usage)

3. **User Menu** (right):
   - Avatar: Initials badge (e.g., "MW")
   - Dropdown (click):
     - Profile
     - Usage Statistics
     - Logout

### 4.3 Secondary Navigation

**Contextual Navigation** (w-specific views):

1. **Library** (`/app/library`):
   - Filters panel (top, collapsible):
     ```
     [Search...] [Tags ▼] [Deck ▼] [State ▼] [☐ Archived]
     ```
   - Sort dropdown (top right):
     ```
     Sort: [Created (newest) ▼]
     ```

2. **Flashcard Detail** (`/app/library/:id`):
   - Breadcrumbs: "Library > [Card]"
   - Action buttons (top right):
     ```
     [Save] [Delete] [⋮ Actions]
     ```

3. **Learning Session** (`/app/session/:id`):
   - Minimalist (hide sidebar opcjonalnie)
   - Only progress + session info

### 4.4 Navigation Flows

**User Journey Navigation Map**:

```
Landing (/) 
  → Login (/login)
    → Dashboard (/app/dashboard)
      ├─→ Generate (/app/generate)
      │     → Review → Save → Library
      ├─→ Library (/app/library)
      │     ├─→ Flashcard Detail (/app/library/:id)
      │     └─→ (Back to Library)
      ├─→ Decks (/app/decks)
      │     ├─→ Deck Detail (/app/decks/:id)
      │     │     └─→ Start Learning → Session
      │     └─→ Create Deck → Deck Detail
      ├─→ Start Learning → Select Deck → Session (/app/session/:id)
      │     └─→ Complete → Summary → Dashboard
      ├─→ Profile (/app/profile)
      │     ├─→ Usage Stats (/app/usage)
      │     └─→ Delete Account (modal)
      └─→ [Admin] Admin Dashboard (/admin/dashboard)
            ├─→ Settings (/admin/settings)
            ├─→ Tags (/admin/tags)
            └─→ Stats (/admin/stats)
```

**Navigation Patterns**:

1. **Hub-and-Spoke**: Dashboard jako centralny hub
2. **Breadcrumb Trail**: Detail views (Library, Decks) z back navigation
3. **Linear Flow**: Generate → Review → Save (single direction)
4. **Immersive Mode**: Learning Session (minimal chrome)

### 4.5 Keyboard Navigation

**Global Shortcuts** (throughout app):
- `Ctrl/Cmd + K`: Open search (Command palette - future)
- `Ctrl/Cmd + /`: Toggle sidebar (desktop)
- `Escape`: Close modals/dialogs

**Page-Specific Shortcuts**:

**Library**:
- `F` or `/`: Focus search input
- `N`: New flashcard (manual create)

**Flashcard Detail**:
- `Ctrl/Cmd + S`: Save changes
- `Ctrl/Cmd + E`: Toggle edit/preview mode

**Learning Session**:
- `Space`: Show answer / Next card
- `1`: Again
- `2`: Hard
- `3`: Good
- `4`: Easy
- `Escape`: Exit session (with confirmation)

**Accessibility**:
- **Tab order**: Logical flow (top to bottom, left to right)
- **Focus indicators**: Visible ring (2px, primary color)
- **Skip links**: "Skip to main content" (hidden until focus)

---

## 5. Kluczowe komponenty

### 5.1 Layouts (Astro Components)

#### PublicLayout.astro
**Przeznaczenie**: Landing page, Login  
**Struktura**:
```astro
<html>
  <head>
    <meta charset="utf-8" />
    <title>10xCards - AI-powered Flashcards</title>
    <meta name="viewport" content="width=device-width" />
  </head>
  <body>
    <header>
      <!-- Logo + CTA -->
    </header>
    <main>
      <slot />
    </main>
    <footer>
      <!-- Links: Privacy, Terms -->
    </footer>
  </body>
</html>
```

#### AppLayout.astro
**Przeznaczenie**: Authenticated routes (/app/*)  
**Struktura**:
```astro
<html>
  <head>
    <title>{pageTitle} - 10xCards</title>
  </head>
  <body>
    <div class="flex h-screen">
      <Sidebar />
      <div class="flex-1 flex flex-col">
        <TopBar>
          <Breadcrumbs />
          <LimitsWidget />
          <UserMenu />
        </TopBar>
        <main class="flex-1 overflow-auto p-6">
          <slot />
        </main>
      </div>
    </div>
    <Toaster />
  </body>
</html>
```

**Props**: `pageTitle: string`, `breadcrumbs?: Breadcrumb[]`

#### AdminLayout.astro
**Przeznaczenie**: Admin routes (/admin/*)  
**Struktura**: Similar to AppLayout, ale z innym sidebar nav (Admin-specific links)

---

### 5.2 React Components (Islands)

#### GenerateFlashcardsForm.tsx
**Przeznaczenie**: AI generation form + preview  
**Props**: `availableTags: Tag[]`, `currentLimits: LimitsData`  
**State**: `inputText`, `language`, `count`, `generatedCards`, `selectedCards`  
**Key Features**:
- Form validation (Zod schema)
- Token estimation (debounced)
- Generate button (disabled logic)
- Limits check przed submit

**Sub-components**:
- `ReviewGeneratedCards.tsx`: Accordion z inline edit

#### ReviewGeneratedCards.tsx
**Przeznaczenie**: Accordion list z generated cards  
**Props**: `cards: GeneratedCard[]`, `onSave: (selected: Card[]) => void`  
**State**: `selectedIds`, `editedCards`  
**Key Features**:
- Accordion (Shadcn/ui)
- Inline edit: Textarea dla front/back
- Tag selector: Command component
- Multi-select: Checkboxes
- Batch action bar: "Save Selected (X)"

#### FlashcardsList.tsx
**Przeznaczenie**: Paginated library list  
**Props**: `initialData: Flashcard[]`, `filters: FilterState`  
**State**: React Query dla server state, URL state dla filters/pagination  
**Key Features**:
- Search bar (debounced)
- Filters panel (Command dla tags)
- Table/Grid layout (toggle)
- Batch operations (bulk delete, add to deck)
- Pagination (Shadcn/ui)

#### FlashcardDetail.tsx
**Przeznaczenie**: View/edit single flashcard  
**Props**: `flashcard: Flashcard`, `availableTags: Tag[]`, `userDecks: Deck[]`  
**State**: `isEditing`, `editedContent`, `isDirty`  
**Key Features**:
- MarkdownEditor (toggle edit/preview)
- Tag selector (Command)
- Deck assignment (multi-select checkboxes)
- Source section (collapsible)
- Rollback dialog (jeśli has_backup)

#### LearningSession.tsx
**Przeznaczenie**: FSRS review interface  
**Props**: `sessionId: string`  
**State**: `currentCard`, `showBack`, `progress`, React Query dla session data  
**Key Features**:
- Card display (front/back)
- "Show Answer" button
- Rating buttons (1-4, keyboard shortcuts)
- Progress bar
- Next card transition (smooth fade)
- Session summary (po complete)

#### MarkdownEditor.tsx
**Przeznaczenie**: Reusable Markdown editor  
**Props**: `value: string`, `onChange: (value: string) => void`, `placeholder?: string`  
**State**: `mode: 'edit' | 'preview'`  
**Key Features**:
- Toggle edit/preview
- Textarea dla edit (auto-resize)
- react-markdown dla preview
- Sanitization (no HTML)
- Syntax highlighting (opcjonalnie, code blocks)

#### LimitsWidget.tsx
**Przeznaczenie**: Real-time limits indicator  
**Props**: `userId: string`  
**State**: React Query z `refetchInterval: 60000` (1 min, configurable)  
**Key Features**:
- Two progress bars (tokens, generations)
- Countdown to reset
- Color coding (green/yellow/red)
- Visibility API: Pause refresh gdy tab inactive

#### DecksList.tsx
**Przeznaczenie**: Decks grid view  
**Props**: `initialDecks: Deck[]`  
**State**: React Query dla decks data  
**Key Features**:
- Card grid layout
- Create Deck dialog
- Type badge (Manual/Dynamic)
- Stats (card count, due count)
- "Start Learning" button (per deck)

#### DeckForm.tsx
**Przeznaczenie**: Create/Edit deck form  
**Props**: `deck?: Deck`, `onSave: (deck: DeckInput) => void`, `availableTags: Tag[]`  
**State**: `name`, `description`, `type`, `filters`, `cardCount` (dynamic)  
**Key Features**:
- Type selector (Radio: Manual/Dynamic)
- For Dynamic: Tag filters (Command multi-select) + live count
- Validation (React Hook Form + Zod)

#### UserProfile.tsx
**Przeznaczenie**: Profile + preferences  
**Props**: `user: Profile`, `limits: LimitsData`  
**State**: `preferences`  
**Key Features**:
- Auto-save preferences
- Usage limits (read-only)
- Dangerous zone: Delete Account button
- Delete confirmation dialog (AlertDialog z password input)

---

### 5.3 Shadcn/ui Components (Used)

**Lista wykorzystywanych komponentów**:

1. **Accordion**: Review Generated Cards (collapsed list)
2. **AlertDialog**: Delete confirmations, dangerous actions
3. **Button**: All buttons (primary, secondary, danger variants)
4. **Card**: Statistics cards, Decks grid
5. **Checkbox**: Multi-select (Library, Decks)
6. **Command**: Tag search-and-match, search palettes
7. **Dialog**: Modals (Create Deck, Edit Settings)
8. **Input**: Text inputs (search, forms)
9. **Label**: Form labels
10. **Pagination**: Library pagination
11. **Progress**: Progress bars (session, limits)
12. **Select**: Dropdowns (language, filters)
13. **Sheet**: Mobile navigation (hamburger menu)
14. **Slider**: Count selector (Generate form)
15. **Table**: Library table, Admin tables
16. **Textarea**: Long text inputs (front/back, input_text)
17. **Toast**: Notifications (success, error, info)
18. **Tooltip**: Contextual help (icons, disabled states)

**Installation** (Shadcn/ui CLI):
```bash
npx shadcn-ui@latest add accordion alert-dialog button card checkbox command dialog input label pagination progress select sheet slider table textarea toast tooltip
```

---

### 5.4 Utility Components & Hooks

#### Hooks

**useDebounce.ts**:
```typescript
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  
  return debouncedValue;
}
```

**useAuth.ts**:
```typescript
export function useAuth() {
  const { data: session, isLoading } = useQuery(['session'], fetchSession);
  
  return {
    user: session?.user,
    isAuthenticated: !!session?.user,
    isAdmin: session?.user?.role === 'admin',
    isLoading
  };
}
```

**useVisibility.ts**:
```typescript
export function useVisibility() {
  const [isVisible, setIsVisible] = useState(!document.hidden);
  
  useEffect(() => {
    const handler = () => setIsVisible(!document.hidden);
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, []);
  
  return isVisible;
}
```

#### Components

**ErrorBoundary.tsx**:
- Catch React errors
- Fallback UI z retry button
- Error logging (console.error)

**LoadingSkeleton.tsx**:
- Skeleton patterns dla list views
- Props: `count`, `variant` ('card' | 'table' | 'text')

**EmptyState.tsx**:
- Consistent empty states
- Props: `icon`, `title`, `description`, `action?` (CTA button)

**Breadcrumbs.tsx**:
- Navigational breadcrumbs
- Props: `items: { label: string, href?: string }[]`

**ConfirmDialog.tsx**:
- Reusable confirmation modal
- Props: `title`, `description`, `onConfirm`, `confirmLabel`, `variant` ('default' | 'danger')

---

### 5.5 API Client & Utils

**src/lib/api-client.ts**:
```typescript
// Typed API client functions
export const flashcardsApi = {
  list: (filters: FlashcardFilters) => 
    fetch('/api/flashcards?' + new URLSearchParams(filters)),
  
  get: (id: string) => 
    fetch(`/api/flashcards/${id}`),
  
  create: (data: CreateFlashcardInput) =>
    fetch('/api/flashcards', { method: 'POST', body: JSON.stringify(data) }),
  
  update: (id: string, data: UpdateFlashcardInput) =>
    fetch(`/api/flashcards/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  
  delete: (id: string) =>
    fetch(`/api/flashcards/${id}`, { method: 'DELETE' }),
  
  rollback: (id: string) =>
    fetch(`/api/flashcards/${id}/rollback`, { method: 'POST' }),
  
  generate: (data: GenerateFlashcardsRequest) =>
    fetch('/api/flashcards/generate', { method: 'POST', body: JSON.stringify(data) }),
  
  saveBatch: (data: SaveBatchRequest) =>
    fetch('/api/flashcards/batch', { method: 'POST', body: JSON.stringify(data) })
};

// Similar dla: tagsApi, decksApi, sessionsApi, usersApi, adminApi
```

**src/lib/validation.ts**:
```typescript
import { z } from 'zod';

// Zod schemas (shared z backend)
export const flashcardSchema = z.object({
  front: z.string().min(1).max(5000),
  back: z.string().min(1).max(5000),
  tag_ids: z.array(z.string().uuid()).optional(),
  deck_ids: z.array(z.string().uuid()).optional()
});

export const generateFlashcardsSchema = z.object({
  input_text: z.string().min(100).max(50000),
  language: z.enum(['en', 'pl', 'es', 'fr', 'de']),
  count: z.number().int().min(1).max(20),
  available_tag_ids: z.array(z.string().uuid())
});

// Export types
export type FlashcardInput = z.infer<typeof flashcardSchema>;
export type GenerateFlashcardsInput = z.infer<typeof generateFlashcardsSchema>;
```

**src/lib/markdown.ts**:
```typescript
import DOMPurify from 'isomorphic-dompurify';

export function sanitizeMarkdown(markdown: string): string {
  // Remove HTML tags, keep only Markdown
  const withoutHtml = DOMPurify.sanitize(markdown, { ALLOWED_TAGS: [] });
  return withoutHtml;
}

export function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars) + '...';
}
```

**src/lib/fsrs-display.ts**:
```typescript
export function formatDueDate(due: string | null): string {
  if (!due) return 'Not scheduled';
  const date = new Date(due);
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric', 
    year: 'numeric' 
  });
}

export function getStateColor(state: CardState): string {
  const colors = {
    new: 'blue',
    learning: 'yellow',
    review: 'green',
    relearning: 'orange'
  };
  return colors[state] || 'gray';
}
```

---

## 6. State Management Strategy

### 6.1 Server State (React Query)

**Configuration**:
```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 min default
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});
```

**Specific Queries**:
```typescript
// Limits (frequent refresh)
useQuery(['limits'], fetchLimits, {
  staleTime: 60000, // 1 min
  refetchInterval: 60000,
  enabled: isUserActive // Visibility API check
});

// Flashcards (with filters)
useQuery(['flashcards', filters], () => fetchFlashcards(filters), {
  keepPreviousData: true // for pagination
});

// Session (real-time during learning)
useQuery(['session', sessionId], () => fetchSession(sessionId), {
  staleTime: 0, // Always fresh
  refetchInterval: false // Manual refetch only
});
```

**Mutations with Optimistic Updates**:
```typescript
const acceptCardMutation = useMutation(
  (cardId: string) => acceptCard(cardId),
  {
    onMutate: async (cardId) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries(['generatedCards']);
      
      // Snapshot previous value
      const previous = queryClient.getQueryData(['generatedCards']);
      
      // Optimistically update
      queryClient.setQueryData(['generatedCards'], (old: any) => ({
        ...old,
        cards: old.cards.map((c: any) => 
          c.id === cardId ? { ...c, accepted: true } : c
        )
      }));
      
      return { previous };
    },
    onError: (err, cardId, context) => {
      // Rollback on error
      queryClient.setQueryData(['generatedCards'], context.previous);
      toast.error('Failed to accept card');
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['flashcards']);
      toast.success('Card accepted');
    }
  }
);
```

### 6.2 Client State (React Context)

**AuthContext.tsx**:
```typescript
interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  logout: () => Promise<void>;
}

export const AuthProvider: React.FC = ({ children }) => {
  const { data: session, isLoading } = useQuery(['session'], fetchSession);
  
  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    queryClient.clear();
    window.location.href = '/';
  };
  
  return (
    <AuthContext.Provider value={{ user: session?.user, isLoading, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
```

**UIContext.tsx** (dla global UI state):
```typescript
interface UIContextValue {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
}

export const UIProvider: React.FC = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  
  const toggleSidebar = () => setSidebarCollapsed(prev => !prev);
  
  return (
    <UIContext.Provider value={{ sidebarCollapsed, toggleSidebar }}>
      {children}
    </UIContext.Provider>
  );
};
```

### 6.3 URL State (Query Params)

**useSearchParams hook** (React Router v6 style):
```typescript
// Library filters sync z URL
const [searchParams, setSearchParams] = useSearchParams();

const filters = {
  q: searchParams.get('q') || '',
  tags: searchParams.get('tags')?.split(',') || [],
  page: parseInt(searchParams.get('page') || '1')
};

const updateFilters = (newFilters: Partial<typeof filters>) => {
  const params = new URLSearchParams();
  Object.entries({ ...filters, ...newFilters }).forEach(([key, value]) => {
    if (value) params.set(key, String(value));
  });
  setSearchParams(params);
};
```

**Benefits**:
- Bookmarkable URLs: `/app/library?q=polymorphism&tags=uuid1,uuid2&page=2`
- Browser back/forward support
- Shareable filtered views

---

## 7. Responsywność i dostępność

### 7.1 Breakpoints (Tailwind defaults)

```
sm:  640px  - Small tablets
md:  768px  - Tablets
lg:  1024px - Laptops (sidebar visible threshold)
xl:  1280px - Desktops
2xl: 1536px - Large screens
```

### 7.2 Layout Strategies

**Sidebar Navigation**:
- `lg:flex` (visible ≥1024px)
- `hidden lg:block` (hide on mobile)
- Mobile: Hamburger → Sheet (overlay)

**Flashcards Library**:
- Table (desktop): `hidden lg:table`
- Cards (mobile): `grid lg:hidden` (1 column)

**Forms**:
- Single column mobile: `grid-cols-1`
- Multi-column desktop: `lg:grid-cols-2`

### 7.3 Dostępność (A11y)

**WCAG 2.1 AA Compliance Checklist**:

✅ **Keyboard Navigation**:
- All interactive elements focusable (Tab)
- Skip links: "Skip to main content"
- Focus trapping w modals
- Escape closes dialogs

✅ **ARIA Labels**:
- Icon buttons: `aria-label="Generate flashcards"`
- Form inputs: `<label htmlFor="front">Front</label>`
- Live regions: `aria-live="polite"` (toast notifications)
- Alerts: `role="alert"` (error messages)

✅ **Screen Reader Support**:
- Semantic HTML: `<nav>`, `<main>`, `<article>`
- Headings hierarchy: h1 → h2 → h3
- Descriptive link text: "View flashcard details" (nie "Click here")
- Form labels explicitly associated

✅ **Color & Contrast**:
- Minimum 4.5:1 contrast (text/background)
- Error states: Icon + text (nie tylko color)
- Focus indicators: 2px ring (visible)

✅ **Testing**:
- Manual keyboard navigation
- Screen reader testing (VoiceOver/NVDA)
- Lighthouse accessibility audit (score ≥90)

### 7.4 Bezpieczeństwo

**Authentication**:
- OAuth Google via Supabase
- JWT tokens w httpOnly cookies
- Auto-refresh tokens (Supabase client)

**Authorization**:
- Middleware protection: `/app/*`, `/admin/*`
- RLS enforcement (automatic user_id filtering)
- Admin role check dla privileged routes

**Input Validation**:
- Client-side: Zod schemas (UX)
- Server-side: Zod schemas + sanitization (security)
- Markdown sanitization: Remove HTML tags
- XSS prevention: CSP headers, no dangerouslySetInnerHTML

**Security Headers** (Astro config):
```typescript
export default defineConfig({
  vite: {
    server: {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'X-XSS-Protection': '1; mode=block',
        'Strict-Transport-Security': 'max-age=31536000',
        'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';"
      }
    }
  }
});
```

**Rate Limiting**:
- API: 1000 req/min per user (middleware)
- AI generation: Daily token/generation limits (business logic)
- 429 responses z countdown timer

**Data Protection**:
- Soft deletes (is_archived flag)
- Hard delete only on account deletion (CASCADE)
- Rollback backups TTL 24h (automatic cleanup)
- Password confirm dla destructive actions

---

## 8. Podsumowanie i priorytety implementacyjne

### 8.1 Priority 1: Core MVP Flow (P0)

**Must-have dla MVP**:
1. ✅ Landing + Login (OAuth Google)
2. ✅ Dashboard (empty state + quick actions)
3. ✅ Generate Flashcards (AI flow + review)
4. ✅ Flashcards Library (list + search + detail)
5. ✅ Learning Session (FSRS)
6. ✅ Limits Widget (real-time tracking)

### 8.2 Priority 2: Management Features (P1)

**Important, nie blocker**:
1. ✅ Decks (manual + dynamic)
2. ✅ User Profile (preferences + delete account)
3. ✅ Usage Statistics (detailed history)
4. ✅ Rollback (1-level, 24h TTL)


### 8.3 Priority 3: Admin Panel (P1)

**Admin-only**:
1. ✅ System Settings (CRUD)
2. ✅ Tags Management (CRUD)
3. ✅ System Statistics (acceptance rate)


### 8.4 Kolejność implementacji (Recommended)

**Phase 1: Foundation** 
- Layouts (Public, App, Admin)
- Auth flow (OAuth + middleware)
- API client setup (fetch wrappers)
- Shadcn/ui components installation

**Phase 2: Core Flow** 
- Dashboard (empty state)
- Generate Flashcards form + API integration
- Review Generated Cards (accordion + inline edit)
- Batch save + success flow

**Phase 3: Library** 
- Library list (search + filters + pagination)
- Flashcard Detail (view + edit + rollback)
- Batch operations (bulk delete, add to deck)

**Phase 4: Learning**
- Learning Session (FSRS flow)
- Rating buttons + keyboard shortcuts
- Progress tracking
- Session summary

**Phase 5: Organization**
- Decks list + create
- Deck detail (manual + dynamic)
- Add/remove cards

**Phase 6: Polish**
- User Profile + settings
- Usage statistics
- Admin panel (settings, tags, stats)
- Error states + empty states
- A11y audit + fixes

---

**Dokument zakończony.**

**Wersja**: 1.0  
**Data**: 2026-01-29  
**Status**: Ready for implementation

