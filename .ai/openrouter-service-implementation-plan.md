# Plan Implementacji Usługi OpenRouter

## 1. Opis Usługi

`OpenRouterService` to usługa odpowiedzialna za komunikację z API OpenRouter.ai w celu generowania fiszek za pomocą modeli językowych (LLM). Usługa ta stanowi warstwę abstrakcji między aplikacją 10xCards a zewnętrznym API, zapewniając:

- **Strukturalną komunikację z API** - budowanie poprawnych requestów zgodnych ze specyfikacją OpenRouter
- **Obsługę Structured Outputs** - wymuszanie zwracania odpowiedzi w określonym schemacie JSON
- **Konfigurowalność parametrów modelu** - kontrola nad temperature, top_p, frequency_penalty, presence_penalty
- **Zarządzanie timeoutami** - ochrona przed długo trwającymi requestami
- **Obsługę błędów** - szczegółowe logowanie i przekształcanie błędów API na błędy domenowe
- **Bezpieczeństwo** - walidacja danych wejściowych i wyjściowych, bezpieczne przechowywanie kluczy API

### Kontekst Biznesowy

Usługa wspiera kluczową funkcjonalność MVP - generowanie fiszek AI z acceptance rate ≥75%. Musi być:
- **Niezawodna** - obsługiwać błędy sieciowe i API
- **Wydajna** - minimalizować koszty tokenów poprzez optymalne prompty
- **Kontrolowana** - umożliwiać śledzenie użycia tokenów dla limitów użytkownika

## 2. Opis Konstruktora

### Sygnatura

```typescript
constructor(config: OpenRouterServiceConfig)
```

### Parametry Konfiguracyjne

```typescript
interface OpenRouterServiceConfig {
  /**
   * Klucz API OpenRouter (wymagany)
   * Powinien być pobierany z zmiennych środowiskowych
   */
  apiKey: string;

  /**
   * Identyfikator modelu do użycia (opcjonalny)
   * Domyślnie: "openai/gpt-4o-mini"
   * Przykłady: "anthropic/claude-3.5-sonnet", "google/gemini-pro"
   */
  model?: string;

  /**
   * Timeout dla requestów w milisekundach (opcjonalny)
   * Domyślnie: 45000 (45 sekund)
   */
  timeoutMs?: number;

  /**
   * URL bazowy API OpenRouter (opcjonalny)
   * Domyślnie: "https://openrouter.ai/api/v1"
   * Umożliwia testowanie z mock API
   */
  baseUrl?: string;

  /**
   * Parametry modelu (opcjonalne)
   * Kontrolują zachowanie generowania
   */
  modelParams?: ModelParameters;
}

interface ModelParameters {
  /**
   * Temperature (0.0 - 2.0)
   * Kontroluje losowość odpowiedzi
   * Niższa = bardziej deterministyczne, wyższa = bardziej kreatywne
   * Domyślnie: 0.7
   */
  temperature?: number;

  /**
   * Top P (0.0 - 1.0)
   * Nucleus sampling - rozważa tylko top P% prawdopodobieństwa
   * Domyślnie: 1.0
   */
  top_p?: number;

  /**
   * Frequency Penalty (-2.0 - 2.0)
   * Zmniejsza prawdopodobieństwo powtarzania tych samych fraz
   * Domyślnie: 0.0
   */
  frequency_penalty?: number;

  /**
   * Presence Penalty (-2.0 - 2.0)
   * Zwiększa prawdopodobieństwo wprowadzania nowych tematów
   * Domyślnie: 0.0
   */
  presence_penalty?: number;

  /**
   * Max Tokens (opcjonalny)
   * Maksymalna liczba tokenów w odpowiedzi
   * Domyślnie: 4096
   */
  max_tokens?: number;
}
```

### Walidacja w Konstruktorze

Konstruktor powinien:
1. Sprawdzić czy `apiKey` jest niepusty
2. Zwalidować `timeoutMs` (jeśli podany) - musi być > 0
3. Zwalidować `modelParams` - sprawdzić zakresy wartości
4. Ustawić wartości domyślne dla opcjonalnych parametrów
5. Rzucić `Error` z jasnym komunikatem jeśli walidacja się nie powiedzie

### Przykład Użycia

```typescript
const service = new OpenRouterService({
  apiKey: import.meta.env.OPENROUTER_API_KEY,
  model: "openai/gpt-4o-mini",
  timeoutMs: 45000,
  modelParams: {
    temperature: 0.7,
    top_p: 1.0,
    frequency_penalty: 0.0,
    presence_penalty: 0.0,
    max_tokens: 4096
  }
});
```

## 3. Publiczne Metody i Pola

### 3.1 Metoda: `generateCompletion`

Główna metoda do generowania odpowiedzi z modelu LLM.

```typescript
async generateCompletion(request: CompletionRequest): Promise<CompletionResponse>
```

#### Parametry Wejściowe

```typescript
interface CompletionRequest {
  /**
   * Komunikat systemowy
   * Definiuje rolę i kontekst dla modelu
   */
  systemMessage: string;

  /**
   * Komunikat użytkownika
   * Zawiera faktyczne zapytanie/zadanie
   */
  userMessage: string;

  /**
   * Schemat JSON dla structured outputs (opcjonalny)
   * Jeśli podany, wymusza odpowiedź w określonym formacie
   */
  responseSchema?: JSONSchema;

  /**
   * Nadpisanie parametrów modelu dla tego konkretnego requesta (opcjonalne)
   */
  modelParams?: Partial<ModelParameters>;
}

interface JSONSchema {
  /**
   * Nazwa schematu (wymagana dla OpenRouter)
   */
  name: string;

  /**
   * Czy schemat jest strict (wymagane dla structured outputs)
   * Zawsze powinno być true
   */
  strict: boolean;

  /**
   * Definicja schematu JSON Schema (draft-07)
   */
  schema: {
    type: "object";
    properties: Record<string, any>;
    required?: string[];
    additionalProperties?: boolean;
  };
}
```

#### Zwracana Wartość

