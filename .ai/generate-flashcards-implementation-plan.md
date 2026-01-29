# API Endpoint Implementation Plan: POST /api/flashcards/generate

## 1. Endpoint Overview

The **POST /api/flashcards/generate** endpoint provides AI-powered flashcard generation capabilities. It accepts source text and uses external AI services (via OpenRouter.ai) to generate flashcard previews with suggested tags and source metadata for anti-hallucination validation.

**Critical Note**: This endpoint does NOT save flashcards to the database. It only generates previews that users can review and selectively save later via the batch endpoint.

### Key Features
- AI-powered flashcard generation from input text
- Tag suggestion based on available tags
- Source metadata extraction for anti-hallucination validation
- Daily usage quota enforcement (tokens and generations)
- Batch ID generation for tracking generated sets

### Authentication Required
Yes - user must have a valid authenticated session

---

## 2. Request Details

### HTTP Method
`POST`

### URL Structure
`/api/flashcards/generate`

### Required Parameters

#### Request Body (JSON)
```json
{
  "input_text": "Long text content to generate flashcards from...",
  "language": "en",
  "count": 10,
  "available_tag_ids": ["uuid1", "uuid2", "uuid3"]
}
```

**Field Specifications:**

1. **input_text** (string, required)
   - Source text for flashcard generation
   - Minimum length: 100 characters
   - Maximum length: 10,000 characters
   - Must not be empty or contain only whitespace

2. **language** (string, required)
   - ISO 639-1 language code (e.g., "en", "pl", "es", "fr", "de")
   - Must be supported by the AI model
   - Used to ensure generated content matches input language

3. **count** (number, required)
   - Number of flashcards to generate
   - Minimum: 1
   - Maximum: 50
   - Must be a positive integer

4. **available_tag_ids** (string[], required)
   - Array of tag UUIDs to suggest from
   - All tag IDs must be valid UUIDs
   - All tags must exist in the database
   - All tags must be active (is_active = true)
   - Can be empty array if no tag suggestions desired

### Optional Parameters
None

### Headers
- `Content-Type: application/json`
- Authentication cookies (managed by Supabase)

---

## 3. Response Details

### Success Response (200 OK)

```json
{
  "batch_id": "uuid",
  "cards": [
    {
      "front": "Generated question?",
      "back": "Generated answer",
      "suggested_tags": [
        {
          "id": "uuid1",
          "name": "programming"
        }
      ],
      "source": {
        "excerpt": "Relevant text from input...",
        "offsets": {
          "start": 150,
          "end": 250
        }
      },
      "estimated_difficulty": 0.3
    }
  ],
  "tokens_used": 2500,
  "remaining_quota": {
    "tokens": 52500,
    "generations": 44
  }
}
```

**Response Field Specifications:**

1. **batch_id** (string)
   - Unique UUID for this generation batch
   - Used for tracking and potential batch save operations
   - Generated using `crypto.randomUUID()`

2. **cards** (GeneratedCardDTO[])
   - Array of generated flashcards
   - Length should match requested count (or less if AI couldn't generate enough)
   - Each card contains:
     - `front`: Question/prompt side of flashcard
     - `back`: Answer/explanation side of flashcard
     - `suggested_tags`: Array of TagReference objects matching available tags
     - `source`: SourceMetadata with excerpt and character offsets from input_text
     - `estimated_difficulty`: Float between 0.0 and 1.0 indicating complexity

3. **tokens_used** (number)
   - Total tokens consumed by this generation request
   - Includes both input and output tokens
   - Must be tracked and added to user's daily usage

4. **remaining_quota** (RemainingQuotaDTO)
   - `tokens`: Remaining tokens for today (limit - used)
   - `generations`: Remaining generation calls for today (limit - used)

### Error Responses

#### 401 Unauthorized
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  },
  "timestamp": "2026-01-29T12:00:00Z"
}
```

#### 400 Bad Request
```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "Missing required field: input_text",
    "details": {
      "field": "input_text",
      "reason": "Required field is missing"
    }
  },
  "timestamp": "2026-01-29T12:00:00Z"
}
```

#### 422 Unprocessable Entity
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Input text exceeds maximum length of 10000 characters",
    "details": {
      "field": "input_text",
      "current_length": 15000,
      "max_length": 10000
    }
  },
  "timestamp": "2026-01-29T12:00:00Z"
}
```

#### 429 Too Many Requests
```json
{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Daily generation limit exceeded",
    "details": {
      "reset_at": "2026-01-30T00:00:00Z",
      "current_usage": {
        "tokens": 100000,
        "generations": 50
      }
    }
  },
  "timestamp": "2026-01-29T12:00:00Z"
}
```

#### 500 Internal Server Error
```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "Failed to generate flashcards",
    "details": {
      "reason": "AI service unavailable"
    }
  },
  "timestamp": "2026-01-29T12:00:00Z"
}
```

