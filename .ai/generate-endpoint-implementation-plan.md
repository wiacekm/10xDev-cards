# API Endpoint Implementation Plan: POST /api/flashcards/generate

## 1. Endpoint Overview

The POST /api/flashcards/generate endpoint is responsible for generating flashcard previews using AI from user-provided text. This is a core feature of the application that leverages OpenRouter.ai to create question-answer pairs with suggested tags and source metadata for anti-hallucination validation.

**Key characteristics:**
- Authenticated endpoint requiring valid user session
- Rate-limited by daily token and generation quotas
- Returns preview data only (does NOT persist to database)
- Includes source excerpts and offsets for anti-hallucination validation
- Tracks usage in user_daily_usage table
- Returns remaining quota information for UI feedback

## 2. Request Details

- **HTTP Method**: POST
- **URL Structure**: `/api/flashcards/generate`
- **Authentication**: Required (authenticated user session via Supabase "supabase.client.ts")
- **Content-Type**: `application/json`

### Required Parameters

All parameters are provided in the request body:

| Parameter | Type | Description | Validation Rules |
|-----------|------|-------------|------------------|
| `input_text` | string | Source text for flashcard generation | Non-empty, 10-50,000 characters |
| `language` | string | Target language for generation | Valid ISO 639-1 code (en, pl, etc.) |
| `count` | number | Number of flashcards to generate | Integer, 1-20 |
| `available_tag_ids` | string[] | Array of tag UUIDs AI can suggest | Valid UUIDs, must exist and be active |

### Optional Parameters

None.

### Example Request Body

```json
{
  "input_text": "The FSRS algorithm is a spaced repetition scheduling system...",
  "language": "en",
  "count": 5,
  "available_tag_ids": ["123e4567-e89b-12d3-a456-426614174000", "123e4567-e89b-12d3-a456-426614174001"]
}
```

## 3. Response Details

### Success Response (200 OK)

```json
{
  "batch_id": "uuid",
  "cards": [
    {
      "front": "What is the FSRS algorithm?",
      "back": "A spaced repetition scheduling system...",
      "suggested_tags": [
        {
          "id": "uuid1",
          "name": "programming"
        }
      ],
      "source": {
        "excerpt": "The FSRS algorithm is a spaced repetition...",
        "offsets": {
          "start": 0,
          "end": 85
        }
      },
      "estimated_difficulty": 0.3
    }
  ],
  "tokens_used": 2500,
  "remaining_quota": {
    "tokens": 47500,
    "generations": 44
  }
}
```

### Error Responses

**401 Unauthorized**
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  },
  "timestamp": "2026-01-27T12:00:00Z"
}
```

**400 Bad Request**
```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "Invalid request parameters",
    "details": {
      "input_text": "Text must be between 10 and 50,000 characters"
    }
  },
  "timestamp": "2026-01-27T12:00:00Z"
}
```

**422 Unprocessable Entity**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "available_tag_ids": "Tag abc123 does not exist or is not active"
    }
  },
  "timestamp": "2026-01-27T12:00:00Z"
}
```

**429 Too Many Requests**
```json
{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Daily generation limit exceeded",
    "details": {
      "reset_at": "2026-01-28T00:00:00Z",
      "current_usage": {
        "tokens": 100000,
        "generations": 50
      }
    }
  },
  "timestamp": "2026-01-27T12:00:00Z"
}
```

**500 Internal Server Error**
```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred"
  },
  "timestamp": "2026-01-27T12:00:00Z"
}
```

**503 Service Unavailable**
```json
{
  "error": {
    "code": "SERVICE_UNAVAILABLE",
    "message": "AI service temporarily unavailable"
  },
  "timestamp": "2026-01-27T12:00:00Z"
}
```

## 4. Type Definitions Used

### Input Types
- `GenerateFlashcardsCommand`: Request body structure
  - `input_text: string`
  - `language: string`
  - `count: number`
  - `available_tag_ids: string[]`

### Output Types
- `GenerateFlashcardsResponseDTO`: Main response structure
  - `batch_id: string`
  - `cards: GeneratedCardDTO[]`
  - `tokens_used: number`
  - `remaining_quota: RemainingQuotaDTO`