```typescript
interface CompletionResponse {
  /**
   * Wygenerowana treść odpowiedzi
   * Jeśli użyto responseSchema, będzie to string JSON
   */
  content: string;

  /**
   * Informacje o użyciu tokenów
   */
  usage: TokenUsage;

  /**
   * Identyfikator modelu użytego do generowania
   */
  model: string;

  /**
   * Przyczyna zakończenia generowania
   * "stop" - normalne zakończenie
   * "length" - osiągnięto max_tokens
   * "content_filter" - zablokowane przez filtr treści
   */
  finishReason: "stop" | "length" | "content_filter" | "error";
}

interface TokenUsage {
  /**
   * Liczba tokenów w promptach (system + user)
   */
  promptTokens: number;

  /**
   * Liczba tokenów w odpowiedzi
   */
  completionTokens: number;

  /**
   * Całkowita liczba tokenów
   */
  totalTokens: number;
}
```

#### Przykład Użycia

```typescript
const response = await service.generateCompletion({
  systemMessage: "You are an expert educator creating flashcards.",
  userMessage: "Create 5 flashcards about TypeScript basics.",
  responseSchema: {
    name: "flashcard_generation",
    strict: true,
    schema: {
      type: "object",
      properties: {
        cards: {
          type: "array",
          items: {
            type: "object",
            properties: {
              front: { type: "string" },
              back: { type: "string" }
            },
            required: ["front", "back"]
          }
        }
      },
      required: ["cards"],
      additionalProperties: false
    }
  }
});

console.log(`Generated content: ${response.content}`);
console.log(`Tokens used: ${response.usage.totalTokens}`);
```

### 3.2 Metoda: `estimateTokens`

Szacuje liczbę tokenów dla danego tekstu (pomocne dla pre-flight checks przed generowaniem).

```typescript
estimateTokens(text: string): number
```

#### Implementacja

Prosta heurystyka: `Math.ceil(text.length / 4)` (średnio 1 token = 4 znaki dla języków łacińskich).

Dla dokładniejszego szacowania można użyć biblioteki `tiktoken` lub podobnej, ale dla MVP wystarczy heurystyka.

#### Przykład Użycia

```typescript
const inputText = "Long text to generate flashcards from...";
const estimatedTokens = service.estimateTokens(inputText);

if (estimatedTokens > userRemainingTokens) {
  throw new RateLimitExceededError(...);
}
```

### 3.3 Pole: `model` (readonly)

```typescript
readonly model: string
```

Zwraca aktualnie skonfigurowany model. Przydatne do logowania i debugowania.

### 3.4 Pole: `isConfigured` (readonly)

```typescript
readonly isConfigured: boolean
```

Zwraca `true` jeśli usługa jest poprawnie skonfigurowana (ma apiKey). Przydatne do health checks.

## 4. Prywatne Metody i Pola

### 4.1 Pole: `apiKey` (private)

```typescript
private readonly apiKey: string
```

Klucz API OpenRouter. Nigdy nie powinien być eksponowany publicznie.

### 4.2 Pole: `baseUrl` (private)

```typescript
private readonly baseUrl: string
```

URL bazowy API. Domyślnie: `"https://openrouter.ai/api/v1"`.

### 4.3 Pole: `timeoutMs` (private)

```typescript
private readonly timeoutMs: number
```

Timeout dla requestów w milisekundach.

### 4.4 Pole: `defaultModelParams` (private)

```typescript
private readonly defaultModelParams: Required<ModelParameters>
```

Domyślne parametry modelu (z wartościami domyślnymi dla wszystkich pól).

### 4.5 Metoda: `buildRequestBody` (private)

```typescript
private buildRequestBody(request: CompletionRequest): OpenRouterRequestBody
```

Buduje ciało requesta zgodne ze specyfikacją OpenRouter API.

#### Struktura Request Body

```typescript
interface OpenRouterRequestBody {
  /**
   * Identyfikator modelu
   */
  model: string;

  /**
   * Tablica wiadomości
   */
  messages: Array<{
    role: "system" | "user" | "assistant";
    content: string;
  }>;

  /**
   * Format odpowiedzi (opcjonalny)
   */
  response_format?: {
    type: "json_schema";
    json_schema: {
      name: string;
      strict: boolean;
      schema: any;
    };
  } | {
    type: "json_object";
  };

  /**
   * Parametry modelu
   */
  temperature?: number;
  top_p?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
  max_tokens?: number;
}
```

#### Logika

1. Rozpocznij od `model` z konfiguracji
2. Zbuduj tablicę `messages`:
   - Dodaj komunikat systemowy: `{ role: "system", content: request.systemMessage }`
   - Dodaj komunikat użytkownika: `{ role: "user", content: request.userMessage }`
3. Jeśli `request.responseSchema` jest podany:
   - Ustaw `response_format` na typ `json_schema` z pełną definicją schematu
4. Jeśli `request.responseSchema` nie jest podany, ale chcemy JSON:
   - Ustaw `response_format` na typ `json_object` (luźniejsza walidacja)
5. Połącz `defaultModelParams` z `request.modelParams` (request nadpisuje domyślne)
6. Zwróć kompletne ciało requesta

### 4.6 Metoda: `executeRequest` (private)

```typescript
private async executeRequest(body: OpenRouterRequestBody): Promise<OpenRouterAPIResponse>
```

Wykonuje HTTP POST do OpenRouter API z obsługą timeoutu.

#### Implementacja