---

## 4. Types Used

### Input Types

#### GenerateFlashcardsCommand
```typescript
export interface GenerateFlashcardsCommand {
  input_text: string;
  language: string;
  count: number;
  available_tag_ids: string[];
}
```

### Output Types

#### GenerateFlashcardsResponseDTO
```typescript
export interface GenerateFlashcardsResponseDTO {
  batch_id: string;
  cards: GeneratedCardDTO[];
  tokens_used: number;
  remaining_quota: RemainingQuotaDTO;
}
```

#### GeneratedCardDTO
```typescript
export interface GeneratedCardDTO {
  front: string;
  back: string;
  suggested_tags: TagReference[];
  source: SourceMetadata;
  estimated_difficulty: number;
}
```

#### Supporting Types

**TagReference**
```typescript
export interface TagReference {
  id: string;
  name: string;
}
```

**SourceMetadata**
```typescript
export interface SourceMetadata {
  excerpt: string;
  offsets: {
    start: number;
    end: number;
  };
}
```

**RemainingQuotaDTO**
```typescript
export interface RemainingQuotaDTO {
  tokens: number;
  generations: number;
}
```

---

## 5. Data Flow

### Request Flow

1. **Request Reception** (API Route Handler)
   - Receive POST request at `/api/flashcards/generate`
   - Extract request body
   - Get authenticated user from `context.locals.supabase`

2. **Authentication Check**
   - Verify user session exists
   - Return 401 if not authenticated

3. **Input Validation** (Validation Layer)
   - Parse and validate request body using Zod schema
   - Check all required fields are present
   - Validate data types and formats
   - Return 400 if basic validation fails

4. **Business Validation** (Service Layer)
   - Validate input_text length (100-10,000 characters)
   - Validate count range (1-50)
   - Validate language code format
   - Verify all tag IDs are valid UUIDs
   - Query database to verify tags exist and are active
   - Return 422 if validation fails

5. **Quota Check** (Usage Service)
   - Query `user_daily_usage` table for current day usage
   - Query `system_settings` table for daily limits
   - Calculate remaining quota
   - Return 429 if either limit is exceeded

6. **AI Generation** (AI Service)
   - Prepare prompt with input_text, language, and count
   - Call OpenRouter API with appropriate model
   - Parse AI response
   - Extract flashcard content (front, back)
   - Extract source metadata (excerpt, offsets)
   - Estimate difficulty for each card
   - Suggest tags based on available_tag_ids and card content
   - Count tokens used

7. **Batch Tracking**
   - Generate unique batch_id using `crypto.randomUUID()`
   - Optional: Store batch metadata for future reference

8. **Usage Tracking** (Database Update)
   - Call `increment_daily_usage()` RPC function
   - Pass user_id, token_count, and generation_count = 1
   - Update recorded in `user_daily_usage` table

9. **Response Preparation**
   - Calculate remaining quota (current limits - new usage)
   - Format response according to GenerateFlashcardsResponseDTO
   - Return 200 with generated cards

### Error Flow

At any step, if an error occurs:
1. Catch the error
2. Determine appropriate HTTP status code
3. Format error using ErrorResponse structure
4. Log error details (user_id, timestamp, error message)
5. Return error response to client

### External Service Interactions

#### OpenRouter.ai API
- **URL**: `https://openrouter.ai/api/v1/chat/completions`
- **Method**: POST
- **Authentication**: Bearer token from environment variable
- **Request Format**: OpenAI-compatible chat completion format
- **Response**: JSON with generated content and token usage

#### Supabase Database Queries

1. **Verify Tags** (tags table)
   ```sql
   SELECT id, name FROM tags 
   WHERE id = ANY($1) AND is_active = true
   ```

2. **Check Daily Usage** (user_daily_usage table)
   ```sql
   SELECT token_count, generation_count 
   FROM user_daily_usage 
   WHERE user_id = $1 AND date = CURRENT_DATE
   ```

3. **Get System Limits** (system_settings table)
   ```sql
   SELECT key, value FROM system_settings 
   WHERE key IN ('daily_token_limit_per_user', 'daily_generation_limit_per_user')
   ```

4. **Increment Usage** (RPC function)
   ```sql
   SELECT increment_daily_usage($1, $2, $3)
   -- $1: user_id, $2: token_count, $3: generation_count
   ```

---

## 6. Security Considerations

### Authentication & Authorization
- **Requirement**: User must have valid authenticated session
- **Implementation**: Check `context.locals.supabase.auth.getUser()`
- **Failure**: Return 401 Unauthorized if session invalid

### Input Validation & Sanitization
1. **Input Text**:
   - Validate length constraints (100-10,000 chars)
   - Trim whitespace
   - Check for potential injection patterns
   - Sanitize before passing to AI service