- `GeneratedCardDTO`: Individual card preview
  - `front: string`
  - `back: string`
  - `suggested_tags: TagReference[]`
  - `source: SourceMetadata`
  - `estimated_difficulty: number`

- `TagReference`: Minimal tag information
  - `id: string`
  - `name: string`

- `SourceMetadata`: Anti-hallucination metadata
  - `excerpt: string`
  - `offsets: { start: number, end: number }`

- `RemainingQuotaDTO`: Quota information
  - `tokens: number`
  - `generations: number`

### Error Types
- `ErrorResponse`: Standard error structure
- `RateLimitErrorDTO`: Rate limit specific error

## 5. Data Flow

### High-Level Flow

```
1. Request arrives at endpoint
   ↓
2. Authenticate user (middleware)
   ↓
3. Validate request body (Zod schema)
   ↓
4. Check user daily limits (usage service)
   ↓
5. Validate tag IDs exist and are active (database query)
   ↓
6. Generate batch_id (UUID)
   ↓
7. Call AI service to generate flashcards (OpenRouter.ai)
   ↓
8. Parse AI response and structure data
   ↓
9. Calculate tokens used
   ↓
10. Update user_daily_usage table (increment)
   ↓
11. Fetch updated remaining quota
   ↓
12. Return response with batch_id, cards, and quota
```

### Detailed Component Interactions

**1. Authentication Layer**
- Astro middleware validates session via `context.locals.supabase`
- Extract user ID from `auth.uid()`
- Attach user info to request context

**2. Input Validation Layer**
- Zod schema validates structure and types
- Custom validators check business rules
- Tag existence verified via Supabase query with RLS

**3. Quota Check Layer**
- Query `user_daily_usage` for current date
- Fetch system limits from `system_settings`
- Compare current usage vs limits
- Return 429 if exceeded

**4. AI Generation Layer**
- Format prompt with input text, language, count
- Include available tags in prompt context
- Call OpenRouter.ai API with appropriate model
- Parse structured JSON response
- Validate response structure

**5. Usage Tracking Layer**
- Calculate actual tokens used from AI response
- Call `increment_daily_usage()` database function
- Pass user_id, token_count, and generation_count
- Function handles upsert with conflict resolution

**6. Response Assembly Layer**
- Map AI response to DTOs
- Fetch updated quota information
- Generate final response object

## 6. Security Considerations

### Authentication & Authorization
- **User Authentication**: Required via Supabase session (JWT)
- **Session Validation**: Validate on every request via middleware
- **No Admin Check**: Regular authenticated users can access this endpoint
- **User Isolation**: RLS policies ensure users can only see their own data

### Input Validation & Sanitization
- **Strict Type Validation**: Use Zod schemas for runtime validation
- **Length Limits**: Enforce min/max character limits on input_text (10-50,000 chars)
- **Count Limits**: Restrict generation count (1-20 cards per request)
- **UUID Validation**: Validate all tag_ids are proper UUID v4 format
- **Tag Verification**: Verify tags exist and are active in database
- **Injection Prevention**: Sanitize input_text to prevent prompt injection

### Rate Limiting & Abuse Prevention
- **Daily Token Limit**: Default 100,000 tokens per user per day (configurable)
- **Daily Generation Limit**: Default 50 generations per user per day (configurable)
- **Database-Level Tracking**: Use `user_daily_usage` table with RLS
- **Atomic Updates**: Use SECURITY DEFINER function for safe increments
- **Reset Schedule**: Limits reset daily at UTC midnight

### API Key Security
- **Environment Variables**: Store OpenRouter.ai API key in `import.meta.env`
- **Server-Side Only**: Never expose API keys to client
- **Key Rotation**: Support for key rotation without code changes
- **Fallback Handling**: Graceful degradation if API key invalid

### Data Privacy
- **No Logging of Input**: Don't log full input_text (may contain sensitive data)
- **Ephemeral Processing**: Generated cards not stored until user confirms
- **User Data Isolation**: batch_id prevents cross-user data leakage

### Prompt Injection Prevention
- **Input Sanitization**: Remove or escape potential prompt manipulation attempts
- **Structured Output**: Use JSON mode to enforce output format
- **System Prompt Separation**: Keep system instructions separate from user input
- **Validation of AI Output**: Verify AI responses match expected schema