```typescript
private async executeRequest(body: OpenRouterRequestBody): Promise<OpenRouterAPIResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

  try {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${this.apiKey}`,
        "HTTP-Referer": "https://10xcards.app",
        "X-Title": "10xCards Flashcard Generator"
      },
      body: JSON.stringify(body),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      await this.handleAPIError(response);
    }

    return await response.json() as OpenRouterAPIResponse;
  } catch (error) {
    clearTimeout(timeoutId);
    
    if (error instanceof Error && error.name === "AbortError") {
      throw new OpenRouterTimeoutError(this.timeoutMs);
    }
    
    throw error;
  }
}
```

### 4.7 Metoda: `handleAPIError` (private)

```typescript
private async handleAPIError(response: Response): Promise<never>
```

Przetwarza błędy HTTP z API i rzuca odpowiednie błędy domenowe.

#### Logika

```typescript
private async handleAPIError(response: Response): Promise<never> {
  const errorText = await response.text().catch(() => "Unknown error");
  
  // Loguj błąd z pełnymi szczegółami
  console.error("[OpenRouterService] API error:", {
    status: response.status,
    statusText: response.statusText,
    error: errorText,
    timestamp: new Date().toISOString()
  });

  // Mapuj kody HTTP na błędy domenowe
  switch (response.status) {
    case 401:
      throw new OpenRouterAuthError("Invalid API key");
    case 402:
      throw new OpenRouterPaymentError("Insufficient credits");
    case 429:
      throw new OpenRouterRateLimitError("Rate limit exceeded");
    case 503:
      throw new OpenRouterServiceError("Service temporarily unavailable");
    default:
      throw new OpenRouterAPIError(
        `API error: ${response.status} ${response.statusText}`,
        response.status,
        errorText
      );
  }
}
```

### 4.8 Metoda: `parseResponse` (private)

```typescript
private parseResponse(apiResponse: OpenRouterAPIResponse): CompletionResponse
```

Parsuje odpowiedź z API do wewnętrznego formatu.

#### Struktura API Response

```typescript
interface OpenRouterAPIResponse {
  id: string;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: "assistant";
      content: string;
    };
    finish_reason: "stop" | "length" | "content_filter" | "error";
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}
```

#### Logika

1. Sprawdź czy `choices` istnieje i ma przynajmniej jeden element
2. Wyciągnij `content` z pierwszego choice
3. Sprawdź czy `content` nie jest pusty
4. Wyciągnij `usage` (jeśli brak, użyj wartości 0)
5. Zbuduj i zwróć `CompletionResponse`

### 4.9 Metoda: `validateConfig` (private)

```typescript
private validateConfig(config: OpenRouterServiceConfig): void
```

Waliduje konfigurację w konstruktorze.

#### Walidacje

1. `apiKey` nie może być pusty
2. `timeoutMs` (jeśli podany) musi być > 0
3. `modelParams.temperature` (jeśli podany) musi być w zakresie 0.0-2.0
4. `modelParams.top_p` (jeśli podany) musi być w zakresie 0.0-1.0
5. `modelParams.frequency_penalty` (jeśli podany) musi być w zakresie -2.0-2.0
6. `modelParams.presence_penalty` (jeśli podany) musi być w zakresie -2.0-2.0
7. `modelParams.max_tokens` (jeśli podany) musi być > 0

Rzuć `Error` z jasnym komunikatem jeśli którakolwiek walidacja się nie powiedzie.

### 4.10 Metoda: `validateResponseSchema` (private)

```typescript
private validateResponseSchema(schema: JSONSchema): void
```

Waliduje schemat JSON przed wysłaniem do API.

#### Walidacje

1. `name` nie może być pusty
2. `strict` musi być `true` (wymagane przez OpenRouter dla structured outputs)
3. `schema.type` musi być `"object"`
4. `schema.properties` musi istnieć i być obiektem
5. `schema.additionalProperties` powinno być `false` dla strict mode

## 5. Obsługa Błędów

### 5.1 Hierarchia Błędów

```typescript
/**
 * Bazowy błąd dla wszystkich błędów OpenRouter
 */
class OpenRouterError extends Error {
  constructor(message: string, public readonly originalError?: unknown) {
    super(message);
    this.name = "OpenRouterError";
  }
}

/**
 * Błąd timeoutu requesta
 */
class OpenRouterTimeoutError extends OpenRouterError {
  constructor(timeoutMs: number) {
    super(`Request timed out after ${timeoutMs}ms`);
    this.name = "OpenRouterTimeoutError";
  }
}

/**
 * Błąd autentykacji (401)
 */
class OpenRouterAuthError extends OpenRouterError {
  constructor(message: string) {
    super(message);
    this.name = "OpenRouterAuthError";
  }
}

/**
 * Błąd płatności (402)
 */
class OpenRouterPaymentError extends OpenRouterError {
  constructor(message: string) {
    super(message);
    this.name = "OpenRouterPaymentError";
  }
}

/**
 * Błąd rate limitu (429)
 */
class OpenRouterRateLimitError extends OpenRouterError {
  constructor(message: string) {
    super(message);
    this.name = "OpenRouterRateLimitError";
  }
}

/**
 * Błąd serwisu (503)
 */
class OpenRouterServiceError extends OpenRouterError {
  constructor(message: string) {
    super(message);
    this.name = "OpenRouterServiceError";
  }
}

/**
 * Ogólny błąd API
 */
class OpenRouterAPIError extends OpenRouterError {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly responseBody: string
  ) {
    super(message);
    this.name = "OpenRouterAPIError";
  }
}

/**
 * Błąd walidacji odpowiedzi
 */