2. **Tag IDs**:
   - Validate UUID format using Zod
   - Verify tags exist and are active via database query
   - Prevent unauthorized tag access

3. **Count Parameter**:
   - Ensure positive integer
   - Enforce maximum limit (50) to prevent abuse

### Rate Limiting & Quota Enforcement
1. **Daily Limits**:
   - Token limit: Check before AI call
   - Generation limit: Check before AI call
   - Return 429 with reset_at timestamp if exceeded

2. **Quota Tracking**:
   - Use `increment_daily_usage()` SECURITY DEFINER function
   - Prevents client-side manipulation
   - Ensures atomic updates

### API Key Security
- Store OpenRouter API key in environment variable (`OPENROUTER_API_KEY`)
- Never expose in client code or error messages
- Use secure key rotation practices

### Data Privacy
- Do not log sensitive user input text
- Sanitize error messages before returning to client
- Ensure AI service provider complies with privacy requirements

### Output Validation
- Validate AI-generated content structure
- Check for inappropriate content (if applicable)
- Ensure source metadata offsets are within input text bounds
- Verify estimated_difficulty is between 0.0 and 1.0

### RLS (Row Level Security)
- Tags query automatically filtered by RLS policies
- User can only see active tags
- Daily usage queries filtered to authenticated user

---

## 7. Error Handling

### Error Categories & Responses

#### 1. Authentication Errors (401)

**Scenario**: No valid session or expired token

**Detection**: `context.locals.supabase.auth.getUser()` returns null

**Response**:
```typescript
{
  error: {
    code: "UNAUTHORIZED",
    message: "Authentication required"
  },
  timestamp: new Date().toISOString()
}
```

**Logging**: Log attempt with IP address and timestamp

---

#### 2. Bad Request Errors (400)

**Scenarios**:
- Missing required field (input_text, language, count, available_tag_ids)
- Invalid data type (count is string instead of number)
- Malformed JSON body

**Detection**: Zod schema validation failure

**Response**:
```typescript
{
  error: {
    code: "INVALID_REQUEST",
    message: "Missing required field: input_text",
    details: {
      field: "input_text",
      reason: "Required field is missing"
    }
  },
  timestamp: new Date().toISOString()
}
```

**Logging**: Log validation errors with user_id and request body (sanitized)

---

#### 3. Validation Errors (422)

**Scenarios**:

a) **Input Text Too Short**
```typescript
{
  error: {
    code: "VALIDATION_ERROR",
    message: "Input text must be at least 100 characters",
    details: {
      field: "input_text",
      current_length: 50,
      min_length: 100
    }
  },
  timestamp: new Date().toISOString()
}
```

b) **Input Text Too Long**
```typescript
{
  error: {
    code: "VALIDATION_ERROR",
    message: "Input text exceeds maximum length of 10000 characters",
    details: {
      field: "input_text",
      current_length: 15000,
      max_length: 10000
    }
  },
  timestamp: new Date().toISOString()
}
```

c) **Invalid Count Range**
```typescript
{
  error: {
    code: "VALIDATION_ERROR",
    message: "Count must be between 1 and 50",
    details: {
      field: "count",
      value: 100,
      min: 1,
      max: 50
    }
  },
  timestamp: new Date().toISOString()
}
```

d) **Invalid Tag IDs**
```typescript
{
  error: {
    code: "VALIDATION_ERROR",
    message: "Some tag IDs are invalid or inactive",
    details: {
      field: "available_tag_ids",
      invalid_ids: ["uuid1", "uuid2"]
    }
  },
  timestamp: new Date().toISOString()
}
```

e) **Invalid Language Code**
```typescript
{
  error: {
    code: "VALIDATION_ERROR",
    message: "Unsupported language code",
    details: {
      field: "language",
      value: "xyz",
      supported: ["en", "pl", "es", "fr", "de"]
    }
  },
  timestamp: new Date().toISOString()
}
```

**Logging**: Log all validation failures with user_id and failure details

---

#### 4. Rate Limit Errors (429)

**Scenarios**:

a) **Token Limit Exceeded**
```typescript
{
  error: {
    code: "RATE_LIMIT_EXCEEDED",
    message: "Daily token limit exceeded",
    details: {
      reset_at: "2026-01-30T00:00:00Z",
      current_usage: {
        tokens: 100000,
        generations: 45
      },
      limits: {
        tokens: 100000,
        generations: 50
      }
    }
  },
  timestamp: new Date().toISOString()
}
```

b) **Generation Limit Exceeded**
```typescript
{
  error: {
    code: "RATE_LIMIT_EXCEEDED",
    message: "Daily generation limit exceeded",
    details: {
      reset_at: "2026-01-30T00:00:00Z",
      current_usage: {
        tokens: 75000,
        generations: 50
      },
      limits: {
        tokens: 100000,
        generations: 50
      }
    }
  },
  timestamp: new Date().toISOString()
}
```