## 7. Error Handling

### Error Scenarios and Responses

| Scenario | HTTP Code | Error Code | Handling Strategy |
|----------|-----------|------------|-------------------|
| No authentication token | 401 | UNAUTHORIZED | Return early from middleware |
| Invalid/expired session | 401 | UNAUTHORIZED | Validate session, redirect to login |
| Missing required fields | 400 | INVALID_REQUEST | Zod validation, return field errors |
| Invalid data types | 400 | INVALID_REQUEST | Zod validation, return type errors |
| Text too short (<10 chars) | 422 | VALIDATION_ERROR | Custom validator, return min length error |
| Text too long (>50k chars) | 422 | VALIDATION_ERROR | Custom validator, return max length error |
| Count out of range | 422 | VALIDATION_ERROR | Custom validator, return range error |
| Invalid language code | 422 | VALIDATION_ERROR | Check against whitelist |
| Tag ID not found | 422 | VALIDATION_ERROR | Database query, return missing tag error |
| Tag ID not active | 422 | VALIDATION_ERROR | Database query, return inactive tag error |
| Daily token limit exceeded | 429 | RATE_LIMIT_EXCEEDED | Check before processing, include reset time |
| Daily generation limit exceeded | 429 | RATE_LIMIT_EXCEEDED | Check before processing, include reset time |
| OpenRouter.ai API error | 503 | SERVICE_UNAVAILABLE | Catch API errors, log, return generic message |
| OpenRouter.ai timeout | 503 | SERVICE_UNAVAILABLE | Set timeout (30s), handle timeout gracefully |
| Invalid API key | 500 | INTERNAL_ERROR | Log error securely, return generic message |
| Database connection error | 500 | INTERNAL_ERROR | Catch Supabase errors, log, return generic |
| Unexpected server error | 500 | INTERNAL_ERROR | Global error handler, log stack trace |

### Error Response Structure

All errors follow the `ErrorResponse` type:

```typescript
{
  error: {
    code: string,           // Machine-readable error code
    message: string,        // Human-readable message
    details?: object        // Optional additional context
  },
  timestamp: string         // ISO 8601 timestamp
}
```

### Error Logging Strategy

1. **Client Errors (4xx)**: Log minimal info (endpoint, user_id, error_code)
2. **Server Errors (5xx)**: Log full context (stack trace, request details, environment)
3. **Security Events**: Log authentication failures, rate limit hits
4. **AI Service Errors**: Log API responses, token counts, latency
5. **Never Log**: API keys, full input_text (may contain sensitive data), user passwords

### Graceful Degradation

- If system_settings unavailable, use hardcoded default limits
- If usage tracking fails, allow request but log error
- If AI service fails, return 503 with retry-after header
- If tag validation fails, still allow generation (warn in logs)

## 8. Performance Considerations

### Potential Bottlenecks

1. **AI API Latency**
   - OpenRouter.ai calls can take 5-30 seconds
   - Variability depends on model, text length, card count
   - Network latency to external service

2. **Database Queries**
   - Tag validation requires N queries (one per tag_id)
   - Usage lookup requires date-based query
   - Usage increment requires atomic update

3. **Text Processing**
   - Large input_text (50k chars) increases AI processing time
   - Token counting requires text parsing
   - Response parsing and validation overhead

4. **Concurrent Requests**
   - Multiple users generating simultaneously
   - Database connection pool limits
   - AI service rate limits (provider-side)

### Optimization Strategies

**1. Database Optimization**
- **Batch Tag Queries**: Query all tag_ids in single SELECT with IN clause
- **Index Usage**: Ensure idx_card_tags_tag index exists for fast lookups
- **Connection Pooling**: Use Supabase connection pooling (configured by default)
- **RPC Function**: Use `increment_daily_usage()` SECURITY DEFINER function for atomic updates

**2. AI API Optimization**
- **Request Timeout**: Set 45-second timeout for AI requests
- **Streaming Response**: Consider streaming for better perceived performance (future)
- **Model Selection**: Use cost-effective model (e.g., GPT-4o-mini vs GPT-4)
- **Prompt Optimization**: Keep system prompt concise, use structured output mode
- **Retry Logic**: Implement exponential backoff for transient failures

