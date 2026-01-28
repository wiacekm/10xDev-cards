# API Endpoint Implementation Plan: GET /api/flashcards/:id

<analysis>

## Summary of API Specification

This endpoint retrieves a single flashcard by its unique ID with complete details including:
- Basic flashcard information (front, back, metadata)
- Related tags and decks
- FSRS learning state (stability, difficulty, reps, lapses, due date)
- Source metadata for AI-generated cards
- Backup availability status
- Audit timestamps

The endpoint requires authentication and enforces ownership verification through RLS policies.

## Required and Optional Parameters

**Required:**
- `id` (path parameter) - UUID of the flashcard to retrieve

**Optional:**
- None

## DTO and Command Models

**Response DTO:**
- `FlashcardDetailDTO` - Main response object containing full flashcard details

**Nested DTOs:**
- `TagReference[]` - Array of minimal tag references (id, name)
- `DeckReference[]` - Array of minimal deck references (id, name)
- `SourceMetadata | null` - Optional AI generation metadata with excerpt and offsets

**Database Types:**
- `FlashcardRow` - Database entity type
- `CardState` - FSRS state enum (new, learning, review, relearning)

## Service Logic Extraction

**FlashcardService** (new service to be created at `src/lib/services/flashcard.service.ts`):
- `getFlashcardById(userId: string, flashcardId: string): Promise<FlashcardDetailDTO | null>`
  - Fetch flashcard from database with user ownership verification
  - Join with card_tags and tags tables to get tag references
  - Join with card_decks and decks tables to get deck references
  - Check flashcard_backups table for backup existence
  - Transform database row to FlashcardDetailDTO format
  - Return null if not found or doesn't belong to user

## Input Validation Strategy

**Validation using Zod:**
- Path parameter `id` must be a valid UUID v4 format
- Authentication verification through Astro middleware
- User ownership enforced by RLS policies at database level
- Additional service-layer check for explicit 404 handling

**Validation Schema:**
```typescript
const PathParamsSchema = z.object({
  id: z.string().uuid('Invalid flashcard ID format')
});
```

## Error Logging

No error logging to dedicated error table required for this read-only endpoint. Standard application logging will suffice for debugging purposes.

## Security Considerations

**Authentication:**
- Middleware verifies valid Supabase session
- Reject unauthenticated requests with 401 status

**Authorization:**
- RLS policies on flashcards table ensure `user_id = auth.uid()`
- Service layer performs ownership verification
- UUID validation prevents injection attacks

**Data Exposure:**
- Only user's own flashcards are accessible
- Tags are globally readable (by design)
- Decks are user-scoped through RLS
- No sensitive data exposure risk

## Error Scenarios and Status Codes

1. **401 Unauthorized**
   - User is not authenticated
   - Session is expired or invalid
   - Missing authorization header

2. **404 Not Found**
   - Flashcard ID does not exist
   - Flashcard exists but belongs to different user
   - Invalid UUID format (could also be 400)

3. **400 Bad Request**
   - Malformed UUID format in path parameter
   - Invalid request structure

4. **500 Internal Server Error**
   - Database connection failure
   - Unexpected query errors
   - Service layer exceptions

</analysis>

---

## 1. Endpoint Overview

**Purpose:** Retrieve a single flashcard by its unique identifier with complete details including FSRS learning state, associated tags and decks, source metadata, and backup status.

**Endpoint:** `GET /api/flashcards/:id`

**Authentication:** Required - User must be authenticated via Supabase session

**Authorization:** User can only access their own flashcards (enforced by RLS policies and service layer)

**Use Cases:**
- Display flashcard details in the application UI
- Retrieve full card information for editing
- Check FSRS learning progress for a specific card
- Verify backup availability before modifications

---

## 2. Request Details

**HTTP Method:** GET

**URL Structure:** `/api/flashcards/:id`
- `:id` - UUID v4 identifier of the flashcard

**Path Parameters:**
- **Required:**
  - `id` (string, UUID v4) - The unique identifier of the flashcard to retrieve

**Query Parameters:**
- None

**Request Headers:**
- `Cookie` - Contains Supabase session cookie (managed by Supabase auth)
- Standard headers set by browser/client

**Request Body:**
- None (GET request)

---

## 3. Response Details

**Success Response (200 OK):**

```typescript
{
  id: string;                           // UUID
  front: string;                        // Markdown content
  back: string;                         // Markdown content
  tags: TagReference[];                 // Array of { id, name }
  decks: DeckReference[];               // Array of { id, name }
  source_metadata: SourceMetadata | null; // { excerpt, offsets: { start, end } }
  generation_batch_id: string | null;   // UUID if AI-generated
  state: CardState;                     // 'new' | 'learning' | 'review' | 'relearning'
  stability: number;                    // FSRS parameter (>= 0)
  difficulty: number;                   // FSRS parameter (>= 0)
  reps: number;                         // Number of repetitions (>= 0)
  lapses: number;                       // Number of lapses (>= 0)
  due: string | null;                   // ISO 8601 timestamp
  last_review: string | null;           // ISO 8601 timestamp
  is_archived: boolean;                 // Soft delete flag
  has_backup: boolean;                  // Rollback availability
  created_at: string;                   // ISO 8601 timestamp
  updated_at: string;                   // ISO 8601 timestamp
}
```