**Detection**: 
- Query current usage from `user_daily_usage`
- Query limits from `system_settings`
- Compare before making AI call

**Logging**: Log rate limit hits with user_id and current usage

---

#### 5. Server Errors (500)

**Scenarios**:

a) **AI Service Unavailable**
```typescript
{
  error: {
    code: "INTERNAL_ERROR",
    message: "Failed to generate flashcards",
    details: {
      reason: "AI service unavailable"
    }
  },
  timestamp: new Date().toISOString()
}
```

b) **Database Query Failure**
```typescript
{
  error: {
    code: "INTERNAL_ERROR",
    message: "Database operation failed",
    details: {
      reason: "Unable to check daily usage"
    }
  },
  timestamp: new Date().toISOString()
}
```

c) **Unexpected AI Response**
```typescript
{
  error: {
    code: "INTERNAL_ERROR",
    message: "Failed to parse AI response",
    details: {
      reason: "Invalid response format from AI service"
    }
  },
  timestamp: new Date().toISOString()
}
```

**Detection**: Try-catch blocks around external service calls

**Logging**: Log full error stack trace with user_id and context

**Client Response**: Return generic error without exposing internal details

---

### Error Handling Strategy

1. **Early Validation**: Fail fast for invalid inputs
2. **Graceful Degradation**: If AI service fails, return clear error
3. **Detailed Logging**: Log all errors with context for debugging
4. **User-Friendly Messages**: Return clear, actionable error messages
5. **Security**: Never expose sensitive information in error responses

---

## 8. Performance Considerations

### Potential Bottlenecks

#### 1. AI Service Latency
- **Issue**: OpenRouter API calls can take 3-10 seconds
- **Impact**: User waiting time for generation
- **Mitigation**:
  - Set appropriate timeout (30 seconds)
  - Consider streaming responses for better UX (future enhancement)
  - Cache common patterns if applicable

#### 2. Database Queries
- **Issue**: Multiple database queries per request
- **Impact**: Added latency to total request time
- **Optimization**:
  - Use concurrent queries where possible (tags validation + usage check)
  - Leverage database indexes:
    - `idx_usage_user_date` on user_daily_usage
    - Tags table queries on `id` and `is_active`
  - Consider caching system_settings limits (change infrequently)

#### 3. Token Counting
- **Issue**: Accurate token counting requires additional processing
- **Impact**: Slight delay in response
- **Optimization**:
  - Use OpenRouter's reported token count (most accurate)
  - Fallback to estimation if not provided

### Optimization Strategies

#### 1. Parallel Operations
Execute independent operations concurrently:
```typescript
const [tagsResult, usageResult, limitsResult] = await Promise.all([
  validateTags(available_tag_ids),
  getCurrentUsage(userId),
  getSystemLimits()
]);
```

#### 2. Caching
- **System Settings**: Cache daily limits in memory (TTL: 1 hour)
- **Active Tags**: Cache list of active tags (TTL: 10 minutes)
- **Implementation**: Use in-memory cache with time-based invalidation

#### 3. Request Timeout Management
- Set OpenRouter API timeout: 30 seconds
- Set database query timeout: 5 seconds
- Total endpoint timeout: 45 seconds

#### 4. Payload Optimization
- Minimize AI prompt size while maintaining quality
- Use efficient JSON serialization
- Compress response if client supports it

#### 5. Database Connection Pooling
- Use Supabase client connection pooling
- Reuse connections across requests
- Set appropriate pool size

### Monitoring & Metrics

Track the following metrics:
1. **Response Time**: Total endpoint latency
2. **AI Service Time**: Time spent calling OpenRouter
3. **Database Query Time**: Time for all DB operations
4. **Error Rate**: Failed requests / total requests
5. **Rate Limit Hits**: 429 responses / total requests
6. **Token Usage**: Average tokens per generation

---

## 9. Implementation Steps

### Step 1: Create Validation Schema
**File**: `src/lib/validation/generate.validation.ts`

Create Zod schema for validating GenerateFlashcardsCommand:

```typescript
import { z } from 'zod';

// Supported language codes
export const SUPPORTED_LANGUAGES = ['en', 'pl', 'es', 'fr', 'de'] as const;

// Validation constants
export const VALIDATION_LIMITS = {
  MIN_TEXT_LENGTH: 100,
  MAX_TEXT_LENGTH: 10000,
  MIN_COUNT: 1,
  MAX_COUNT: 50,
} as const;

// Main validation schema
export const generateFlashcardsSchema = z.object({
  input_text: z
    .string()
    .trim()
    .min(VALIDATION_LIMITS.MIN_TEXT_LENGTH, {
      message: `Input text must be at least ${VALIDATION_LIMITS.MIN_TEXT_LENGTH} characters`,
    })
    .max(VALIDATION_LIMITS.MAX_TEXT_LENGTH, {
      message: `Input text must not exceed ${VALIDATION_LIMITS.MAX_TEXT_LENGTH} characters`,
    }),
  
  language: z.enum(SUPPORTED_LANGUAGES, {
    errorMap: () => ({
      message: `Language must be one of: ${SUPPORTED_LANGUAGES.join(', ')}`,
    }),
  }),
  
  count: z
    .number()
    .int({ message: 'Count must be an integer' })
    .min(VALIDATION_LIMITS.MIN_COUNT, {
      message: `Count must be at least ${VALIDATION_LIMITS.MIN_COUNT}`,
    })
    .max(VALIDATION_LIMITS.MAX_COUNT, {
      message: `Count must not exceed ${VALIDATION_LIMITS.MAX_COUNT}`,
    }),
  
  available_tag_ids: z.array(z.string().uuid({
    message: 'Each tag ID must be a valid UUID',
  })),
});

export type GenerateFlashcardsInput = z.infer<typeof generateFlashcardsSchema>;
```

---

### Step 2: Create AI Generation Service
**File**: `src/lib/services/ai-generation.service.ts`

Create service for interacting with OpenRouter API:

```typescript
import type { 
  GeneratedCardDTO, 
  TagReference, 
  SourceMetadata 
} from '@/types';

interface GenerationOptions {
  inputText: string;
  language: string;
  count: number;
  availableTags: TagReference[];
}

interface GenerationResult {
  cards: GeneratedCardDTO[];
  tokensUsed: number;
}

export class AIGenerationService {
  private apiKey: string;
  private apiUrl = 'https://openrouter.ai/api/v1/chat/completions';
  private model = 'openai/gpt-4-turbo'; // Configure based on requirements
  
  constructor() {
    this.apiKey = import.meta.env.OPENROUTER_API_KEY;
    if (!this.apiKey) {
      throw new Error('OPENROUTER_API_KEY is not configured');
    }
  }
  
  async generateFlashcards(options: GenerationOptions): Promise<GenerationResult> {
    const prompt = this.buildPrompt(options);
    
    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': import.meta.env.SITE_URL,
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            {
              role: 'system',
              content: this.getSystemPrompt(options.language),
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.7,
          max_tokens: 2000,
        }),
        signal: AbortSignal.timeout(30000), // 30 second timeout
      });
      
      if (!response.ok) {
        throw new Error(`OpenRouter API error: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      const content = data.choices[0].message.content;
      const tokensUsed = data.usage.total_tokens;
      
      const cards = this.parseAIResponse(
        content, 
        options.inputText, 
        options.availableTags
      );
      
      return { cards, tokensUsed };
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('AI service request timeout');
      }
      throw error;
    }
  }
  
  private getSystemPrompt(language: string): string {
    return `You are an expert flashcard creator. Your task is to generate high-quality flashcards from the provided text.

Rules:
1. Generate flashcards in ${language} language
2. Each flashcard must have a clear question (front) and answer (back)
3. Include the exact excerpt from source text that supports each flashcard
4. Provide character offsets (start and end positions) for each excerpt
5. Estimate difficulty on a scale of 0.0 to 1.0
6. Suggest relevant tags from the provided list
7. Return response as valid JSON

Output format:
{
  "flashcards": [
    {
      "front": "question text",
      "back": "answer text",
      "source_excerpt": "exact text from input",
      "source_start": 0,
      "source_end": 100,
      "difficulty": 0.3,
      "suggested_tag_ids": ["uuid1", "uuid2"]
    }
  ]
}`;
  }
  
  private buildPrompt(options: GenerationOptions): string {
    const { inputText, count, availableTags } = options;
    
    const tagsList = availableTags.length > 0
      ? `\n\nAvailable tags:\n${availableTags.map(t => `- ${t.id}: ${t.name}`).join('\n')}`
      : '\n\nNo tags available.';
    
    return `Generate exactly ${count} flashcards from this text:

${inputText}
${tagsList}

Remember to include exact excerpts and character offsets.`;
  }
  
  private parseAIResponse(
    content: string,
    inputText: string,
    availableTags: TagReference[]
  ): GeneratedCardDTO[] {
    try {
      const parsed = JSON.parse(content);
      const flashcards = parsed.flashcards || [];
      
      return flashcards.map((card: any) => ({
        front: card.front,
        back: card.back,
        suggested_tags: this.matchTags(card.suggested_tag_ids || [], availableTags),
        source: {
          excerpt: card.source_excerpt,
          offsets: {
            start: card.source_start,
            end: card.source_end,
          },
        } as SourceMetadata,
        estimated_difficulty: Math.max(0, Math.min(1, card.difficulty || 0.5)),
      }));
    } catch (error) {
      throw new Error('Failed to parse AI response');
    }
  }
  
  private matchTags(
    suggestedIds: string[],
    availableTags: TagReference[]
  ): TagReference[] {
    return availableTags.filter(tag => suggestedIds.includes(tag.id));
  }
}
```

---

### Step 3: Create Usage Tracking Service
**File**: `src/lib/services/usage-tracking.service.ts`

Create service for managing daily usage limits:

```typescript
import type { SupabaseClient } from '@/db/supabase.client';