class OpenRouterResponseError extends OpenRouterError {
  constructor(message: string) {
    super(message);
    this.name = "OpenRouterResponseError";
  }
}
```

### 5.2 Scenariusze Błędów

#### Scenariusz 1: Brak klucza API

**Kiedy:** Konstruktor wywołany bez `apiKey` lub z pustym `apiKey`

**Reakcja:** Rzuć `Error` z komunikatem: `"OpenRouter API key is required"`

**Logowanie:** Nie loguj (może zawierać wrażliwe dane)

#### Scenariusz 2: Nieprawidłowe parametry konfiguracji

**Kiedy:** Parametry modelu poza zakresem (np. `temperature: 3.0`)

**Reakcja:** Rzuć `Error` z komunikatem: `"Invalid temperature: must be between 0.0 and 2.0"`

**Logowanie:** Zaloguj ostrzeżenie z nieprawidłowymi wartościami

#### Scenariusz 3: Timeout requesta

**Kiedy:** Request do API przekracza `timeoutMs`

**Reakcja:** Rzuć `OpenRouterTimeoutError`

**Logowanie:** Zaloguj błąd z czasem trwania i parametrami requesta (bez wrażliwych danych)

```typescript
console.error("[OpenRouterService] Request timeout:", {
  timeoutMs: this.timeoutMs,
  model: this.model,
  timestamp: new Date().toISOString()
});
```

#### Scenariusz 4: Błąd autentykacji (401)

**Kiedy:** API zwraca 401 (nieprawidłowy klucz API)

**Reakcja:** Rzuć `OpenRouterAuthError`

**Logowanie:** Zaloguj błąd bez klucza API

```typescript
console.error("[OpenRouterService] Authentication failed:", {
  status: 401,
  timestamp: new Date().toISOString()
});
```

#### Scenariusz 5: Brak środków (402)

**Kiedy:** API zwraca 402 (brak kredytów na koncie OpenRouter)

**Reakcja:** Rzuć `OpenRouterPaymentError`

**Logowanie:** Zaloguj błąd z pełnymi szczegółami

```typescript
console.error("[OpenRouterService] Payment required:", {
  status: 402,
  timestamp: new Date().toISOString()
});
```

#### Scenariusz 6: Rate limit (429)

**Kiedy:** API zwraca 429 (przekroczono limity OpenRouter)

**Reakcja:** Rzuć `OpenRouterRateLimitError`

**Logowanie:** Zaloguj błąd z informacją o rate limicie

```typescript
console.error("[OpenRouterService] Rate limit exceeded:", {
  status: 429,
  timestamp: new Date().toISOString()
});
```

#### Scenariusz 7: Serwis niedostępny (503)

**Kiedy:** API zwraca 503 (OpenRouter tymczasowo niedostępny)

**Reakcja:** Rzuć `OpenRouterServiceError`

**Logowanie:** Zaloguj błąd z pełnymi szczegółami

```typescript
console.error("[OpenRouterService] Service unavailable:", {
  status: 503,
  timestamp: new Date().toISOString()
});
```

#### Scenariusz 8: Nieprawidłowa odpowiedź JSON

**Kiedy:** API zwraca nieprawidłowy JSON lub brakuje wymaganych pól

**Reakcja:** Rzuć `OpenRouterResponseError`

**Logowanie:** Zaloguj błąd z fragmentem odpowiedzi (max 500 znaków)

```typescript
console.error("[OpenRouterService] Invalid response:", {
  response: responseText.substring(0, 500),
  timestamp: new Date().toISOString()
});
```

#### Scenariusz 9: Pusta odpowiedź

**Kiedy:** API zwraca sukces, ale `content` jest pusty

**Reakcja:** Rzuć `OpenRouterResponseError` z komunikatem: `"Empty response from model"`

**Logowanie:** Zaloguj ostrzeżenie z pełną odpowiedzią API

#### Scenariusz 10: Błąd sieciowy

**Kiedy:** Błąd połączenia sieciowego (DNS, TCP, SSL)

**Reakcja:** Rzuć `OpenRouterError` z oryginalnym błędem

**Logowanie:** Zaloguj błąd z typem błędu sieciowego

```typescript
console.error("[OpenRouterService] Network error:", {
  error: error instanceof Error ? error.message : "Unknown error",
  timestamp: new Date().toISOString()
});
```

### 5.3 Mapowanie Błędów na Warstwie API

W endpointach API (`/api/flashcards/generate`), błędy OpenRouter powinny być mapowane na błędy domenowe:

```typescript
try {
  const response = await openRouterService.generateCompletion(...);
  // ...
} catch (error) {
  if (error instanceof OpenRouterTimeoutError) {
    throw new AIServiceTimeoutError();
  }
  if (error instanceof OpenRouterAuthError) {
    throw new AIServiceError("AI service not configured");
  }
  if (error instanceof OpenRouterPaymentError) {
    throw new AIServiceError("AI service temporarily unavailable");
  }
  if (error instanceof OpenRouterRateLimitError) {
    throw new AIServiceError("AI service rate limit exceeded");
  }
  if (error instanceof OpenRouterServiceError) {
    throw new AIServiceError("AI service temporarily unavailable");
  }
  if (error instanceof OpenRouterError) {
    throw new AIServiceError("Failed to communicate with AI service", error);
  }
  throw error;
}
```

## 6. Względy Bezpieczeństwa

### 6.1 Ochrona Klucza API

**Problem:** Klucz API OpenRouter jest wrażliwym sekretem, który nie może być eksponowany.

**Rozwiązania:**

1. **Przechowywanie:**
   - Klucz API MUSI być przechowywany w zmiennej środowiskowej (`OPENROUTER_API_KEY`)
   - NIE MOŻE być commitowany do repozytorium
   - Dodaj `OPENROUTER_API_KEY` do `.env.example` jako placeholder: `OPENROUTER_API_KEY=###`

2. **Dostęp:**
   - Klucz API jest dostępny TYLKO po stronie serwera (Astro API routes)
   - NIE MOŻE być wysyłany do przeglądarki
   - Usługa `OpenRouterService` jest używana TYLKO w API routes, nigdy w komponentach klienckich

3. **Logowanie:**
   - NIE loguj klucza API w żadnych logach
   - NIE zwracaj klucza API w odpowiedziach błędów
   - W logach używaj tylko informacji o statusie autentykacji (success/failure)

### 6.2 Walidacja Danych Wejściowych

**Problem:** Złośliwe dane wejściowe mogą prowadzić do prompt injection lub nadmiernego zużycia tokenów.

**Rozwiązania:**

1. **Długość tekstu:**
   - Waliduj długość `systemMessage` i `userMessage` przed wysłaniem
   - Maksymalna długość powinna być zdefiniowana w `system_settings` (np. 10000 znaków)
   - Rzuć błąd walidacji jeśli przekroczono limit

2. **Sanityzacja:**
   - Nie wykonuj sanityzacji HTML/Markdown w `OpenRouterService` (to zadanie warstwy wyższej)
   - Usługa przyjmuje czysty tekst i przekazuje go do API

3. **Prompt Injection:**
   - Dokumentuj w komentarzach, że walidacja prompt injection jest odpowiedzialnością wywołującego
   - Rozważ dodanie ostrzeżenia w logach jeśli wykryto podejrzane wzorce (np. "ignore previous instructions")

### 6.3 Kontrola Kosztów

**Problem:** Niekontrolowane użycie API może prowadzić do wysokich kosztów.

**Rozwiązania:**

1. **Limity tokenów:**
   - Zawsze ustawiaj `max_tokens` w parametrach modelu
   - Domyślna wartość: 4096 tokenów
   - Pozwól na nadpisanie w konfiguracji, ale z górnym limitem (np. 8192)

