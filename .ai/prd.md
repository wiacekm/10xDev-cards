### PRD — 10xCards (MVP)

### 1) Podsumowanie
**10xCards** to webowa aplikacja do tworzenia i nauki fiszek (front/back) z wykorzystaniem AI oraz algorytmu powtórek **FSRS**. MVP koncentruje się na: CRUD fiszek, kontach OAuth (Google), generowaniu fiszek z wklejanego tekstu, tagach + trudności, wyszukiwaniu, sesjach dziennych FSRS oraz trybie offline (IndexedDB) dla nauki i ręcznej edycji. Backend działa w chmurze (**DigitalOcean**) i przechowuje dane w bazie.

### 2) Cele produktu
- **Skrócić czas tworzenia fiszek** dzięki AI, przy zachowaniu wysokiej zgodności z tekstem źródłowym.
- Zapewnić **skuteczne utrwalanie** przez powtórki (FSRS) w dziennej sesji.
- Dostarczyć MVP nadające się do realnego użytku (Ty + znajomi), z kontrolą kosztów AI i monitoringiem.

### 3) Problem
Manualne tworzenie wysokiej jakości fiszek jest czasochłonne, co obniża chęć korzystania ze spaced repetition.

### 4) Zakres MVP

#### In-scope
- **Konta użytkowników**: OAuth **Google**.
- **CRUD fiszek**: tworzenie, podgląd, edycja, soft delete.
- **Wersjonowanie**: każda zmiana tworzy wersję (w tym regenerate z AI).
- **Generowanie AI**: z tekstu kopiuj-wklej (limit znaków), batch output, multi-select akceptacja/odrzucenie, edycja przed zapisem, regenerate per karta i batch.
- **Format fiszek**: tylko **front/back**; treść w **Markdown** + możliwość diagramów **Mermaid**.
- **Metadane**: tagi + trudność (proponowane przez AI, edytowalne przez usera).
- **Tag governance**: AI wybiera wyłącznie z predefiniowanej listy; user może dodać nowe tagi ręcznie.
- **Talie**: ręczne (many-to-many) + dynamiczne (np. po tagach).
- **Wyszukiwanie**: po front + po tagach (back opcjonalnie później).
- **Powtórki**: dzienna sesja **FSRS** z ocenami: Again / Hard / Good / Easy.
- **Offline**: IndexedDB do przeglądania/nauki i ręcznego tworzenia/edycji; sync do backendu po powrocie online.
- **Admin panel**: konfiguracje języków generatora, limity znaków, limity tokenów/dzień, max fiszek/batch, lista tagów, limity sesji.
- **Monitoring**: Prometheus + Grafana (koszty, tokeny, błędy, metryki produktu).

#### Out-of-scope
- Import PDF/DOCX.
- Współdzielenie talii i funkcje społecznościowe.
- Zaawansowane wykrywanie duplikatów (future improvement).
- Upload obrazków / wklejane URL-e do obrazków (nice-to-have po MVP).
- Zaawansowany onboarding (na koniec MVP lub później).

### 5) Użytkownicy (personas)
- Uczniowie, studenci, inżynierowie — różne cele nauki, wspólny problem: czas tworzenia fiszek i potrzeba regularnych powtórek.

### 6) Kluczowe user stories
- Jako użytkownik chcę **wkleić tekst** i dostać paczkę fiszek AI, żeby szybko rozpocząć naukę.
- Jako użytkownik chcę **zaakceptować/odrzucić** fiszki batchowo i poprawić wybrane, żeby zachować jakość.
- Jako użytkownik chcę **uczyć się codziennie** w krótkiej sesji FSRS, żeby utrwalać materiał.
- Jako użytkownik chcę **szukać fiszek** po pytaniu i tagach, żeby szybko znaleźć potrzebne karty.
- Jako użytkownik chcę działać **offline** (nauka + ręczne edycje), żeby aplikacja była użyteczna bez sieci.
- Jako admin chcę ustawiać **limity znaków i tokenów**, żeby kontrolować koszty AI.

### 7) Przepływy (flows)

#### 7.1 Generowanie AI
1. Użytkownik wkleja tekst (1–2 akapity).
2. Wybiera język generatora (dropdown; domyślnie PL/EN, konfigurowalne w admin).
3. Ustawia liczbę fiszek (do limitu admin).
4. System generuje fiszki (front/back + tagi + trudność + źródła).
5. Użytkownik:
   - multi-select akceptuje/odrzuca,
   - edytuje wybrane,
   - opcjonalnie regenerate dla karty lub batcha,
   - zapisuje zaakceptowane.