interface UsageLimits {
  tokenLimit: number;
  generationLimit: number;
}

interface CurrentUsage {
  tokenCount: number;
  generationCount: number;
}

interface QuotaStatus {
  canProceed: boolean;
  remainingTokens: number;
  remainingGenerations: number;
  resetAt: string;
}

export class UsageTrackingService {
  constructor(private supabase: SupabaseClient) {}
  
  /**
   * Check if user has quota available for generation
   */
  async checkQuota(userId: string): Promise<QuotaStatus> {
    const [limits, usage] = await Promise.all([
      this.getSystemLimits(),
      this.getCurrentUsage(userId),
    ]);
    
    const remainingTokens = limits.tokenLimit - usage.tokenCount;
    const remainingGenerations = limits.generationLimit - usage.generationCount;
    
    const canProceed = remainingTokens > 0 && remainingGenerations > 0;
    
    // Reset time is midnight UTC of next day
    const resetAt = new Date();
    resetAt.setUTCHours(24, 0, 0, 0);
    
    return {
      canProceed,
      remainingTokens: Math.max(0, remainingTokens),
      remainingGenerations: Math.max(0, remainingGenerations),
      resetAt: resetAt.toISOString(),
    };
  }
  
  /**
   * Increment user's daily usage after successful generation
   */
  async incrementUsage(
    userId: string,
    tokensUsed: number
  ): Promise<void> {
    const { error } = await this.supabase.rpc('increment_daily_usage', {
      p_user_id: userId,
      p_token_count: tokensUsed,
      p_generation_count: 1,
    });
    
    if (error) {
      throw new Error(`Failed to increment usage: ${error.message}`);
    }
  }
  
  /**
   * Get current daily usage for user
   */
  private async getCurrentUsage(userId: string): Promise<CurrentUsage> {
    const today = new Date().toISOString().split('T')[0];
    
    const { data, error } = await this.supabase
      .from('user_daily_usage')
      .select('token_count, generation_count')
      .eq('user_id', userId)
      .eq('date', today)
      .single();
    
    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows
      throw new Error(`Failed to fetch usage: ${error.message}`);
    }
    
    return {
      tokenCount: data?.token_count || 0,
      generationCount: data?.generation_count || 0,
    };
  }
  
  /**
   * Get system-wide usage limits from settings
   */
  private async getSystemLimits(): Promise<UsageLimits> {
    const { data, error } = await this.supabase
      .from('system_settings')
      .select('key, value')
      .in('key', [
        'daily_token_limit_per_user',
        'daily_generation_limit_per_user',
      ]);
    
    if (error) {
      throw new Error(`Failed to fetch system limits: ${error.message}`);
    }
    
    const tokenLimitSetting = data?.find(
      s => s.key === 'daily_token_limit_per_user'
    );
    const generationLimitSetting = data?.find(
      s => s.key === 'daily_generation_limit_per_user'
    );
    
    return {
      tokenLimit: tokenLimitSetting?.value?.limit || 100000,
      generationLimit: generationLimitSetting?.value?.limit || 50,
    };
  }
}
```

---

### Step 4: Create Tags Validation Utility
**File**: Update existing `src/lib/services/tags.service.ts`

Add method to validate and fetch tag references:

```typescript
// Add to existing tags.service.ts

/**
 * Validate tag IDs and return tag references
 * Returns only tags that exist and are active
 */
export async function validateAndFetchTags(
  supabase: SupabaseClient,
  tagIds: string[]
): Promise<{ valid: TagReference[]; invalid: string[] }> {
  if (tagIds.length === 0) {
    return { valid: [], invalid: [] };
  }
  
  const { data, error } = await supabase
    .from('tags')
    .select('id, name')
    .in('id', tagIds)
    .eq('is_active', true);
  
  if (error) {
    throw new Error(`Failed to validate tags: ${error.message}`);
  }
  
  const validTags = data || [];
  const validIds = new Set(validTags.map(t => t.id));
  const invalidIds = tagIds.filter(id => !validIds.has(id));
  
  return {
    valid: validTags,
    invalid: invalidIds,
  };
}
```

---

### Step 5: Create Error Handling Utilities
**File**: Update `src/lib/errors.ts`

Add specific error types for generation endpoint:

```typescript
// Add to existing errors.ts

export class RateLimitError extends Error {
  constructor(
    message: string,
    public resetAt: string,
    public currentUsage: {
      tokens: number;
      generations: number;
    }
  ) {
    super(message);
    this.name = 'RateLimitError';
  }
}