2. **Estymacja przed requestem:**
   - Metoda `estimateTokens()` pozwala na pre-flight check
   - Warstwa wyższa powinna sprawdzić limity użytkownika przed wywołaniem `generateCompletion()`

3. **Monitoring użycia:**
   - Zawsze zwracaj `usage` w `CompletionResponse`
   - Loguj użycie tokenów dla każdego requesta:
   
   ```typescript
   console.info("[OpenRouterService] Completion generated:", {
     model: this.model,
     promptTokens: response.usage.promptTokens,
     completionTokens: response.usage.completionTokens,
     totalTokens: response.usage.totalTokens,
     timestamp: new Date().toISOString()
   });
   ```

### 6.4 Timeout i Rate Limiting

**Problem:** Długo trwające requesty mogą blokować serwer, a zbyt wiele requestów może przekroczyć limity API.

**Rozwiązania:**

1. **Timeout:**
   - Zawsze używaj timeoutu dla requestów (domyślnie 45s)
   - Użyj `AbortController` do przerwania requestu
   - Loguj timeouty dla monitoringu

2. **Rate Limiting:**
   - Implementuj rate limiting na poziomie aplikacji (nie w `OpenRouterService`)
   - Usługa powinna tylko rzucać błąd gdy API zwróci 429
   - Warstwa wyższa (`ai-generation.service.ts`) powinna sprawdzać limity użytkownika przed wywołaniem

### 6.5 Walidacja Odpowiedzi

**Problem:** Złośliwa lub nieprawidłowa odpowiedź z API może prowadzić do błędów lub luk bezpieczeństwa.

**Rozwiązania:**

1. **Walidacja struktury:**
   - Zawsze waliduj strukturę odpowiedzi API przed parsowaniem
   - Sprawdź czy wszystkie wymagane pola istnieją
   - Rzuć `OpenRouterResponseError` jeśli struktura jest nieprawidłowa

2. **Walidacja JSON Schema:**
   - Jeśli użyto `responseSchema`, zwaliduj czy odpowiedź jest zgodna ze schematem
   - Użyj biblioteki do walidacji JSON Schema (np. `ajv`)
   - Rzuć błąd jeśli odpowiedź nie jest zgodna ze schematem

3. **Sanityzacja treści:**
   - NIE wykonuj sanityzacji HTML/Markdown w `OpenRouterService`
   - To zadanie warstwy wyższej (`ai-generation.service.ts`)
   - Dokumentuj w komentarzach, że zwracana treść może zawierać niebezpieczne znaki

### 6.6 Bezpieczne Logowanie

**Problem:** Logi mogą zawierać wrażliwe dane użytkowników lub klucze API.

**Rozwiązania:**

1. **Co logować:**
   - ✅ Statusy HTTP, kody błędów, czasy trwania
   - ✅ Użycie tokenów, model, parametry modelu
   - ✅ Timestampy, identyfikatory requestów
   - ❌ Klucz API
   - ❌ Pełne treści promptów (mogą zawierać dane użytkownika)
   - ❌ Pełne treści odpowiedzi (mogą zawierać dane użytkownika)

2. **Poziomy logowania:**
   - `console.info()` - sukces operacji, statystyki użycia
   - `console.warn()` - ostrzeżenia (np. podejrzane wzorce, zbliżanie się do limitów)
   - `console.error()` - błędy (z fragmentami odpowiedzi, max 500 znaków)

3. **Format logów:**
   - Zawsze używaj strukturalnych logów (obiekty JSON)
   - Zawsze dodawaj timestamp
   - Używaj prefiksu `[OpenRouterService]` dla łatwego filtrowania

### 6.7 HTTPS i Bezpieczna Komunikacja

**Problem:** Komunikacja z API musi być szyfrowana.

**Rozwiązania:**

1. **HTTPS:**
   - Zawsze używaj HTTPS dla komunikacji z OpenRouter API
   - Domyślny `baseUrl` MUSI zaczynać się od `https://`
   - Waliduj `baseUrl` w konstruktorze - rzuć błąd jeśli nie jest HTTPS

2. **Certyfikaty:**
   - Polegaj na wbudowanej walidacji certyfikatów w `fetch()`
   - NIE wyłączaj walidacji certyfikatów

3. **Headers:**
   - Zawsze dodawaj `HTTP-Referer` i `X-Title` dla identyfikacji aplikacji
   - Pomaga to OpenRouter w monitoringu i wsparciu

## 7. Plan Implementacji Krok Po Kroku

### Krok 1: Przygotowanie Środowiska

**Cel:** Skonfigurować środowisko do implementacji usługi.

**Zadania:**

1. Sprawdź czy `OPENROUTER_API_KEY` jest w `.env` (jeśli nie, dodaj)
2. Sprawdź czy `OPENROUTER_API_KEY` jest w `.env.example` jako placeholder
3. Sprawdź czy `.env` jest w `.gitignore`
4. Zainstaluj zależności (jeśli potrzebne):
   - `npm install` (nie potrzeba dodatkowych pakietów dla MVP)

**Weryfikacja:**
- [ ] `.env` zawiera `OPENROUTER_API_KEY=<twój-klucz>`
- [ ] `.env.example` zawiera `OPENROUTER_API_KEY=###`
- [ ] `.gitignore` zawiera `.env`

### Krok 2: Definicja Typów

**Cel:** Zdefiniować wszystkie interfejsy TypeScript dla usługi.

**Plik:** `src/lib/services/openrouter.types.ts`

**Zadania:**

1. Utwórz nowy plik `src/lib/services/openrouter.types.ts`
2. Zdefiniuj interfejsy:
   - `OpenRouterServiceConfig`
   - `ModelParameters`
   - `CompletionRequest`
   - `CompletionResponse`
   - `TokenUsage`
   - `JSONSchema`
   - `OpenRouterRequestBody`
   - `OpenRouterAPIResponse`
3. Dodaj JSDoc komentarze dla każdego interfejsu i pola
4. Eksportuj wszystkie typy

**Weryfikacja:**
- [ ] Plik kompiluje się bez błędów TypeScript
- [ ] Wszystkie typy mają JSDoc komentarze
- [ ] Typy są eksportowane

**Przykład:**

