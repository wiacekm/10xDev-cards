Frontend - Astro z React dla komponentów interaktywnych:
- Astro 5 pozwala na tworzenie szybkich, wydajnych stron i aplikacji z minimalną ilością JavaScript
- React 19 zapewni interaktywność tam, gdzie jest potrzebna
- TypeScript 5 dla statycznego typowania kodu i lepszego wsparcia IDE
- Tailwind 4 pozwala na wygodne stylowanie aplikacji
- Shadcn/ui zapewnia bibliotekę dostępnych komponentów React, na których oprzemy UI

Backend - Supabase jako kompleksowe rozwiązanie backendowe:
- Zapewnia bazę danych PostgreSQL
- Zapewnia SDK w wielu językach, które posłużą jako Backend-as-a-Service
- Jest rozwiązaniem open source, które można hostować lokalnie lub na własnym serwerze
- Posiada wbudowaną autentykację użytkowników

AI - Komunikacja z modelami przez usługę Openrouter.ai:
- Dostęp do szerokiej gamy modeli (OpenAI, Anthropic, Google i wiele innych), które pozwolą nam znaleźć rozwiązanie zapewniające wysoką efektywność i niskie koszta
- Pozwala na ustawianie limitów finansowych na klucze API

CI/CD i Hosting:
- Github Actions do tworzenia pipeline’ów CI/CD
- DigitalOcean do hostowania aplikacji za pośrednictwem obrazu docker

Testowanie (szczegóły: `.ai/test-plan.md`):

Testy jednostkowe i integracyjne:
- Vitest – runner testów (kompatybilny z Astro/Vite, ESM, TypeScript); szybkie wykonanie, watch mode, coverage (v8/istanbul)
- Mockowanie: Vitest `vi.fn()` / `vi.mock()`; MSW (Mock Service Worker) do mockowania Supabase client, OpenRouter API i innych wywołań HTTP
- Obiekty: walidacja Zod (`src/lib/validation/`), serwisy (openrouter, batch-flashcard, flashcard, deck, tags), utility i klasy błędów; testy integracyjne endpointów API (Vitest + fetch / astro load lub handlery z mockiem `locals`)

Testy E2E (End-to-End):
- Playwright – testy w przeglądarce (Chromium, Firefox, WebKit); stabilne selektory, API do auth (storage state), równoległe projekty
- Uruchomienie przeciwko `astro dev` lub `astro preview`
- Scenariusze: cold start (Landing → Login → Dashboard → Generate → Library), biblioteka (wyszukiwanie, filtry, szczegóły), talie, limity, profil; szczegółowe scenariusze w `.ai/test-plan.md`