export class ValidationError extends Error {
  constructor(
    message: string,
    public field: string,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class AIServiceError extends Error {
  constructor(message: string, public cause?: Error) {
    super(message);
    this.name = 'AIServiceError';
  }
}

// Error response formatter
export function formatErrorResponse(error: Error): {
  status: number;
  body: ErrorResponse;
} {
  const timestamp = new Date().toISOString();
  
  if (error instanceof RateLimitError) {
    return {
      status: 429,
      body: {
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: error.message,
          details: {
            reset_at: error.resetAt,
            current_usage: error.currentUsage,
          },
        },
        timestamp,
      },
    };
  }
  
  if (error instanceof ValidationError) {
    return {
      status: 422,
      body: {
        error: {
          code: 'VALIDATION_ERROR',
          message: error.message,
          details: {
            field: error.field,
            ...error.details,
          },
        },
        timestamp,
      },
    };
  }
  
  if (error instanceof AIServiceError) {
    return {
      status: 500,
      body: {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to generate flashcards',
          details: {
            reason: 'AI service error',
          },
        },
        timestamp,
      },
    };
  }
  
  // Generic server error
  return {
    status: 500,
    body: {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
      },
      timestamp,
    },
  };
}
```

---

### Step 6: Create API Route Handler
**File**: `src/pages/api/flashcards/generate.ts`

Create the main API endpoint:

```typescript
import type { APIRoute } from 'astro';
import { generateFlashcardsSchema } from '@/lib/validation/generate.validation';
import { AIGenerationService } from '@/lib/services/ai-generation.service';
import { UsageTrackingService } from '@/lib/services/usage-tracking.service';
import { validateAndFetchTags } from '@/lib/services/tags.service';
import {
  RateLimitError,
  ValidationError,
  AIServiceError,
  formatErrorResponse,
} from '@/lib/errors';
import type {
  GenerateFlashcardsCommand,
  GenerateFlashcardsResponseDTO,
  ErrorResponse,
} from '@/types';

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    // Step 1: Authentication check
    const { data: { user }, error: authError } = await locals.supabase.auth.getUser();
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
          timestamp: new Date().toISOString(),
        } as ErrorResponse),
        {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }
    
    // Step 2: Parse and validate request body
    let body: GenerateFlashcardsCommand;
    try {
      body = await request.json();
    } catch {
      return new Response(
        JSON.stringify({
          error: {
            code: 'INVALID_REQUEST',
            message: 'Invalid JSON body',
          },
          timestamp: new Date().toISOString(),
        } as ErrorResponse),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }
    
    // Step 3: Validate with Zod schema
    const validation = generateFlashcardsSchema.safeParse(body);
    if (!validation.success) {
      const firstError = validation.error.errors[0];
      return new Response(
        JSON.stringify({
          error: {
            code: 'INVALID_REQUEST',
            message: firstError.message,
            details: {
              field: firstError.path.join('.'),
              reason: firstError.message,
            },
          },
          timestamp: new Date().toISOString(),
        } as ErrorResponse),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }
    
    const validatedData = validation.data;
    
    // Step 4: Validate and fetch tags
    const { valid: validTags, invalid: invalidTags } = await validateAndFetchTags(
      locals.supabase,
      validatedData.available_tag_ids
    );
    
    if (invalidTags.length > 0) {
      throw new ValidationError(
        'Some tag IDs are invalid or inactive',
        'available_tag_ids',
        { invalid_ids: invalidTags }
      );
    }
    
    // Step 5: Check usage quota
    const usageService = new UsageTrackingService(locals.supabase);
    const quotaStatus = await usageService.checkQuota(user.id);
    
    if (!quotaStatus.canProceed) {
      const message = quotaStatus.remainingTokens <= 0
        ? 'Daily token limit exceeded'
        : 'Daily generation limit exceeded';
      
      throw new RateLimitError(
        message,
        quotaStatus.resetAt,
        {
          tokens: 0, // Would need to fetch actual usage
          generations: 0,
        }
      );
    }
    
    // Step 6: Generate flashcards with AI
    const aiService = new AIGenerationService();
    const { cards, tokensUsed } = await aiService.generateFlashcards({
      inputText: validatedData.input_text,
      language: validatedData.language,
      count: validatedData.count,
      availableTags: validTags,
    });
    
    // Step 7: Increment usage tracking
    await usageService.incrementUsage(user.id, tokensUsed);
    
    // Step 8: Get updated quota
    const updatedQuota = await usageService.checkQuota(user.id);
    
    // Step 9: Generate batch ID
    const batchId = crypto.randomUUID();
    
    // Step 10: Prepare response
    const response: GenerateFlashcardsResponseDTO = {
      batch_id: batchId,
      cards,
      tokens_used: tokensUsed,
      remaining_quota: {
        tokens: updatedQuota.remainingTokens,
        generations: updatedQuota.remainingGenerations,
      },
    };
    
    return new Response(JSON.stringify(response), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
    
  } catch (error) {
    // Log error (implement proper logging)
    console.error('Generate flashcards error:', error);
    
    // Format and return error response
    const { status, body } = formatErrorResponse(error as Error);
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
```

---

### Step 7: Add Environment Variable
**File**: `.env.example` and local `.env`

Add OpenRouter API key configuration:

```bash
# OpenRouter API Configuration
OPENROUTER_API_KEY=your_openrouter_api_key_here
SITE_URL=http://localhost:4321
```

Update environment type definitions:

**File**: `src/env.d.ts`

```typescript
/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly OPENROUTER_API_KEY: string;
  readonly SITE_URL: string;
  // ... other env variables
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

---

### Step 8: Update Database Types (if needed)
**File**: `src/db/database.types.ts`

Ensure RPC function type is defined:

```typescript
// Check if increment_daily_usage is defined in Functions type
// If not present, add it manually or regenerate types from Supabase

export interface Database {
  public: {
    Functions: {
      increment_daily_usage: {
        Args: {
          p_user_id: string;
          p_token_count: number;
          p_generation_count: number;
        };
        Returns: void;
      };
      // ... other functions
    };
  };
}
```

---

### Step 9: Test API Endpoint Manually

Create test request:

```bash
# Test with curl
curl -X POST http://localhost:4321/api/flashcards/generate \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie" \
  -d '{
    "input_text": "PostgreSQL is a powerful, open source object-relational database system with over 35 years of active development that has earned it a strong reputation for reliability, feature robustness, and performance...",
    "language": "en",
    "count": 3,
    "available_tag_ids": ["uuid-of-programming-tag"]
  }'
```

Expected response (200 OK):

```json
{
  "batch_id": "generated-uuid",
  "cards": [
    {
      "front": "What is PostgreSQL?",
      "back": "A powerful, open source object-relational database system",
      "suggested_tags": [
        {
          "id": "uuid-of-programming-tag",
          "name": "programming"
        }
      ],
      "source": {
        "excerpt": "PostgreSQL is a powerful, open source object-relational database system",
        "offsets": {
          "start": 0,
          "end": 72
        }
      },
      "estimated_difficulty": 0.2
    }
  ],
  "tokens_used": 456,
  "remaining_quota": {
    "tokens": 99544,
    "generations": 49
  }
}
```

---

### Step 10: Document API Endpoint

**File**: Update API documentation (if exists) or create OpenAPI spec

Document the endpoint with:
- Request/response examples
- Error codes and meanings
- Usage limits and quotas
- Authentication requirements

---

### Step 11: Add Monitoring and Logging

Implement proper logging service:

**File**: `src/lib/services/logger.service.ts`

```typescript
interface LogContext {
  userId?: string;
  endpoint: string;
  [key: string]: any;
}

export class Logger {
  static info(message: string, context?: LogContext) {
    console.log(JSON.stringify({
      level: 'info',
      message,
      timestamp: new Date().toISOString(),
      ...context,
    }));
  }
  
  static error(message: string, error: Error, context?: LogContext) {
    console.error(JSON.stringify({
      level: 'error',
      message,
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack,
      },
      timestamp: new Date().toISOString(),
      ...context,
    }));
  }
  
  static warn(message: string, context?: LogContext) {
    console.warn(JSON.stringify({
      level: 'warn',
      message,
      timestamp: new Date().toISOString(),
      ...context,
    }));
  }
}
```

Update API route to use Logger:

```typescript
// In generate.ts
import { Logger } from '@/lib/services/logger.service';

// Log successful generation
Logger.info('Flashcards generated successfully', {
  userId: user.id,
  endpoint: '/api/flashcards/generate',
  count: cards.length,
  tokensUsed,
});

// Log errors
Logger.error('Failed to generate flashcards', error, {
  userId: user.id,
  endpoint: '/api/flashcards/generate',
});
```

---

### Step 12: Run Linter and Fix Issues

```bash
npm run lint
```

Fix any TypeScript errors, unused imports, or style issues.

---

## Summary

This implementation plan provides a comprehensive guide to implementing the POST /api/flashcards/generate endpoint. The plan follows best practices for:

- **Security**: Authentication, input validation, rate limiting
- **Performance**: Concurrent queries, caching strategies, timeouts
- **Error Handling**: Comprehensive error types and user-friendly messages
- **Code Organization**: Separation of concerns with services and validation layers
- **Type Safety**: Full TypeScript types and Zod validation
- **Monitoring**: Structured logging for debugging and analytics

The endpoint will enable AI-powered flashcard generation with proper quota enforcement and source tracking for anti-hallucination validation.