6. Zapis tworzy rekordy fiszek + wersje + metryki edycji.

#### 7.2 Manualne tworzenie
- Użytkownik tworzy fiszkę w Markdown, wybiera tagi i trudność, zapisuje.

#### 7.3 Sesja dzienna FSRS
- Użytkownik rozpoczyna sesję, ocenia każdą kartę: Again/Hard/Good/Easy, harmonogram się aktualizuje.

#### 7.4 Offline
- Użytkownik przegląda/uczy się i tworzy/edytuje fiszki offline (IndexedDB).
- Po odzyskaniu sieci operacje są synchronizowane do backendu.

### 8) Wymagania funkcjonalne (FR)

#### FR-1 Auth
- OAuth Google.
- Sesja z TTL (konfigurowalne).
- Brak funkcji “wyloguj wszędzie” (na MVP).

#### FR-2 Fiszki
- Typ: front/back.
- Treść: Markdown + Mermaid (render client-side).
- Pola: front, back, tagi, trudność, źródła, pochodzenie (AI/manual), timestamps, deletedAt (soft delete).
- Wersjonowanie: każda zmiana → nowa wersja.

#### FR-3 Tagi
- Lista tagów predefiniowana (admin).
- AI wybiera wyłącznie z listy.
- User może dodać nowy tag ręcznie (powinien trafić do globalnej listy tagów).

#### FR-4 Talie
- Many-to-many: fiszka może być w wielu taliach.
- Talie ręczne + dynamiczne (np. filtr po tagach).

#### FR-5 AI generation
- Limity:
  - inputText: 500–1000 znaków (konfigurowalne w admin).
  - max fiszek/batch (konfigurowalne w admin).
  - limity długości front/back (konfigurowalne w admin).
- Akceptacja:
  - batch multi-select (checkboxy).
  - możliwość edycji przed zapisem.
  - regenerate per karta i batch.

#### FR-6 Źródła bez halucynacji
- “Źródło” odnosi się do **wklejonego tekstu** (brak przeglądania internetu).
- Format źródła per fiszka:
  - `excerpt` (fragment),
  - `startOffset`, `endOffset` (pozycje w tekście).
- Walidacja: excerpt musi istnieć w inputText.

#### FR-7 Search
- Wyszukiwanie po front + tagach.

#### FR-8 FSRS
- Algorytm: FSRS.
- UI oceny: Again/Hard/Good/Easy.
- Sesja dzienna; limit kart/dzień konfigurowalny (admin).

#### FR-9 Offline
- IndexedDB do nauki i manualnego CRUD.
- Kolejka synchronizacji po online.

#### FR-10 Admin panel
- Języki UI: PL/EN.
- Języki generatora: lista (domyślnie PL/EN).
- Limity znaków (input/front/back).
- Limity tokenów/dzień per user.
- Max fiszek/batch.
- Lista tagów.
- Limit sesji dziennej (karty/dzień).

### 9) Wymagania niefunkcjonalne (NFR)
- Bezpieczeństwo:
  - sanitizacja Markdown (bez HTML),
  - ochrona Mermaid (whitelist bloków),
  - rate limiting endpointów generowania,
  - brak haseł (OAuth).
- Wydajność:
  - obsługa bibliotek **1000+** fiszek na usera.
- Obserwowalność:
  - Prometheus + Grafana od startu.

### 10) Metryki i analityka

#### KPI (produkt)
- **Acceptance rate**: % wygenerowanych fiszek, które użytkownik zapisze (również po edycji). Cel: **>= 75%**.
- **AI share**: udział zaakceptowanych fiszek AI w nowych fiszkach. Cel: **>= 75%**.
- **Modified ratio**: Levenshtein ratio (front+back) względem wersji AI.
  - “AI accepted (<=50% zmian)” = modifiedRatio <= 0.5 (metryka jakości/zgodności).

#### KPI (operacyjne)
- input/output tokens (per user/day)
- liczba generacji/dzień
- błędy generowania
- koszty (estymacja) / dzień

#### KPI (nauka)
- błędy w powtórkach (np. częstość “Again”)
- rozkład trudności i ocen

### 11) Monitoring (Prometheus + Grafana)
- Metryki:
  - request count/latency/error rate,
  - token usage (in/out) + koszt estymowany,
  - acceptance rate, avg modifiedRatio,
  - liczba fiszek AI/manual/modified,
  - tag count,
  - FSRS ratings distribution.
- Alerty (MVP):
  - koszt/tokens per day przekroczony,
 