**Error Responses:**

**400 Bad Request:**
```typescript
{
  error: {
    code: "VALIDATION_ERROR",
    message: "Invalid flashcard ID format",
    details: {
      field: "id",
      issue: "Must be a valid UUID"
    }
  },
  timestamp: "2026-01-28T10:00:00Z"
}
```

**401 Unauthorized:**
```typescript
{
  error: {
    code: "UNAUTHORIZED",
    message: "Authentication required"
  },
  timestamp: "2026-01-28T10:00:00Z"
}
```

**404 Not Found:**
```typescript
{
  error: {
    code: "FLASHCARD_NOT_FOUND",
    message: "Flashcard not found or you do not have permission to access it"
  },
  timestamp: "2026-01-28T10:00:00Z"
}
```

**500 Internal Server Error:**
```typescript
{
  error: {
    code: "INTERNAL_ERROR",
    message: "An unexpected error occurred while retrieving the flashcard"
  },
  timestamp: "2026-01-28T10:00:00Z"
}
```

---

## 4. Types Used

### DTOs (Data Transfer Objects)

**FlashcardDetailDTO** (from `src/types.ts`):
```typescript
interface FlashcardDetailDTO {
  id: string;
  front: string;
  back: string;
  tags: TagReference[];
  decks: DeckReference[];
  source_metadata: SourceMetadata | null;
  generation_batch_id: string | null;
  state: CardState;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  due: string | null;
  last_review: string | null;
  is_archived: boolean;
  has_backup: boolean;
  created_at: string;
  updated_at: string;
}
```

**TagReference** (nested):
```typescript
interface TagReference {
  id: string;
  name: string;
}
```

**DeckReference** (nested):
```typescript
interface DeckReference {
  id: string;
  name: string;
}
```

**SourceMetadata** (nested, optional):
```typescript
interface SourceMetadata {
  excerpt: string;
  offsets: {
    start: number;
    end: number;
  };
}
```

### Database Types

**FlashcardRow** (from `src/db/database.types.ts`):
- Database entity representing the flashcards table row

### Enums

**CardState**:
- `'new'` - Card never reviewed
- `'learning'` - Card in learning phase
- `'review'` - Card in review phase
- `'relearning'` - Card being relearned after lapse

### Validation Schemas

**PathParamsSchema** (Zod):
```typescript
const PathParamsSchema = z.object({
  id: z.string().uuid('Invalid flashcard ID format')
});
```

---

## 5. Data Flow

### High-Level Flow

1. **Request Reception**
   - Astro endpoint receives GET request at `/api/flashcards/:id`
   - Extract `id` from path parameters

2. **Authentication Check**
   - Astro middleware verifies Supabase session
   - Extract user ID from `context.locals.supabase.auth.getUser()`
   - Return 401 if not authenticated

3. **Input Validation**
   - Validate `id` parameter using Zod schema
   - Ensure UUID v4 format
   - Return 400 if validation fails

4. **Service Layer Invocation**
   - Call `FlashcardService.getFlashcardById(userId, flashcardId)`
   - Service fetches flashcard with related data

5. **Database Queries**
   - Query flashcards table with ownership filter
   - Join with card_tags → tags for tag references
   - Join with card_decks → decks for deck references
   - Check flashcard_backups for backup existence
   - RLS policies automatically enforce user ownership

6. **Data Transformation**
   - Transform database rows to DTO format
   - Convert timestamps to ISO 8601 strings
   - Map JSONB fields to typed objects
   - Set `has_backup` based on backup query result

7. **Response Construction**
   - Return 404 if flashcard not found
   - Return 200 with FlashcardDetailDTO if successful
   - Return 500 if unexpected error occurs

### Detailed Service Layer Flow

**FlashcardService.getFlashcardById():**

```typescript
async function getFlashcardById(
  supabase: SupabaseClient,
  userId: string,
  flashcardId: string
): Promise<FlashcardDetailDTO | null> {
  
  // Step 1: Fetch flashcard with ownership verification
  const { data: flashcard, error: flashcardError } = await supabase
    .from('flashcards')
    .select('*')
    .eq('id', flashcardId)
    .eq('user_id', userId)
    .single();
  
  if (flashcardError || !flashcard) {
    return null; // Not found or doesn't belong to user
  }
  
  // Step 2: Fetch associated tags
  const { data: cardTags } = await supabase
    .from('card_tags')
    .select('tag_id, tags(id, name)')
    .eq('card_id', flashcardId);
  
  // Step 3: Fetch associated decks
  const { data: cardDecks } = await supabase
    .from('card_decks')
    .select('deck_id, decks(id, name)')
    .eq('card_id', flashcardId);
  
  // Step 4: Check backup existence
  const { data: backup } = await supabase
    .from('flashcard_backups')
    .select('flashcard_id')
    .eq('flashcard_id', flashcardId)
    .gte('valid_until', new Date().toISOString())
    .single();
  
  // Step 5: Transform to DTO
  return {
    id: flashcard.id,
    front: flashcard.front,
    back: flashcard.back,
    tags: (cardTags || []).map(ct => ({
      id: ct.tags.id,
      name: ct.tags.name
    })),
    decks: (cardDecks || []).map(cd => ({
      id: cd.decks.id,
      name: cd.decks.name
    })),
    source_metadata: flashcard.source_metadata,
    generation_batch_id: flashcard.generation_batch_id,
    state: flashcard.state,
    stability: flashcard.stability,
    difficulty: flashcard.difficulty,
    reps: flashcard.reps,
    lapses: flashcard.lapses,
    due: flashcard.due,
    last_review: flashcard.last_review,
    is_archived: flashcard.is_archived,
    has_backup: !!backup,
    created_at: flashcard.created_at,
    updated_at: flashcard.updated_at
  };
}
```