```typescript
/**
 * Configuration for OpenRouter service
 */
export interface OpenRouterServiceConfig {
  /**
   * OpenRouter API key (required)
   */
  apiKey: string;
  
  /**
   * Model identifier (optional)
   * @default "openai/gpt-4o-mini"
   */
  model?: string;
  
  // ... pozostałe pola
}
```

### Krok 3: Definicja Błędów

**Cel:** Zdefiniować hierarchię błędów dla usługi.

**Plik:** `src/lib/services/openrouter.errors.ts`

**Zadania:**

1. Utwórz nowy plik `src/lib/services/openrouter.errors.ts`
2. Zdefiniuj klasę bazową `OpenRouterError`
3. Zdefiniuj klasy pochodne:
   - `OpenRouterTimeoutError`
   - `OpenRouterAuthError`
   - `OpenRouterPaymentError`
   - `OpenRouterRateLimitError`
   - `OpenRouterServiceError`
   - `OpenRouterAPIError`
   - `OpenRouterResponseError`
4. Dodaj JSDoc komentarze dla każdej klasy
5. Eksportuj wszystkie klasy

**Weryfikacja:**
- [ ] Plik kompiluje się bez błędów TypeScript
- [ ] Wszystkie błędy dziedziczą po `OpenRouterError`
- [ ] Wszystkie błędy mają JSDoc komentarze
- [ ] Błędy są eksportowane

### Krok 4: Implementacja Konstruktora i Pól Prywatnych

**Cel:** Zaimplementować konstruktor z walidacją i pola prywatne.

**Plik:** `src/lib/services/openrouter.service.ts`

**Zadania:**

1. Utwórz nowy plik `src/lib/services/openrouter.service.ts`
2. Zaimportuj typy i błędy
3. Zdefiniuj klasę `OpenRouterService`
4. Zdefiniuj stałe:
   - `DEFAULT_MODEL = "openai/gpt-4o-mini"`
   - `DEFAULT_TIMEOUT_MS = 45000`
   - `DEFAULT_BASE_URL = "https://openrouter.ai/api/v1"`
   - `DEFAULT_MODEL_PARAMS` (obiekt z wartościami domyślnymi)
5. Zdefiniuj pola prywatne:
   - `private readonly apiKey: string`
   - `private readonly model: string`
   - `private readonly baseUrl: string`
   - `private readonly timeoutMs: number`
   - `private readonly defaultModelParams: Required<ModelParameters>`
6. Zaimplementuj konstruktor:
   - Wywołaj `this.validateConfig(config)`
   - Przypisz wartości do pól prywatnych (z wartościami domyślnymi)
7. Zaimplementuj metodę `private validateConfig(config: OpenRouterServiceConfig): void`
   - Waliduj `apiKey`
   - Waliduj `timeoutMs`
   - Waliduj `modelParams`
   - Waliduj `baseUrl` (musi być HTTPS)
   - Rzuć `Error` z jasnym komunikatem jeśli walidacja się nie powiedzie

**Weryfikacja:**
- [ ] Plik kompiluje się bez błędów TypeScript
- [ ] Konstruktor waliduje konfigurację
- [ ] Konstruktor rzuca błędy dla nieprawidłowej konfiguracji
- [ ] Wartości domyślne są poprawnie ustawiane

**Test manualny:**

```typescript
// Powinno działać
const service = new OpenRouterService({ apiKey: "test-key" });

// Powinno rzucić błąd
const service2 = new OpenRouterService({ apiKey: "" });
```

### Krok 5: Implementacja Pól Publicznych (readonly)

**Cel:** Zaimplementować publiczne pola do odczytu.

**Plik:** `src/lib/services/openrouter.service.ts`

**Zadania:**

1. Dodaj getter `get model(): string`
2. Dodaj getter `get isConfigured(): boolean`
3. Dodaj JSDoc komentarze

**Weryfikacja:**
- [ ] Gettery kompilują się bez błędów
- [ ] `model` zwraca skonfigurowany model
- [ ] `isConfigured` zwraca `true` jeśli `apiKey` jest niepusty

**Test manualny:**

```typescript
const service = new OpenRouterService({ apiKey: "test-key" });
console.log(service.model); // "openai/gpt-4o-mini"
console.log(service.isConfigured); // true
```

### Krok 6: Implementacja Metody `estimateTokens`

**Cel:** Zaimplementować prostą heurystykę szacowania tokenów.

**Plik:** `src/lib/services/openrouter.service.ts`

**Zadania:**

1. Dodaj metodę `public estimateTokens(text: string): number`
2. Implementuj heurystykę: `Math.ceil(text.length / 4)`
3. Dodaj JSDoc komentarz z ostrzeżeniem o przybliżonym charakterze

**Weryfikacja:**
- [ ] Metoda kompiluje się bez błędów
- [ ] Metoda zwraca rozsądne wartości

**Test manualny:**

```typescript
const service = new OpenRouterService({ apiKey: "test-key" });
console.log(service.estimateTokens("Hello world")); // ~3
console.log(service.estimateTokens("a".repeat(1000))); // ~250
```

### Krok 7: Implementacja Metody `buildRequestBody`

**Cel:** Zaimplementować budowanie ciała requesta.

**Plik:** `src/lib/services/openrouter.service.ts`

**Zadania:**

1. Dodaj metodę `private buildRequestBody(request: CompletionRequest): OpenRouterRequestBody`
2. Zbuduj tablicę `messages` (system + user)
3. Obsłuż `responseSchema` (jeśli podany)
4. Połącz parametry modelu (domyślne + nadpisane)
5. Zwróć kompletne ciało requesta
6. Dodaj JSDoc komentarz

**Weryfikacja:**
- [ ] Metoda kompiluje się bez błędów
- [ ] Ciało requesta ma poprawną strukturę
- [ ] `responseSchema` jest poprawnie mapowany
- [ ] Parametry modelu są poprawnie łączone

**Test manualny:**

```typescript
const service = new OpenRouterService({ apiKey: "test-key" });
const body = service["buildRequestBody"]({
  systemMessage: "You are helpful",
  userMessage: "Hello",
  responseSchema: {
    name: "test",
    strict: true,
    schema: { type: "object", properties: {} }
  }
});
console.log(body);
```

