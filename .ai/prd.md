# PRD — 10xCards

## 1) Podsumowanie

**10xCards** to webowa aplikacja do tworzenia i nauki fiszek (front/back) z wykorzystaniem AI oraz algorytmu powtórek **FSRS**.
MVP skupia się wyłącznie na:

* szybkim generowaniu fiszek z wklejanego tekstu,
* selekcji/edycji wygenerowanych kart,
* codziennej nauce (FSRS),
* kontroli kosztów AI.

Backend działa w chmurze (**DigitalOcean**) i przechowuje dane w bazie.

---

## 2) Product Hypothesis (KLUCZOWE)

> **Użytkownicy są w stanie wygenerować zestaw fiszek wystarczający do nauki bez ręcznego pisania większości kart, co mierzymy poprzez ≥75% acceptance rate fiszek wygenerowanych przez AI.**

### Kryterium sukcesu MVP

* Acceptance rate (AI → zapisane, także po edycji) **≥ 75%**

### Kryterium porażki

* Acceptance rate < 75% mimo iteracji promptów i limitów

---

## 3) Problem

Manualne tworzenie wysokiej jakości fiszek jest czasochłonne, co obniża chęć korzystania ze spaced repetition.

---

## 4) MVP Priorities (JEDYNE P0)

**P0 (MVP musi to mieć):**

* Generowanie fiszek AI + akceptacja/edycja
* Anti-hallucination (źródła z inputText)
* Dzienna sesja FSRS
* Kontrola kosztów AI (limity tokenów)

**P1:**

* Talie (manual + dynamiczne)
* Wyszukiwanie

**P2 (out-of-scope MVP):**

* Offline
* Monitoring
* Wersjonowanie historii
* Mermaid / diagramy

---

## 5) Zakres MVP

### In-scope

* OAuth Google
* CRUD fiszek
* Rollback 1 poziomu (TTL)
* Generowanie AI z wklejanego tekstu
* Markdown (bez HTML, bez Mermaid)
* Tagi (predefiniowane)
* Talie (manual + dynamiczne)
* Wyszukiwanie
* FSRS
* Admin panel
* Delete account + data

### Out-of-scope

* Offline (IndexedDB)
* Monitoring (Prometheus/Grafana)
* Pełne wersjonowanie
* Import PDF/DOCX
* Share / social
* Obrazy

---

## 6) User stories

### Ogólne historyjki
* Jako użytkownik wklejam tekst i dostaję paczkę fiszek AI.
* Jako użytkownik akceptuję/odrzucam fiszki i edytuję wybrane.
* Jako użytkownik uczę się codziennie w krótkiej sesji.
* Jako użytkownik wyszukuję fiszki po pytaniu i tagach.

### Bezpieczny dostęp i uwierzytelnianie:
  * Tytuł: Bezpieczne logowanie użuytkownika
  * Opis: Jako użytkownik chce mieć możliwość bezpiczenego logowania się do aplikacji, aby nikt nie był w stanie korzystać z moich fishek i generowac ich treści w oparciu o moje tokeny
  * Kryteria akceptacji:
    - Użytkownik MOŻE poruszać sie po aplikacji w trybie przeglądu
    - Użytkownik NIE MOŻE generować fishek bez zalogowania
    - Użytkownik NIE MOŻE tworzyć talii fishek bez zalogowania
    - Użytkownik NIE MOŻE modyfikować fishek bez zalogowania
    - Użytkownik NIE MOŻE tworzyć tagów bez zalogowania
    - Użytkownik NIE MOŻE uruchamiać sesji uczyeńia bez zalogowania
    - Logowanie i rejestracja odbywają się na dedytkowanych stronach.
    - Odzyskiwania hasła powinno być możliwe
    - Usuwanie użytkownika powinno być możliwe.

---

## 7) Flows

### 7.1 Generowanie AI

1. Wklejenie tekstu
2. Wybór języka generatora
3. Liczba fiszek (do limitu)
4. Generacja (front/back + tagi + trudność + źródła)
5. Multi-select accept/reject + edycja
6. Zapis zaakceptowanych fiszek

### 7.2 Sesja FSRS

* Start sesji dziennej
* Snapshot talii (dla dynamicznych)
* Oceny: Again / Hard / Good / Easy
* Aktualizacja harmonogramu

---

## 8) Wymagania funkcjonalne (FR)

### FR-1 Auth

* Supabase Auth

---

### FR-2 Fiszki

* Typ: front/back
* Markdown (bez HTML)
* Pola: front, back, tagi, trudność, źródła, pochodzenie, timestamps, deletedAt

#### FR-2.1 Rollback (MVP)

* Przechowywana dokładnie **jedna poprzednia wersja fiszki**
* Rollback trzymany w **bazie danych**
* **TTL = 24h**, liczony od ostatniej edycji
* Każda nowa edycja:

  * nadpisuje previous version
  * resetuje TTL

---

### FR-3 Tagi

* Lista tagów zarządzana przez admina
* AI używa wyłącznie tagów z listy
* UI dodawania taga:

  * search-and-match
  * brak możliwości tworzenia nowego taga przez usera

---

### FR-4 Talie

* Manualne (many-to-many)
* Dynamiczne (filtry po tagach)

**Doprecyzowanie:**

* Dynamiczne talie są **materializowane na starcie dziennej sesji FSRS**
* Snapshot obowiązuje przez całą sesję

---

### FR-5 AI Generation

* Limity:

  * inputText
  * max fiszek/batch
  * długość front/back

#### FR-5.1 Limity tokenów

* Licznik tokenów per user/day
* **Fixed daily window**
* Reset **o 00:00 UTC**
* Przed wywołaniem AI:

  * estymacja tokenów
  * blokada requestu przy przekroczeniu limitu
* UI komunikat:

  > „Limit generowania AI na dziś został wykorzystany. Następny reset: 00:00 UTC.”

---

### FR-6 Źródła (anti-hallucination)

* Źródło = fragment inputText
* Pola:

  * excerpt
  * startOffset
  * endOffset
* Walidacja: excerpt musi występować w tekście

---

### FR-7 Search

* Wyszukiwanie po front + tagach

---

### FR-8 FSRS

* Algorytm: FSRS
* Oceny: Again / Hard / Good / Easy
* Limit kart/dzień (admin)

#### FR-8.1 FSRS correctness (MVP remediation)

* Deterministyczne testy jednostkowe aktualizacji harmonogramu
* Snapshot stanu karty przed i po sesji
* Admin-only reset harmonogramu karty (debug)

---

### FR-9 Admin panel

* Języki UI
* Języki generatora
* Limity znaków
* Limity tokenów/dzień
* Max fiszek/batch
* Lista tagów
* Limit kart w sesji dziennej

---

### FR-10 Delete

* Soft delete fiszki
* Hard delete konta + wszystkich danych usera

---

## 9) NFR

* Sanitizacja Markdown
* Rate limiting generacji
* OAuth only
* Obsługa 1000+ fiszek / user

---

## 10) Metryki (MVP)

### Produkt

* Acceptance rate (AI → saved)
* AI share
* Modified ratio (Levenshtein)

### Operacyjne

* Token usage / user / day
* Liczba generacji / day