**3. Caching Strategy**
- **System Settings Cache**: Cache daily limits for 1 hour (low frequency of change)
- **Tag Data Cache**: Cache active tags for 10 minutes (admin changes infrequent)
- **No User Data Cache**: Don't cache usage data (must be real-time accurate)

**4. Request Processing**
- **Early Validation**: Check quotas before calling expensive AI service
- **Parallel Operations**: Fetch tags and usage data in parallel
- **Lazy Loading**: Only fetch tag details if needed for response
- **Response Compression**: Enable gzip compression for large responses

**5. Monitoring & Alerting**
- **Response Time Tracking**: Log AI API latency percentiles (p50, p95, p99)
- **Token Usage Monitoring**: Track daily token consumption trends
- **Error Rate Monitoring**: Alert on elevated error rates (>5%)
- **Quota Exhaustion Alerts**: Notify admins when users frequently hit limits

## 9. Implementation Steps

### Step 1: Set Up Project Structure
- Create `src/lib/services/ai-generation.service.ts`
- Create `src/lib/services/usage-tracking.service.ts`
- Create `src/lib/utils/validation.ts` (for custom validators)
- Create `src/lib/utils/error-handlers.ts` (for error factory functions)

### Step 2: Define Zod Validation Schema
- Create validation schema for `GenerateFlashcardsCommand`
- Define custom validators for:
  - Text length (10-50,000 characters)
  - Count range (1-20)
  - Language code (whitelist: 'en', 'pl', etc.)
  - UUID format for tag_ids
- Export schema as `generateFlashcardsSchema`

### Step 3: Create Usage Tracking Service
- Implement `checkUserLimits(userId: string, supabase: SupabaseClient)` function
  - Query user_daily_usage for current date
  - Fetch system limits from system_settings
  - Return boolean + remaining quota
- Implement `incrementUsage(userId: string, tokensUsed: number, supabase: SupabaseClient)` function
  - Call `increment_daily_usage()` RPC function
  - Handle errors gracefully
  - Return updated usage data
- Implement `getRemainingQuota(userId: string, supabase: SupabaseClient)` function
  - Calculate remaining tokens and generations
  - Return `RemainingQuotaDTO`

### Step 4: Create AI Generation Service
- Implement `generateFlashcards(params)` function with parameters:
  - `inputText: string`
  - `language: string`
  - `count: number`
  - `availableTags: TagReference[]`
- Build structured prompt for AI model
- Configure OpenRouter.ai API call:
  - Model: GPT-4o-mini or equivalent
  - Temperature: 0.7
  - Response format: JSON
  - Max tokens: calculated based on count
- Parse AI response into `GeneratedCardDTO[]`
- Validate response structure
- Handle API errors with proper error codes
- Return structured data + token count

### Step 5: Create Endpoint Handler
- Create `src/pages/api/flashcards/generate.ts`
- Add `export const prerender = false` for SSR
- Implement `POST` handler function:

```typescript
export async function POST(context: APIContext) {
  // 1. Extract user from context
  // 2. Parse and validate request body
  // 3. Check daily limits
  // 4. Validate tag_ids exist and are active
  // 5. Generate batch_id
  // 6. Call AI generation service
  // 7. Increment usage tracking
  // 8. Get remaining quota
  // 9. Return response
}
```

### Step 6: Implement Authentication Check
- Extract user from `context.locals.supabase`
- Use `const { data: { user }, error } = await supabase.auth.getUser()`
- Return 401 if user is null
- Continue with user.id for subsequent operations

### Step 7: Implement Request Validation
- Parse request body: `const body = await context.request.json()`
- Validate with Zod: `const validated = generateFlashcardsSchema.parse(body)`
- Catch ZodError and return 400 with validation details
- Extract validated fields for processing

### Step 8: Implement Tag Validation
- Query tags table with tag_ids from request:
  ```typescript
  const { data: tags, error } = await supabase
    .from('tags')
    .select('id, name, is_active')
    .in('id', available_tag_ids)
  ```