### Krok 8: Implementacja Metody `handleAPIError`

**Cel:** Zaimplementować obsługę błędów HTTP z API.

**Plik:** `src/lib/services/openrouter.service.ts`

**Zadania:**

1. Dodaj metodę `private async handleAPIError(response: Response): Promise<never>`
2. Odczytaj treść odpowiedzi błędu
3. Zaloguj błąd z pełnymi szczegółami
4. Mapuj kody HTTP na błędy domenowe:
   - 401 → `OpenRouterAuthError`
   - 402 → `OpenRouterPaymentError`
   - 429 → `OpenRouterRateLimitError`
   - 503 → `OpenRouterServiceError`
   - Inne → `OpenRouterAPIError`
5. Dodaj JSDoc komentarz

**Weryfikacja:**
- [ ] Metoda kompiluje się bez błędów
- [ ] Wszystkie kody HTTP są obsługiwane
- [ ] Błędy są poprawnie logowane

### Krok 9: Implementacja Metody `executeRequest`

**Cel:** Zaimplementować wykonanie HTTP requesta z timeoutem.

**Plik:** `src/lib/services/openrouter.service.ts`

**Zadania:**

1. Dodaj metodę `private async executeRequest(body: OpenRouterRequestBody): Promise<OpenRouterAPIResponse>`
2. Utwórz `AbortController` dla timeoutu
3. Wykonaj `fetch()` z:
   - URL: `${this.baseUrl}/chat/completions`
   - Method: `POST`
   - Headers: `Content-Type`, `Authorization`, `HTTP-Referer`, `X-Title`
   - Body: JSON.stringify(body)
   - Signal: controller.signal
4. Obsłuż timeout (AbortError)
5. Obsłuż błędy HTTP (wywołaj `handleAPIError`)
6. Parsuj i zwróć odpowiedź JSON
7. Dodaj JSDoc komentarz

**Weryfikacja:**
- [ ] Metoda kompiluje się bez błędów
- [ ] Timeout działa poprawnie
- [ ] Błędy HTTP są obsługiwane
- [ ] Odpowiedź jest parsowana

### Krok 10: Implementacja Metody `parseResponse`

**Cel:** Zaimplementować parsowanie odpowiedzi API.

**Plik:** `src/lib/services/openrouter.service.ts`

**Zadania:**

1. Dodaj metodę `private parseResponse(apiResponse: OpenRouterAPIResponse): CompletionResponse`
2. Waliduj strukturę odpowiedzi:
   - Sprawdź czy `choices` istnieje i ma elementy
   - Sprawdź czy `choices[0].message.content` istnieje i nie jest pusty
3. Wyciągnij dane:
   - `content` z pierwszego choice
   - `usage` (z wartościami domyślnymi 0 jeśli brak)
   - `model` z odpowiedzi
   - `finishReason` z pierwszego choice
4. Zbuduj i zwróć `CompletionResponse`
5. Rzuć `OpenRouterResponseError` jeśli struktura jest nieprawidłowa
6. Dodaj JSDoc komentarz

**Weryfikacja:**
- [ ] Metoda kompiluje się bez błędów
- [ ] Walidacja struktury działa
- [ ] Wartości domyślne są ustawiane
- [ ] Błędy są rzucane dla nieprawidłowej struktury

### Krok 11: Implementacja Metody `validateResponseSchema`

**Cel:** Zaimplementować walidację schematu JSON.

**Plik:** `src/lib/services/openrouter.service.ts`

**Zadania:**

1. Dodaj metodę `private validateResponseSchema(schema: JSONSchema): void`
2. Waliduj:
   - `name` nie może być pusty
   - `strict` musi być `true`
   - `schema.type` musi być `"object"`
   - `schema.properties` musi istnieć
3. Rzuć `Error` z jasnym komunikatem jeśli walidacja się nie powiedzie
4. Dodaj JSDoc komentarz

**Weryfikacja:**
- [ ] Metoda kompiluje się bez błędów
- [ ] Walidacja działa dla poprawnych schematów
- [ ] Błędy są rzucane dla nieprawidłowych schematów

### Krok 12: Implementacja Metody `generateCompletion`

**Cel:** Zaimplementować główną metodę publiczną.

**Plik:** `src/lib/services/openrouter.service.ts`

**Zadania:**

1. Dodaj metodę `public async generateCompletion(request: CompletionRequest): Promise<CompletionResponse>`
2. Waliduj `responseSchema` (jeśli podany): `this.validateResponseSchema(request.responseSchema)`
3. Zbuduj ciało requesta: `const body = this.buildRequestBody(request)`
4. Wykonaj request: `const apiResponse = await this.executeRequest(body)`
5. Parsuj odpowiedź: `const response = this.parseResponse(apiResponse)`
6. Zaloguj sukces z użyciem tokenów
7. Zwróć odpowiedź
8. Dodaj JSDoc komentarz z przykładem użycia

**Weryfikacja:**
- [ ] Metoda kompiluje się bez błędów
- [ ] Wszystkie kroki są wykonywane w kolejności
- [ ] Sukces jest logowany
- [ ] Błędy są propagowane

### Krok 13: Testy Jednostkowe (Opcjonalne dla MVP)

**Cel:** Napisać testy jednostkowe dla kluczowych metod.

**Plik:** `src/lib/services/openrouter.service.test.ts`

**Zadania:**

1. Utwórz plik testowy (jeśli framework testowy jest skonfigurowany)
2. Napisz testy dla:
   - Konstruktor (walidacja konfiguracji)
   - `estimateTokens` (heurystyka)
   - `buildRequestBody` (struktura requesta)
   - `parseResponse` (parsowanie odpowiedzi)
   - `validateResponseSchema` (walidacja schematu)
3. Użyj mocków dla `fetch()` w testach `executeRequest`

**Weryfikacja:**
- [ ] Wszystkie testy przechodzą
- [ ] Pokrycie kodu > 80%

**Uwaga:** Dla MVP testy mogą być pominięte, ale są zalecane dla produkcji.

### Krok 14: Integracja z `ai-generation.service.ts`

**Cel:** Zrefaktoryzować istniejącą usługę AI do użycia `OpenRouterService`.