### Database Interactions

**Primary Query:**
```sql
SELECT * FROM flashcards 
WHERE id = $1 AND user_id = $2
LIMIT 1;
```

**Tags Join Query:**
```sql
SELECT ct.card_id, t.id, t.name
FROM card_tags ct
INNER JOIN tags t ON ct.tag_id = t.id
WHERE ct.card_id = $1;
```

**Decks Join Query:**
```sql
SELECT cd.card_id, d.id, d.name
FROM card_decks cd
INNER JOIN decks d ON cd.deck_id = d.id
WHERE cd.card_id = $1 AND d.user_id = $2;
```

**Backup Check Query:**
```sql
SELECT flashcard_id FROM flashcard_backups
WHERE flashcard_id = $1 
  AND valid_until >= NOW()
LIMIT 1;
```

### RLS Policy Enforcement

The flashcards RLS policy automatically filters results:
```sql
CREATE POLICY "flashcards_select_authenticated" ON flashcards
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());
```

This ensures that even if user_id check is missed in application code, unauthorized access is prevented at database level.

---

## 6. Security Considerations

### Authentication

**Mechanism:**
- Supabase session-based authentication
- Session cookie verified by middleware
- User identity extracted from JWT token

**Implementation:**
- Middleware intercepts all API requests
- Calls `supabase.auth.getUser()` to verify session
- Attaches user object to `context.locals`
- Returns 401 if authentication fails

**Session Validation:**
```typescript
const { data: { user }, error } = await context.locals.supabase.auth.getUser();
if (error || !user) {
  return new Response(JSON.stringify({
    error: {
      code: 'UNAUTHORIZED',
      message: 'Authentication required'
    },
    timestamp: new Date().toISOString()
  }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' }
  });
}
```

### Authorization

**Ownership Verification:**
- RLS policies enforce `user_id = auth.uid()` at database level
- Service layer explicitly checks user_id match
- Double-layer protection prevents unauthorized access

**RLS Policy:**
```sql
-- Automatically applied by Supabase
flashcards.user_id = auth.uid()
```

**Service Layer Check:**
```typescript
.eq('user_id', userId)
```

### Input Validation

**UUID Validation:**
- Prevents SQL injection through malformed IDs
- Zod schema ensures valid UUID v4 format
- Rejects requests with invalid format before database query

**Validation Logic:**
```typescript
try {
  const { id } = PathParamsSchema.parse({ id: params.id });
} catch (error) {
  return new Response(JSON.stringify({
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Invalid flashcard ID format',
      details: error.errors
    },
    timestamp: new Date().toISOString()
  }), {
    status: 400,
    headers: { 'Content-Type': 'application/json' }
  });
}
```

### Data Protection

**No Sensitive Data Exposure:**
- Flashcard content is user-owned data, safe to return
- Tags are globally readable by design
- Decks are filtered by user ownership
- FSRS parameters are non-sensitive learning data

**Privacy Considerations:**
- User cannot access other users' flashcards
- RLS ensures complete data isolation
- No cross-user data leakage possible

### Rate Limiting

**Not Required for Read Operations:**
- GET endpoints have lower abuse risk
- Rate limiting is primarily for AI generation endpoints
- Can be added later if abuse is detected

---

## 7. Error Handling

### Error Types and Remediation

**1. Authentication Errors (401)**

**Scenario:** User is not authenticated or session expired

**Detection:**
```typescript
const { data: { user }, error } = await context.locals.supabase.auth.getUser();
if (error || !user) {
  // Handle authentication error
}
```

**Response:**
```typescript
{
  status: 401,
  body: {
    error: {
      code: 'UNAUTHORIZED',
      message: 'Authentication required'
    },
    timestamp: new Date().toISOString()
  }
}
```

**Client Remediation:**
- Redirect to login page
- Refresh authentication token
- Prompt user to re-authenticate

---

**2. Validation Errors (400)**

**Scenario:** Invalid UUID format in path parameter

**Detection:**
```typescript
try {
  PathParamsSchema.parse({ id: params.id });
} catch (error) {
  // Handle validation error
}
```