- Check if all tag_ids were found
- Check if all tags are active
- Return 422 if validation fails with details
- Store tags for AI context

### Step 9: Implement Quota Check
- Call `checkUserLimits(user.id, supabase)`
- If token limit exceeded, return 429 with reset_at and current usage
- If generation limit exceeded, return 429 with reset_at and current usage
- Continue processing if within limits

### Step 10: Implement AI Generation Call
- Generate batch_id: `crypto.randomUUID()`
- Call `generateFlashcards()` service with validated inputs
- Wrap in try-catch for error handling
- Handle timeout errors (30-second timeout)
- Handle API errors (503 for service issues)
- Parse response and validate structure
- Return 500 if unexpected format

### Step 11: Implement Usage Tracking Update
- Extract tokens_used from AI response
- Call `incrementUsage(user.id, tokens_used, supabase)`
- Pass generation_count = 1
- Log error if increment fails but continue (don't block response)

### Step 12: Implement Response Assembly
- Fetch remaining quota: `getRemainingQuota(user.id, supabase)`
- Map AI response to `GeneratedCardDTO[]`
- Construct `GenerateFlashcardsResponseDTO`:
  - batch_id
  - cards (mapped from AI response)
  - tokens_used
  - remaining_quota
- Return Response with status 200 and JSON body

### Step 13: Implement Error Handling
- Create error factory functions in `error-handlers.ts`:
  - `createErrorResponse(code, message, details?)`
  - `createRateLimitError(resetAt, currentUsage)`
- Wrap main handler in try-catch
- Map errors to appropriate HTTP codes:
  - ZodError → 400
  - ValidationError → 422
  - RateLimitError → 429
  - ServiceError → 503
  - Default → 500
- Always include timestamp in error responses
- Log errors appropriately based on severity

### Step 14: Add Environment Variables
- Add to `.env` file:
  - `OPENROUTER_API_KEY=your_key_here`
  - `OPENROUTER_API_URL=https://openrouter.ai/api/v1`
  - `AI_MODEL=openai/gpt-4o-mini` (or preferred model)
- Update `src/env.d.ts` with type definitions
- Validate environment variables on startup

### Step 15: Create Unit Tests
- Test validation schema with valid/invalid inputs
- Test usage tracking service functions
- Test AI service with mocked API responses
- Test error handling scenarios
- Test quota enforcement logic

### Step 16: Create Integration Tests
- Test full endpoint flow with test database
- Test authentication failures
- Test rate limiting behavior
- Test concurrent request handling
- Test AI service failure scenarios

### Step 17: Add Logging and Monitoring
- Add structured logging:
  - Request start (user_id, text_length, count)
  - Quota check results
  - AI API call (latency, tokens_used, model)
  - Usage increment results
  - Response sent (status_code, response_size)
- Add error logging with context
- Add performance metrics tracking

### Step 18: Documentation
- Update API documentation with examples
- Document error codes and handling
- Document rate limits and quota system
- Add code comments for complex logic
- Create troubleshooting guide

### Step 19: Security Review
- Review input validation completeness
- Verify no sensitive data in logs
- Check API key is not exposed
- Verify RLS policies are working
- Test prompt injection scenarios
- Review error messages (no sensitive info leaked)


## 10. Additional Considerations

### Future Enhancements
- **Streaming Response**: Implement streaming for real-time card generation feedback
- **Multi-Model Support**: Allow users to select AI model
- **Batch Processing**: Queue large generation requests for background processing
- **Caching**: Cache frequently generated card patterns
- **A/B Testing**: Test different prompts for quality improvement

### Maintenance
- **Model Updates**: Plan for switching AI models as better options emerge
- **Prompt Refinement**: Iterate on system prompt based on output quality
- **Quota Adjustments**: Monitor usage patterns and adjust limits
- **Cost Monitoring**: Track AI API costs per user/day
- **Performance Tuning**: Regularly review and optimize slow queries

### Compliance
- **Data Retention**: Define policy for ephemeral generation data
- **User Privacy**: Ensure GDPR compliance for text processing
- **Terms of Service**: Update TOS to cover AI-generated content
- **Attribution**: Handle attribution requirements for AI-generated content