**Plik:** `src/lib/services/ai-generation.service.ts`

**Zadania:**

1. Zaimportuj `OpenRouterService` i typy
2. Utwórz instancję `OpenRouterService` na początku pliku:
   ```typescript
   const openRouterService = new OpenRouterService({
     apiKey: import.meta.env.OPENROUTER_API_KEY,
     model: import.meta.env.AI_MODEL || "openai/gpt-4o-mini",
     modelParams: {
       temperature: 0.7,
       max_tokens: 4096
     }
   });
   ```
3. Zrefaktoryzuj funkcję `generateFlashcards`:
   - Usuń bezpośrednie wywołanie `fetch()`
   - Użyj `openRouterService.generateCompletion()` zamiast
   - Zbuduj `responseSchema` dla structured outputs (schemat fiszek)
   - Przekaż `systemPrompt` i `userPrompt` do `generateCompletion`
4. Obsłuż błędy OpenRouter (mapuj na `AIServiceError` i `AIServiceTimeoutError`)
5. Zaktualizuj logowanie (usuń duplikaty z `OpenRouterService`)

**Weryfikacja:**
- [ ] Plik kompiluje się bez błędów
- [ ] Generowanie fiszek działa tak samo jak wcześniej
- [ ] Błędy są poprawnie obsługiwane
- [ ] Logi są czytelne i nie duplikują się

**Test manualny:**
- Wywołaj endpoint `/api/flashcards/generate` i sprawdź czy działa

### Krok 15: Dokumentacja i Komentarze

**Cel:** Dodać kompletną dokumentację JSDoc.

**Pliki:** Wszystkie pliki usługi

**Zadania:**

1. Przejrzyj wszystkie pliki usługi
2. Upewnij się, że każda klasa, interfejs, metoda i pole ma JSDoc komentarz
3. Dodaj przykłady użycia w komentarzach głównych metod
4. Dodaj sekcję `@throws` dla metod rzucających błędy
5. Dodaj sekcję `@example` dla metod publicznych

**Weryfikacja:**
- [ ] Wszystkie publiczne API mają JSDoc
- [ ] Przykłady użycia są kompletne i poprawne
- [ ] Dokumentacja jest czytelna

### Krok 16: Przegląd Kodu i Refaktoryzacja

**Cel:** Przejrzeć kod i poprawić jakość.

**Zadania:**

1. Uruchom linter: `npm run lint`
2. Popraw wszystkie błędy lintera
3. Sprawdź czy wszystkie nazwy są spójne i opisowe
4. Sprawdź czy kod jest DRY (Don't Repeat Yourself)
5. Sprawdź czy kod jest SOLID (Single Responsibility, etc.)
6. Sprawdź czy błędy są poprawnie obsługiwane
7. Sprawdź czy logi są kompletne i bezpieczne

**Weryfikacja:**
- [ ] Linter nie zgłasza błędów
- [ ] Kod jest czytelny i łatwy do zrozumienia
- [ ] Nie ma duplikacji kodu
- [ ] Błędy są obsługiwane konsekwentnie

### Krok 17: Testy Integracyjne (Opcjonalne dla MVP)

**Cel:** Przetestować integrację z rzeczywistym API OpenRouter.

**Zadania:**

1. Utwórz skrypt testowy: `scripts/test-openrouter.ts`
2. Wywołaj `generateCompletion` z prostym requestem
3. Sprawdź czy odpowiedź jest poprawna
4. Sprawdź czy użycie tokenów jest rejestrowane
5. Sprawdź czy błędy są poprawnie obsługiwane

**Weryfikacja:**
- [ ] Skrypt działa z rzeczywistym API
- [ ] Odpowiedź jest poprawna
- [ ] Błędy są obsługiwane

**Uwaga:** Dla MVP testy integracyjne mogą być pominięte, ale są zalecane dla produkcji.

### Krok 18: Aktualizacja Dokumentacji Projektu

**Cel:** Zaktualizować dokumentację projektu o nową usługę.

**Pliki:** `README.md`, `.ai/tech-stack.md`

**Zadania:**

1. Dodaj sekcję o `OpenRouterService` w `README.md`
2. Zaktualizuj `.ai/tech-stack.md` z informacją o strukturze usługi
3. Dodaj przykłady użycia w dokumentacji

**Weryfikacja:**
- [ ] Dokumentacja jest aktualna
- [ ] Przykłady są poprawne

### Krok 19: Commit i Push

**Cel:** Zapisać zmiany w repozytorium.

**Zadania:**

1. Sprawdź status git: `git status`
2. Dodaj pliki: `git add src/lib/services/openrouter.*`
3. Commit: `git commit -m "feat: implement OpenRouter service for AI communication"`
4. Push: `git push`

**Weryfikacja:**
- [ ] Commit jest w repozytorium
- [ ] Push zakończył się sukcesem

### Krok 20: Weryfikacja Końcowa

**Cel:** Upewnić się, że wszystko działa.

**Zadania:**

1. Uruchom aplikację: `npm run dev`
2. Przetestuj generowanie fiszek przez UI
3. Sprawdź logi w konsoli
4. Sprawdź czy użycie tokenów jest rejestrowane w bazie danych
5. Przetestuj obsługę błędów (np. nieprawidłowy klucz API)

**Weryfikacja:**
- [ ] Aplikacja uruchamia się bez błędów
- [ ] Generowanie fiszek działa
- [ ] Logi są poprawne
- [ ] Użycie tokenów jest rejestrowane
- [ ] Błędy są poprawnie obsługiwane

---

## Podsumowanie

Ten plan implementacji zapewnia:

1. **Kompletną strukturę usługi** - od typów przez błędy po główną logikę
2. **Bezpieczeństwo** - ochrona klucza API, walidacja danych, bezpieczne logowanie
3. **Niezawodność** - obsługa błędów, timeouty, walidacja odpowiedzi
4. **Kontrolę kosztów** - estymacja tokenów, limity, monitoring użycia
5. **Łatwość utrzymania** - czytelny kod, dokumentacja, testy
6. **Zgodność ze stosem technologicznym** - TypeScript, Astro, Supabase

Implementacja powinna zająć około 4-6 godzin dla doświadczonego developera, włączając testy i dokumentację.