**Response:**
```typescript
{
  status: 400,
  body: {
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Invalid flashcard ID format',
      details: {
        field: 'id',
        issue: 'Must be a valid UUID'
      }
    },
    timestamp: new Date().toISOString()
  }
}
```

**Client Remediation:**
- Display validation error to user
- Check request parameters
- Ensure UUID format is correct

---

**3. Not Found Errors (404)**

**Scenario:** Flashcard doesn't exist or belongs to different user

**Detection:**
```typescript
const flashcard = await FlashcardService.getFlashcardById(supabase, userId, flashcardId);
if (!flashcard) {
  // Handle not found
}
```

**Response:**
```typescript
{
  status: 404,
  body: {
    error: {
      code: 'FLASHCARD_NOT_FOUND',
      message: 'Flashcard not found or you do not have permission to access it'
    },
    timestamp: new Date().toISOString()
  }
}
```

**Client Remediation:**
- Display "not found" message
- Redirect to flashcard list
- Remove deleted flashcard from local state

**Note:** Response message intentionally vague to prevent user enumeration attacks (attacker shouldn't know if flashcard exists but belongs to someone else).

---

**4. Database Errors (500)**

**Scenario:** Database connection failure or query error

**Detection:**
```typescript
try {
  const flashcard = await FlashcardService.getFlashcardById(supabase, userId, flashcardId);
} catch (error) {
  // Handle database error
  console.error('Database error:', error);
}
```

**Response:**
```typescript
{
  status: 500,
  body: {
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred while retrieving the flashcard'
    },
    timestamp: new Date().toISOString()
  }
}
```

**Client Remediation:**
- Display generic error message
- Retry request after delay
- Log error for debugging

**Server Remediation:**
- Log detailed error with stack trace
- Monitor error frequency
- Alert if database connection issues detected

---

**5. Unexpected Errors (500)**

**Scenario:** Unhandled exceptions in service layer

**Detection:**
```typescript
try {
  // Endpoint logic
} catch (error) {
  console.error('Unexpected error in GET /api/flashcards/:id:', error);
  // Handle unexpected error
}
```

**Response:**
```typescript
{
  status: 500,
  body: {
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred'
    },
    timestamp: new Date().toISOString()
  }
}
```

**Remediation:**
- Log error details for debugging
- Return generic error to prevent information leakage
- Fix root cause based on logs

---

### Error Response Format (Standardized)

All errors follow the `ErrorResponse` type from `src/types.ts`:

```typescript
interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
  };
  timestamp: string; // ISO 8601
}
```

**HTTP Status Code Guidelines:**
- `400` - Client error (invalid input)
- `401` - Authentication required
- `403` - Forbidden (not used in this endpoint)
- `404` - Resource not found
- `500` - Server error

---

## 8. Performance Considerations

### Potential Bottlenecks

**1. Multiple Database Queries**

**Issue:** Endpoint makes 4 separate queries:
- Flashcard fetch
- Tags join
- Decks join
- Backup check

**Impact:** 
- High latency for single flashcard retrieval
- Increased database load
- Network round-trip overhead

**Optimization Strategy:**
- Use Supabase's nested select with joins
- Fetch all related data in single query
- Leverage PostgreSQL's JOIN performance

**Optimized Query:**
```typescript
const { data, error } = await supabase
  .from('flashcards')
  .select(`
    *,
    card_tags(
      tags(id, name)
    ),
    card_decks(
      decks(id, name)
    ),
    flashcard_backups(flashcard_id)
  `)
  .eq('id', flashcardId)
  .eq('user_id', userId)
  .single();
```

**Expected Improvement:** 4 queries → 1 query (4x latency reduction)

---

**2. Backup Expiration Check**

**Issue:** Checking `valid_until >= NOW()` adds computation

**Impact:** Minimal - single row lookup with index

**Optimization:**
- Ensure index exists on `flashcard_backups.valid_until`
- Partial index for non-expired backups (already in schema)
- No further optimization needed

**Index (from db-plan.md):**
```sql
CREATE INDEX idx_flashcard_backups_valid_until 
ON flashcard_backups(valid_until) 
WHERE valid_until < NOW();
```

---

**3. Large JSONB Fields**

**Issue:** `source_metadata` can be large for AI-generated cards

**Impact:** 
- Increased response payload size
- Slower serialization
- Higher bandwidth usage

**Mitigation:**
- JSONB compression at PostgreSQL level (automatic)
- Consider pagination for list endpoints (not applicable here)
- No optimization needed for single-card retrieval

---

**4. RLS Policy Overhead**

**Issue:** RLS policy checks on every query

**Impact:** 
- Minimal - simple equality check with indexed column
- Necessary security trade-off

**Optimization:**
- Ensure index on `flashcards.user_id` (already exists)
- RLS overhead is negligible with proper indexing

**Index (from db-plan.md):**
```sql
CREATE INDEX idx_flashcards_user_archived 
ON flashcards(user_id, is_archived, created_at DESC);
```

---

### Optimization Strategies

**1. Query Optimization**

**Strategy:** Combine multiple queries into single nested select

**Implementation:**
```typescript
// Before: 4 separate queries
const flashcard = await fetchFlashcard();
const tags = await fetchTags();
const decks = await fetchDecks();
const backup = await checkBackup();

// After: 1 combined query
const { data } = await supabase
  .from('flashcards')
  .select(`
    *,
    card_tags!inner(tags!inner(id, name)),
    card_decks!inner(decks!inner(id, name)),
    flashcard_backups(flashcard_id)
  `)
  .eq('id', flashcardId)
  .single();
```

**Impact:** Significantly reduced latency

---

**2. Response Caching**

**Strategy:** Cache flashcard details at application level

**Implementation Considerations:**
- Cache invalidation on flashcard update
- Short TTL (e.g., 60 seconds) for frequently accessed cards
- Not critical for MVP, can be added later

**Cache Key:**
```typescript
const cacheKey = `flashcard:${userId}:${flashcardId}`;
```

---

**3. Database Connection Pooling**

**Strategy:** Reuse Supabase client connections

**Implementation:**
- Use singleton Supabase client (already in `src/db/supabase.client.ts`)
- Supabase handles connection pooling automatically
- No additional configuration needed

---

**4. Index Verification**

**Checklist:** Ensure these indexes exist (from db-plan.md):
- ✅ `idx_flashcards_user_archived` on `(user_id, is_archived, created_at)`
- ✅ `idx_card_tags_card` on `(card_id)`
- ✅ `idx_card_decks_card` on `(card_id)`
- ✅ `idx_flashcard_backups_valid_until` on `(valid_until)`

**Verification Query:**
```sql
SELECT indexname, indexdef 
FROM pg_indexes 
WHERE tablename IN ('flashcards', 'card_tags', 'card_decks', 'flashcard_backups');
```

---

**5. Response Size Optimization**

**Strategy:** Minimize unnecessary data in response

**Current Response Size:** ~1-2 KB per flashcard (estimated)
- Flashcard content: 100-500 bytes
- Tags array: 50-200 bytes
- Decks array: 50-200 bytes
- FSRS state: 100 bytes
- Metadata: 200-500 bytes

**No optimization needed** - Response size is already minimal

---

### Monitoring Recommendations

**Metrics to Track:**
1. **Query Duration:** p50, p95, p99 latency for flashcard retrieval
2. **Error Rate:** Percentage of 500 errors
3. **Cache Hit Rate:** If caching is implemented
4. **Database Connection Pool:** Active connections

**Alerting Thresholds:**
- p95 latency > 200ms → Investigate slow queries
- Error rate > 1% → Check database health
- Connection pool exhaustion → Scale database

---

## 9. Implementation Steps

### Step 1: Create Validation Schema

**File:** `src/pages/api/flashcards/[id].ts` (create inline) or `src/lib/schemas/flashcard.schema.ts`

**Task:** Define Zod schema for path parameter validation

**Code:**
```typescript
import { z } from 'zod';

export const GetFlashcardParamsSchema = z.object({
  id: z.string().uuid('Invalid flashcard ID format')
});

export type GetFlashcardParams = z.infer<typeof GetFlashcardParamsSchema>;
```

**Verification:**
- Schema correctly validates UUID format
- Invalid UUIDs are rejected with clear error message

---

### Step 2: Create FlashcardService

**File:** `src/lib/services/flashcard.service.ts` (create new)

**Task:** Implement service layer for flashcard retrieval

**Code:**
```typescript
import type { SupabaseClient } from '@supabase/supabase-js';
import type { FlashcardDetailDTO, TagReference, DeckReference } from '@/types';

export class FlashcardService {
  /**
   * Retrieves a single flashcard by ID with full details
   * 
   * @param supabase - Supabase client from context.locals
   * @param userId - Authenticated user ID
   * @param flashcardId - UUID of the flashcard to retrieve
   * @returns FlashcardDetailDTO or null if not found
   */
  static async getFlashcardById(
    supabase: SupabaseClient,
    userId: string,
    flashcardId: string
  ): Promise<FlashcardDetailDTO | null> {
    
    // Fetch flashcard with all related data in a single query
    const { data, error } = await supabase
      .from('flashcards')
      .select(`
        *,
        card_tags(
          tags(id, name)
        ),
        card_decks(
          decks(id, name)
        ),
        flashcard_backups(flashcard_id, valid_until)
      `)
      .eq('id', flashcardId)
      .eq('user_id', userId)
      .single();
    
    // Return null if not found or error
    if (error || !data) {
      return null;
    }
    
    // Transform database row to DTO
    const flashcardDTO: FlashcardDetailDTO = {
      id: data.id,
      front: data.front,
      back: data.back,
      tags: (data.card_tags || [])
        .map((ct: any) => ct.tags)
        .filter(Boolean)
        .map((tag: any) => ({
          id: tag.id,
          name: tag.name
        })) as TagReference[],
      decks: (data.card_decks || [])
        .map((cd: any) => cd.decks)
        .filter(Boolean)
        .map((deck: any) => ({
          id: deck.id,
          name: deck.name
        })) as DeckReference[],
      source_metadata: data.source_metadata,
      generation_batch_id: data.generation_batch_id,
      state: data.state,
      stability: data.stability,
      difficulty: data.difficulty,
      reps: data.reps,
      lapses: data.lapses,
      due: data.due,
      last_review: data.last_review,
      is_archived: data.is_archived,
      has_backup: !!(data.flashcard_backups?.[0]?.flashcard_id && 
                     new Date(data.flashcard_backups[0].valid_until) > new Date()),
      created_at: data.created_at,
      updated_at: data.updated_at
    };
    
    return flashcardDTO;
  }
}
```

**Verification:**
- Service correctly fetches flashcard with joins
- RLS policies are respected
- DTO transformation is accurate
- Backup status is correctly determined

---

### Step 3: Create API Endpoint Handler

**File:** `src/pages/api/flashcards/[id].ts` (create new)

**Task:** Implement Astro endpoint for GET request

**Code:**
```typescript
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { FlashcardService } from '@/lib/services/flashcard.service';
import type { FlashcardDetailDTO, ErrorResponse } from '@/types';

export const prerender = false;

// Validation schema
const PathParamsSchema = z.object({
  id: z.string().uuid('Invalid flashcard ID format')
});

export const GET: APIRoute = async (context) => {
  try {
    // Step 1: Authentication check
    const { data: { user }, error: authError } = await context.locals.supabase.auth.getUser();
    
    if (authError || !user) {
      const errorResponse: ErrorResponse = {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required'
        },
        timestamp: new Date().toISOString()
      };
      
      return new Response(JSON.stringify(errorResponse), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // Step 2: Extract and validate path parameters
    const flashcardId = context.params.id;
    
    let validatedParams;
    try {
      validatedParams = PathParamsSchema.parse({ id: flashcardId });
    } catch (validationError) {
      const errorResponse: ErrorResponse = {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid flashcard ID format',
          details: validationError instanceof z.ZodError 
            ? validationError.errors 
            : undefined
        },
        timestamp: new Date().toISOString()
      };
      
      return new Response(JSON.stringify(errorResponse), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // Step 3: Retrieve flashcard from service
    const flashcard = await FlashcardService.getFlashcardById(
      context.locals.supabase,
      user.id,
      validatedParams.id
    );
    
    // Step 4: Handle not found
    if (!flashcard) {
      const errorResponse: ErrorResponse = {
        error: {
          code: 'FLASHCARD_NOT_FOUND',
          message: 'Flashcard not found or you do not have permission to access it'
        },
        timestamp: new Date().toISOString()
      };
      
      return new Response(JSON.stringify(errorResponse), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // Step 5: Return success response
    return new Response(JSON.stringify(flashcard), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
    
  } catch (error) {
    // Step 6: Handle unexpected errors
    console.error('Error in GET /api/flashcards/:id:', error);
    
    const errorResponse: ErrorResponse = {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred while retrieving the flashcard'
      },
      timestamp: new Date().toISOString()
    };
    
    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
```

**Verification:**
- Endpoint is registered at correct path
- Authentication is enforced
- Input validation works correctly
- Service layer is invoked properly
- Error handling covers all scenarios

---

### Step 4: Update Middleware (if needed)

**File:** `src/middleware/index.ts`

**Task:** Ensure Supabase client is available in context.locals

**Code (verify existing implementation):**
```typescript
import { defineMiddleware } from 'astro:middleware';
import { createServerClient } from '@supabase/ssr';

export const onRequest = defineMiddleware(async (context, next) => {
  // Create Supabase client for request
  context.locals.supabase = createServerClient(
    import.meta.env.PUBLIC_SUPABASE_URL,
    import.meta.env.PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        get: (key) => context.cookies.get(key)?.value,
        set: (key, value, options) => {
          context.cookies.set(key, value, options);
        },
        remove: (key, options) => {
          context.cookies.delete(key, options);
        }
      }
    }
  );
  
  return next();
});
```

**Verification:**
- Supabase client is correctly initialized
- Cookies are properly handled
- Client is available in all API routes

---

### Step 5: Add Type Safety to context.locals

**File:** `src/env.d.ts`

**Task:** Ensure TypeScript recognizes context.locals.supabase

**Code (verify existing types):**
```typescript
/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    supabase: import('@supabase/supabase-js').SupabaseClient<
      import('./db/database.types').Database
    >;
  }
}
```

**Verification:**
- TypeScript recognizes `context.locals.supabase`
- Database types are correctly imported
- No type errors in IDE

---

### Step 6: Test Authentication Flow

**Task:** Verify authentication and authorization

**Test Cases:**

1. **Unauthenticated Request**
   - Send GET request without session cookie
   - Expected: 401 Unauthorized

2. **Invalid Session**
   - Send GET request with expired/invalid session
   - Expected: 401 Unauthorized

3. **Valid Session, Own Flashcard**
   - Authenticate as User A
   - Request User A's flashcard
   - Expected: 200 OK with flashcard data

4. **Valid Session, Other User's Flashcard**
   - Authenticate as User A
   - Request User B's flashcard
   - Expected: 404 Not Found (due to RLS)

**Testing Method:**
```bash
# Test 1: Unauthenticated
curl -X GET http://localhost:4321/api/flashcards/{id}

# Test 2: Authenticated (with session cookie)
curl -X GET http://localhost:4321/api/flashcards/{id} \
  --cookie "sb-access-token=..."

# Test 3: Cross-user access attempt
curl -X GET http://localhost:4321/api/flashcards/{user_b_flashcard_id} \
  --cookie "sb-access-token={user_a_token}"
```

---

### Step 7: Test Input Validation

**Task:** Verify path parameter validation

**Test Cases:**

1. **Valid UUID**
   - Request: `/api/flashcards/550e8400-e29b-41d4-a716-446655440000`
   - Expected: 200 OK or 404 Not Found

2. **Invalid UUID Format**
   - Request: `/api/flashcards/invalid-uuid`
   - Expected: 400 Bad Request with validation error

3. **Empty ID**
   - Request: `/api/flashcards/`
   - Expected: 404 Not Found (route not matched)

4. **SQL Injection Attempt**
   - Request: `/api/flashcards/1' OR '1'='1`
   - Expected: 400 Bad Request (UUID validation fails)

**Testing Method:**
```bash
# Test 1: Valid UUID
curl -X GET http://localhost:4321/api/flashcards/550e8400-e29b-41d4-a716-446655440000 \
  --cookie "sb-access-token=..."

# Test 2: Invalid UUID
curl -X GET http://localhost:4321/api/flashcards/invalid-uuid \
  --cookie "sb-access-token=..."

# Test 3: SQL injection
curl -X GET "http://localhost:4321/api/flashcards/1' OR '1'='1" \
  --cookie "sb-access-token=..."
```

---

### Step 8: Test Data Retrieval

**Task:** Verify correct data transformation and response format

**Test Cases:**

1. **Flashcard with Tags and Decks**
   - Create flashcard with multiple tags and decks
   - Retrieve flashcard
   - Verify: tags array populated correctly
   - Verify: decks array populated correctly

2. **Flashcard without Tags or Decks**
   - Create flashcard with no tags or decks
   - Retrieve flashcard
   - Verify: tags array is empty `[]`
   - Verify: decks array is empty `[]`

3. **AI-Generated Flashcard with Source Metadata**
   - Retrieve AI-generated flashcard
   - Verify: source_metadata contains excerpt and offsets
   - Verify: generation_batch_id is present

4. **Manual Flashcard without Source Metadata**
   - Retrieve manually created flashcard
   - Verify: source_metadata is null
   - Verify: generation_batch_id is null

5. **Flashcard with Backup**
   - Update flashcard to create backup
   - Retrieve within 24 hours
   - Verify: has_backup is true

6. **Flashcard without Backup**
   - Retrieve newly created flashcard (never updated)
   - Verify: has_backup is false

7. **FSRS State Verification**
   - Retrieve flashcard in different states (new, learning, review)
   - Verify: stability, difficulty, reps, lapses are correct
   - Verify: due date is present for non-new cards

**Testing Method:**
- Use Postman or similar tool
- Create test data in database
- Send authenticated requests
- Compare response with expected FlashcardDetailDTO format

---

### Step 9: Test Error Handling

**Task:** Verify all error scenarios return correct status and format

**Test Cases:**

1. **404 - Flashcard Not Found**
   - Request non-existent UUID
   - Verify: 404 status
   - Verify: Error format matches ErrorResponse type

2. **401 - Unauthorized**
   - Request without authentication
   - Verify: 401 status
   - Verify: Error code is 'UNAUTHORIZED'

3. **400 - Invalid UUID**
   - Request with malformed ID
   - Verify: 400 status
   - Verify: Error code is 'VALIDATION_ERROR'

4. **500 - Database Error**
   - Simulate database connection failure (temporarily stop Supabase)
   - Verify: 500 status
   - Verify: Generic error message (no sensitive details)

**Verification Checklist:**
- [ ] All errors return JSON format
- [ ] Error responses match ErrorResponse type
- [ ] Timestamps are in ISO 8601 format
- [ ] Error codes are consistent and descriptive
- [ ] No sensitive information leaked in error messages

---

### Step 10: Performance Testing

**Task:** Measure query performance and optimize if needed

**Benchmarks to Run:**

1. **Single Flashcard Retrieval**
   - Measure: Time from request to response
   - Target: < 100ms (p95)
   - Tool: Apache Bench or similar

2. **Query Count Verification**
   - Enable Supabase query logging
   - Verify: Only 1 query executed (not 4 separate queries)
   - Tool: Supabase dashboard or pgAdmin

3. **Response Size**
   - Measure: JSON response size
   - Expected: 1-2 KB per flashcard
   - Tool: Browser DevTools Network tab

**Testing Method:**
```bash
# Apache Bench - 100 requests, 10 concurrent
ab -n 100 -c 10 \
  -H "Cookie: sb-access-token=..." \
  http://localhost:4321/api/flashcards/{id}

# Check response time percentiles
# p50, p95, p99 should be < 100ms, 200ms, 300ms
```

**Optimization Actions:**
- [ ] Verify single-query optimization is working
- [ ] Check index usage with EXPLAIN ANALYZE
- [ ] Review Supabase connection pool settings
- [ ] Consider caching if performance is insufficient

---

### Step 11: Integration Testing

**Task:** Test endpoint in context of full application flow

**Test Scenarios:**

1. **View Flashcard Details from List**
   - User navigates to flashcard list
   - Clicks on a flashcard
   - Frontend fetches `/api/flashcards/:id`
   - Flashcard details displayed correctly

2. **Edit Flashcard Flow**
   - User opens edit form
   - Frontend fetches flashcard details
   - Form is pre-filled with current values

3. **Review Session Flow**
   - During review session
   - Frontend fetches flashcard to display
   - Card content and state shown correctly

**Verification:**
- [ ] Endpoint integrates correctly with frontend
- [ ] CORS headers are set if needed
- [ ] Response format matches frontend expectations
- [ ] No console errors in browser

---

### Step 12: Documentation

**Task:** Document endpoint for frontend developers

**Create API Documentation:**

**File:** `docs/api/flashcards.md` (or similar)

**Content:**
```markdown
## GET /api/flashcards/:id

Retrieves a single flashcard by ID with full details.

### Authentication
Required. User must be authenticated via Supabase session.

### Path Parameters
- `id` (string, required) - UUID of the flashcard

### Response
**200 OK**
Returns `FlashcardDetailDTO` object.

**404 Not Found**
Flashcard not found or not owned by user.

**401 Unauthorized**
User is not authenticated.

**400 Bad Request**
Invalid UUID format.

### Example
```javascript
const response = await fetch(`/api/flashcards/${flashcardId}`, {
  credentials: 'include' // Include session cookie
});

if (response.ok) {
  const flashcard = await response.json();
  console.log(flashcard.front, flashcard.back);
} else {
  console.error('Failed to fetch flashcard');
}
```

### Notes
- Flashcard must belong to authenticated user
- Tags and decks are included in response
- Backup status indicates if rollback is available
```

**Verification:**
- [ ] Documentation is clear and complete
- [ ] Examples are accurate
- [ ] Frontend developers can implement integration without questions

---

### Step 13: Code Review Checklist

**Task:** Final review before deployment

**Checklist:**

**Code Quality:**
- [ ] No TypeScript errors
- [ ] No ESLint warnings
- [ ] Code follows project conventions
- [ ] Proper error handling in all paths

**Security:**
- [ ] Authentication is enforced
- [ ] RLS policies are active
- [ ] Input validation is comprehensive
- [ ] No sensitive data in error messages

**Performance:**
- [ ] Single query optimization implemented
- [ ] Indexes are used effectively
- [ ] No N+1 query issues

**Testing:**
- [ ] All test cases pass
- [ ] Error scenarios covered
- [ ] Integration tests successful

**Documentation:**
- [ ] API documented
- [ ] Service layer documented
- [ ] Types are properly exported

---

### Step 14: Deployment Preparation

**Task:** Prepare endpoint for production deployment

**Pre-Deployment Checklist:**

**Database:**
- [ ] Verify RLS policies are enabled in production
- [ ] Verify indexes exist in production database
- [ ] Run migration if schema changes were needed

**Environment:**
- [ ] Supabase URL and keys configured
- [ ] Environment variables verified in production
- [ ] CORS settings configured if needed

**Monitoring:**
- [ ] Error logging configured
- [ ] Performance monitoring enabled
- [ ] Alerting rules set up

**Rollback Plan:**
- [ ] Document rollback procedure
- [ ] Ensure database changes are reversible
- [ ] Keep previous version accessible

---

### Step 15: Post-Deployment Verification

**Task:** Verify endpoint works correctly in production

**Production Smoke Tests:**

1. **Health Check**
   - Hit endpoint with valid flashcard ID
   - Verify: 200 OK response

2. **Authentication**
   - Try accessing without auth
   - Verify: 401 Unauthorized

3. **Performance**
   - Measure response time
   - Verify: < 200ms (p95)

4. **Error Handling**
   - Try invalid UUID
   - Verify: 400 Bad Request

**Monitoring (First 24 Hours):**
- [ ] Monitor error rate (should be < 1%)
- [ ] Check response times (should be < 200ms p95)
- [ ] Review error logs for unexpected issues
- [ ] Verify no database connection issues

**Success Criteria:**
- [ ] Zero 5xx errors
- [ ] Response time within targets
- [ ] Frontend integration working
- [ ] No user-reported issues

---

## Implementation Summary

This endpoint follows a standard read-only pattern with:
- **Authentication** via Supabase session
- **Authorization** via RLS policies
- **Validation** using Zod schemas
- **Service layer** for business logic
- **Comprehensive error handling** for all scenarios
- **Performance optimization** through single-query fetching

The implementation prioritizes **security** (authentication, authorization, input validation), **reliability** (error handling, graceful degradation), and **performance** (optimized queries, proper indexing).

Total estimated implementation time: **2-4 hours** including testing and documentation.
