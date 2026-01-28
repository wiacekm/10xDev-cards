# API Endpoint Implementation Plan: DELETE /api/flashcards/:id

## 1. Endpoint Overview

This endpoint implements a soft delete operation for individual flashcards. When invoked, it sets the `is_archived` flag to `true` in the database rather than permanently removing the record. This approach preserves data integrity, enables potential recovery features, and maintains referential integrity with related tables (review_logs, flashcard_backups).

The endpoint enforces authentication and authorization through Supabase Auth and Row Level Security (RLS) policies, ensuring users can only archive their own flashcards.

## 2. Request Details

- **HTTP Method**: DELETE
- **URL Structure**: `/api/flashcards/:id`
- **Authentication**: Required (Supabase session)
- **Authorization**: User must own the flashcard (enforced by RLS)

### Path Parameters

**Required:**
- `id` (string, UUID format): The unique identifier of the flashcard to archive

### Query Parameters

None

### Request Headers

- `Cookie`: Contains Supabase session tokens (automatically handled by Supabase client)

### Request Body

None

## 3. Response Details

### Success Response (200 OK)

```json
{
  "success": true,
  "message": "Flashcard archived successfully"
}
```

**Content-Type**: `application/json`

### Error Responses

#### 400 Bad Request - Invalid UUID Format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid flashcard ID format",
    "details": {
      "id": "Expected valid UUID format"
    }
  },
  "timestamp": "2026-01-28T12:00:00Z"
}
```

#### 401 Unauthorized - Not Authenticated

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  },
  "timestamp": "2026-01-28T12:00:00Z"
}
```

#### 404 Not Found - Flashcard Not Found or Not Owned

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Flashcard not found"
  },
  "timestamp": "2026-01-28T12:00:00Z"
}
```

#### 500 Internal Server Error - Database or Unexpected Error

```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred"
  },
  "timestamp": "2026-01-28T12:00:00Z"
}
```

## 4. Types Used

### From `src/types.ts`

**Response Types:**
- `SuccessResponse`: Standard success response structure
  ```typescript
  interface SuccessResponse {
    success: true;
    message: string;
  }
  ```

- `ErrorResponse`: Standard error response structure
  ```typescript
  interface ErrorResponse {
    error: {
      code: string;
      message: string;
      details?: Record<string, any>;
    };
    timestamp: string;
  }
  ```

**Database Types:**
- `FlashcardRow`: Row type from database schema (used internally in service)

**Note**: No Command model is needed for this endpoint as it only requires the ID from the path parameter.

## 5. Data Flow

### High-Level Flow

```
1. Client sends DELETE request to /api/flashcards/:id
2. Astro endpoint handler receives request
3. Extract path parameter (id) from request
4. Validate id format using Zod schema
5. Authenticate user via Supabase session
6. Extract user ID from session
7. Call flashcard service to archive the card
8. Service updates is_archived flag in database
9. RLS policy ensures user owns the card
10. Return success or error response
```

### Detailed Flow Diagram

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │ DELETE /api/flashcards/:id
       ▼
┌─────────────────────────┐
│  Astro API Endpoint     │
│  DELETE Handler         │
└──────┬──────────────────┘
       │
       ├─► Validate path parameter (Zod)
       │   ├─ Invalid UUID → 400 Bad Request
       │   └─ Valid UUID → Continue
       │
       ├─► Authenticate user (Supabase)
       │   ├─ No session → 401 Unauthorized
       │   └─ Valid session → Extract userId
       │
       ▼
┌─────────────────────────┐
│  Flashcard Service      │
│  archiveFlashcard()     │
└──────┬──────────────────┘
       │
       ├─► Query database with Supabase
       │   UPDATE flashcards
       │   SET is_archived = true
       │   WHERE id = :id
       │   (RLS auto-filters by user_id)
       │
       ▼
┌─────────────────────────┐
│  Database (PostgreSQL)  │
│  + RLS Policies         │
└──────┬──────────────────┘
       │
       ├─► Card found & user owns it
       │   └─► Update successful
       │
       └─► Card not found or not owned
           └─► No rows affected
       │
       ▼
┌─────────────────────────┐
│  Response Builder       │
└──────┬──────────────────┘
       │
       ├─► Success (updated) → 200 OK
       │
       ├─► Not found (0 rows) → 404 Not Found
       │
       └─► Database error → 500 Internal Error
       │
       ▼
┌─────────────┐
│   Client    │
└─────────────┘
```

### Database Interaction

**Primary Table**: `flashcards`

**SQL Operation** (executed by Supabase client):
```sql
UPDATE flashcards
SET is_archived = true, updated_at = NOW()
WHERE id = :id AND user_id = :userId
RETURNING id;
```

**RLS Policy Applied**: 
- `flashcards_update_authenticated`: Ensures `user_id = auth.uid()`
- Prevents users from archiving flashcards they don't own

**Related Tables** (not directly modified, but relevant):
- `flashcard_backups`: Backup remains available (not affected by soft delete)
- `card_decks`: Junction table maintains relationships (can be filtered in queries)
- `card_tags`: Junction table maintains relationships (can be filtered in queries)
- `review_logs`: Historical logs preserved (foreign key uses ON DELETE SET NULL)

## 6. Security Considerations

### Authentication

**Requirement**: User must have a valid Supabase session

**Implementation**:
1. Extract Supabase client from `context.locals.supabase`
2. Call `supabase.auth.getUser()` to verify session
3. If no user or error, return 401 Unauthorized
4. Extract `user.id` for authorization checks

**Security Rationale**: Prevents anonymous or unauthenticated access to user data.

### Authorization

**Requirement**: User can only archive their own flashcards

**Implementation**:
1. RLS policies on `flashcards` table automatically filter by `user_id = auth.uid()`
2. If UPDATE affects 0 rows, the card either doesn't exist or belongs to another user
3. Both cases return 404 to avoid leaking information about card existence

**Security Rationale**: 
- RLS at database level provides defense in depth
- Returning 404 (not 403) prevents user enumeration attacks
- Even if application logic fails, database enforces ownership

### Input Validation

**Requirement**: Validate UUID format to prevent injection attacks

**Implementation**:
1. Use Zod schema: `z.object({ id: z.string().uuid() })`
2. Validate before any database interaction
3. Return 400 Bad Request with validation details on failure

**Security Rationale**:
- Prevents SQL injection (though parameterized queries already protect)
- Prevents unnecessary database queries with malformed input
- Provides clear error messages for debugging

### Soft Delete Benefits

**Security & Data Integrity**:
- Preserves audit trail and data lineage
- Enables recovery from accidental deletions
- Maintains referential integrity
- No orphaned records in junction tables
- Review logs remain intact for analytics

### Idempotency

**Consideration**: Multiple DELETE requests should be idempotent

**Implementation**:
- Archiving an already archived card succeeds silently
- Returns 200 OK regardless of previous `is_archived` state
- Client can safely retry without side effects

## 7. Error Handling

### Error Handling Strategy

Follow the clean code principles outlined in project rules:
1. **Early returns**: Handle error conditions at the beginning
2. **Guard clauses**: Check preconditions and invalid states early
3. **No nested conditions**: Avoid deeply nested if-else blocks
4. **Explicit error types**: Use consistent error response format

### Error Scenarios and Responses

#### 1. Invalid UUID Format (400 Bad Request)

**Trigger**: Path parameter `id` is not a valid UUID

**Detection**: Zod validation fails on `z.string().uuid()`

**Response**:
```typescript
{
  error: {
    code: "VALIDATION_ERROR",
    message: "Invalid flashcard ID format",
    details: { id: "Expected valid UUID format" }
  },
  timestamp: new Date().toISOString()
}
```

**HTTP Status**: 400

**Logging**: Not necessary (client error, validation)

---

#### 2. Not Authenticated (401 Unauthorized)

**Trigger**: No valid Supabase session found

**Detection**: `supabase.auth.getUser()` returns error or no user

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

**HTTP Status**: 401

**Logging**: Not necessary (expected authentication failure)

---

#### 3. Flashcard Not Found or Not Owned (404 Not Found)

**Trigger**: 
- Flashcard with given ID doesn't exist, OR
- Flashcard exists but belongs to another user (RLS blocks access)

**Detection**: UPDATE query affects 0 rows

**Response**:
```typescript
{
  error: {
    code: "NOT_FOUND",
    message: "Flashcard not found"
  },
  timestamp: new Date().toISOString()
}
```

**HTTP Status**: 404

**Logging**: Not necessary (could be legitimate query or authorization failure)

**Security Note**: Return same 404 for both "doesn't exist" and "not owned" to prevent user enumeration.

---

#### 4. Database Connection Error (500 Internal Server Error)

**Trigger**: 
- Database unavailable
- Network timeout
- Supabase client configuration error

**Detection**: Supabase query throws exception

**Response**:
```typescript
{
  error: {
    code: "INTERNAL_ERROR",
    message: "An unexpected error occurred"
  },
  timestamp: new Date().toISOString()
}
```

**HTTP Status**: 500

**Logging**: Log full error details to server logs (not exposed to client)

```typescript
console.error('Database error archiving flashcard:', {
  flashcardId: id,
  userId: user.id,
  error: error.message,
  stack: error.stack
});
```

---

#### 5. Unexpected Application Error (500 Internal Server Error)

**Trigger**: Unhandled exceptions in application logic

**Detection**: Catch-all error handler

**Response**: Same as #4 (generic 500 error)

**Logging**: Log full error details including stack trace

**Implementation**: Wrap entire handler in try-catch block

---

### Error Response Builder Pattern

Create a reusable error response builder:

```typescript
function createErrorResponse(
  code: string,
  message: string,
  details?: Record<string, any>
): ErrorResponse {
  return {
    error: { code, message, details },
    timestamp: new Date().toISOString()
  };
}
```

### Error Handling Code Structure

```typescript
export async function DELETE({ params, locals }: APIContext) {
  // 1. Validate input (early return on validation error)
  const validationResult = paramSchema.safeParse(params);
  if (!validationResult.success) {
    return new Response(
      JSON.stringify(createErrorResponse(
        "VALIDATION_ERROR",
        "Invalid flashcard ID format",
        validationResult.error.flatten().fieldErrors
      )),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // 2. Authenticate (early return on auth error)
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return new Response(
      JSON.stringify(createErrorResponse(
        "UNAUTHORIZED",
        "Authentication required"
      )),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // 3. Execute business logic (wrapped in try-catch)
  try {
    const archived = await archiveFlashcard(supabase, id, user.id);
    
    // 4. Handle not found (early return)
    if (!archived) {
      return new Response(
        JSON.stringify(createErrorResponse(
          "NOT_FOUND",
          "Flashcard not found"
        )),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 5. Happy path (last)
    return new Response(
      JSON.stringify({ success: true, message: "Flashcard archived successfully" }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    // 6. Unexpected errors
    console.error('Error archiving flashcard:', error);
    return new Response(
      JSON.stringify(createErrorResponse(
        "INTERNAL_ERROR",
        "An unexpected error occurred"
      )),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
```

## 8. Performance Considerations

### Database Query Optimization

**Primary Concern**: Efficient UPDATE query with minimal overhead

**Optimizations**:
1. **Indexed Query**: The WHERE clause uses `id` (primary key) and `user_id` (has index)
   - Index: `PRIMARY KEY (id)`
   - Index: `idx_flashcards_user_archived ON flashcards(user_id, is_archived, created_at DESC)`
   - Expected query time: < 1ms for indexed lookup

2. **RETURNING Clause**: Use `RETURNING id` to confirm update without additional SELECT
   - Reduces round trips from 2 queries to 1
   - Confirms row was updated in same query

3. **Single Field Update**: Only updating `is_archived` flag (minimal write overhead)
   - `updated_at` automatically updated by trigger

**Query Example**:
```sql
UPDATE flashcards
SET is_archived = true
WHERE id = $1 AND user_id = $2
RETURNING id;
```

**Expected Performance**: < 5ms total including network latency

---

### RLS Policy Performance

**Potential Bottleneck**: RLS policies add overhead to queries

**Mitigation**:
- RLS policy for `flashcards_update_authenticated` is simple: `user_id = auth.uid()`
- Uses indexed column (`user_id`)
- Minimal overhead (< 0.5ms)

**Policy Applied**:
```sql
CREATE POLICY "flashcards_update_authenticated" ON flashcards
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
```

---

### Connection Pooling

**Consideration**: Database connection overhead

**Implementation**:
- Supabase client handles connection pooling automatically
- Use persistent connections via `context.locals.supabase`
- No manual connection management needed

---

### Response Size

**Consideration**: Minimize response payload

**Implementation**:
- Success response is minimal: `{ success: true, message: "..." }`
- Total response size: ~50 bytes
- No database entities returned (not needed for DELETE)

---

### Caching Strategy

**Not Applicable**: DELETE operations should never be cached

**Implementation**:
- Include cache control headers:
  ```typescript
  {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store, no-cache, must-revalidate'
  }
  ```

---

### Potential Bottlenecks

#### 1. High Volume of Concurrent Deletes

**Scenario**: Many users archiving flashcards simultaneously

**Impact**: Minimal - UPDATE operations are lightweight

**Mitigation**: 
- PostgreSQL handles concurrent UPDATEs efficiently
- Row-level locking prevents conflicts
- No transaction coordination needed

#### 2. Database Connection Exhaustion

**Scenario**: Too many concurrent API requests

**Impact**: Connection pool exhaustion → request queuing

**Mitigation**:
- Supabase pooler handles connection limits
- Monitor connection pool metrics
- Consider rate limiting at API gateway level

#### 3. Network Latency

**Scenario**: Slow client-server or server-database connections

**Impact**: Increased response time

**Mitigation**:
- Use nearest Supabase region
- Enable HTTP/2 for multiplexing
- Consider CDN for static assets (not applicable here)

---

### Monitoring Recommendations

**Key Metrics to Track**:
1. **Response Time**: P50, P95, P99 latencies
2. **Error Rate**: 4xx and 5xx response codes
3. **Database Query Time**: Time spent in UPDATE query
4. **Connection Pool Utilization**: Active vs. idle connections

**Alerting Thresholds**:
- P95 latency > 100ms → Investigate query performance
- Error rate > 1% → Check logs for issues
- Connection pool > 80% → Scale up or optimize

---

### Scalability Considerations

**Current Design**: Scales horizontally without issues

**Why**:
- Stateless endpoint (no server-side session storage)
- No distributed transactions
- No coordination between requests
- RLS handles multi-tenancy at database level

**Future Optimizations** (if needed at scale):
- Add API-level rate limiting per user
- Implement soft delete cleanup job (archive old archived cards)
- Consider read replicas for analytics queries (not applicable to this DELETE endpoint)

## 9. Implementation Steps

### Step 1: Create Validation Schema

**File**: `src/pages/api/flashcards/[id].ts` (within the file)

**Action**: Define Zod schema for path parameter validation

**Code**:
```typescript
import { z } from 'zod';

const deleteFlashcardParamsSchema = z.object({
  id: z.string().uuid('Invalid flashcard ID format')
});
```

**Purpose**: Validate that the `id` path parameter is a valid UUID before processing

---

### Step 2: Create Error Response Helper

**File**: `src/lib/utils/api-helpers.ts` (create if doesn't exist)

**Action**: Create reusable error response builder function

**Code**:
```typescript
import type { ErrorResponse } from '@/types';

export function createErrorResponse(
  code: string,
  message: string,
  details?: Record<string, any>
): ErrorResponse {
  return {
    error: {
      code,
      message,
      ...(details && { details })
    },
    timestamp: new Date().toISOString()
  };
}

export function createJsonResponse(
  data: any,
  status: number,
  additionalHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      ...additionalHeaders
    }
  });
}
```

**Purpose**: Standardize error response format and response creation across all endpoints

---

### Step 3: Create Flashcard Service (or extend existing)

**File**: `src/lib/services/flashcard.service.ts`

**Action**: Implement `archiveFlashcard` function with business logic

**Code**:
```typescript
import type { SupabaseClient } from '@/db/supabase.client';

/**
 * Archives a flashcard by setting is_archived to true
 * 
 * @param supabase - Authenticated Supabase client
 * @param flashcardId - UUID of the flashcard to archive
 * @param userId - UUID of the authenticated user (for logging/debugging)
 * @returns true if archived successfully, false if not found or not owned
 * @throws Error if database operation fails
 */
export async function archiveFlashcard(
  supabase: SupabaseClient,
  flashcardId: string,
  userId: string
): Promise<boolean> {
  // Update the flashcard, setting is_archived to true
  // RLS policy ensures user can only update their own flashcards
  const { data, error } = await supabase
    .from('flashcards')
    .update({ is_archived: true })
    .eq('id', flashcardId)
    .select('id')
    .single();

  // If error and it's not "no rows" error, throw
  if (error) {
    // PGRST116 = no rows returned (not found or not owned)
    if (error.code === 'PGRST116') {
      return false;
    }
    throw error;
  }

  // If data is returned, update was successful
  return !!data;
}
```

**Purpose**: 
- Encapsulate business logic separate from endpoint handler
- Make logic testable in isolation
- Handle database interaction with proper error checking

**Notes**:
- RLS policies automatically filter by `user_id = auth.uid()`
- `.single()` expects exactly one row; returns error if 0 or >1 rows
- Supabase error code `PGRST116` indicates no rows found

---

### Step 4: Implement DELETE Endpoint Handler

**File**: `src/pages/api/flashcards/[id].ts`

**Action**: Create or extend the file with DELETE method handler

**Code**:
```typescript
import type { APIContext } from 'astro';
import { z } from 'zod';
import { archiveFlashcard } from '@/lib/services/flashcard.service';
import { createErrorResponse, createJsonResponse } from '@/lib/utils/api-helpers';
import type { SuccessResponse } from '@/types';

// Disable prerendering for API routes
export const prerender = false;

// Validation schema for path parameters
const deleteFlashcardParamsSchema = z.object({
  id: z.string().uuid('Invalid flashcard ID format')
});

/**
 * DELETE /api/flashcards/:id
 * Soft delete (archive) a flashcard
 */
export async function DELETE({ params, locals }: APIContext): Promise<Response> {
  // Step 1: Validate path parameters
  const validationResult = deleteFlashcardParamsSchema.safeParse(params);
  
  if (!validationResult.success) {
    return createJsonResponse(
      createErrorResponse(
        'VALIDATION_ERROR',
        'Invalid flashcard ID format',
        validationResult.error.flatten().fieldErrors
      ),
      400
    );
  }

  const { id } = validationResult.data;

  // Step 2: Get Supabase client from context
  const supabase = locals.supabase;
  
  if (!supabase) {
    return createJsonResponse(
      createErrorResponse(
        'INTERNAL_ERROR',
        'Database client not initialized'
      ),
      500
    );
  }

  // Step 3: Authenticate user
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return createJsonResponse(
      createErrorResponse(
        'UNAUTHORIZED',
        'Authentication required'
      ),
      401
    );
  }

  // Step 4: Execute archive operation
  try {
    const archived = await archiveFlashcard(supabase, id, user.id);
    
    // Step 5: Check if flashcard was found and archived
    if (!archived) {
      return createJsonResponse(
        createErrorResponse(
          'NOT_FOUND',
          'Flashcard not found'
        ),
        404
      );
    }

    // Step 6: Return success response
    const successResponse: SuccessResponse = {
      success: true,
      message: 'Flashcard archived successfully'
    };

    return createJsonResponse(successResponse, 200);

  } catch (error) {
    // Step 7: Handle unexpected errors
    console.error('Error archiving flashcard:', {
      flashcardId: id,
      userId: user.id,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });

    return createJsonResponse(
      createErrorResponse(
        'INTERNAL_ERROR',
        'An unexpected error occurred'
      ),
      500
    );
  }
}
```

**Purpose**: 
- Handle HTTP DELETE requests for flashcard archival
- Implement complete request-response cycle
- Follow clean code principles with early returns and guard clauses

**Key Implementation Details**:
1. **Validation First**: Check UUID format before any processing
2. **Authentication Guard**: Verify user session early
3. **Service Delegation**: Business logic in service layer
4. **Consistent Errors**: Use helper functions for uniform responses
5. **Comprehensive Logging**: Log errors with context for debugging

---

### Step 5: Add Type Import Path Alias (if not configured)

**File**: `tsconfig.json`

**Action**: Ensure path alias `@/` is configured for clean imports

**Check for**:
```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  }
}
```

**Purpose**: Enable clean imports like `import { archiveFlashcard } from '@/lib/services/flashcard.service'`

**Note**: This may already be configured in the project

---

### Step 6: Test Authentication Flow

**Action**: Manually test authentication scenarios

**Test Cases**:
1. **No Session**: Call endpoint without authentication cookie
   - Expected: 401 Unauthorized
   
2. **Invalid Session**: Call endpoint with expired/invalid token
   - Expected: 401 Unauthorized
   
3. **Valid Session**: Call endpoint with valid authentication
   - Expected: Proceeds to next validation step

**Tools**: 
- Use Postman, Insomnia, or curl
- Get valid session token from browser DevTools after login

---

### Step 7: Test Authorization Flow (RLS)

**Action**: Test that users cannot delete other users' flashcards

**Test Cases**:
1. **Own Flashcard**: User A deletes their own flashcard
   - Expected: 200 OK
   
2. **Other User's Flashcard**: User A tries to delete User B's flashcard
   - Expected: 404 Not Found (RLS blocks access)
   
3. **Non-Existent Flashcard**: Delete flashcard with valid UUID that doesn't exist
   - Expected: 404 Not Found

**Purpose**: Verify RLS policies work correctly and prevent unauthorized access

---

### Step 8: Test Validation

**Action**: Test input validation scenarios

**Test Cases**:
1. **Invalid UUID Format**: `/api/flashcards/not-a-uuid`
   - Expected: 400 Bad Request with validation details
   
2. **Empty ID**: `/api/flashcards/` (no ID)
   - Expected: 404 (Astro routing, endpoint not matched)
   
3. **Valid UUID**: `/api/flashcards/550e8400-e29b-41d4-a716-446655440000`
   - Expected: Proceeds to authentication check

---

### Step 9: Test Idempotency

**Action**: Verify multiple DELETE requests are idempotent

**Test Cases**:
1. First DELETE request on existing flashcard
   - Expected: 200 OK, flashcard archived
   
2. Second DELETE request on same flashcard (already archived)
   - Expected: 200 OK, no error (idempotent)
   
3. Query flashcard directly in database
   - Expected: `is_archived = true`, `updated_at` matches first request

**Purpose**: Ensure clients can safely retry DELETE requests

---

### Step 10: Verify Database Triggers and Side Effects

**Action**: Check that database triggers execute correctly

**Verification**:
1. **updated_at Trigger**: Verify `updated_at` is automatically updated
   - Query flashcard after archival
   - Check `updated_at > created_at`

2. **Backup Trigger**: Verify flashcard backup is NOT affected
   - If flashcard has a backup, it should remain in `flashcard_backups`
   - Backup should still be accessible for rollback

3. **Junction Tables**: Verify relationships are maintained
   - Check `card_decks` - relationships remain
   - Check `card_tags` - relationships remain
   - These are NOT cascade deleted (soft delete only)

**Purpose**: Ensure database integrity and that soft delete doesn't break related data

---

### Step 11: Add Logging and Monitoring

**Action**: Enhance error logging for production debugging

**Implementation**:
```typescript
// In the catch block, add structured logging
console.error('Error archiving flashcard:', {
  flashcardId: id,
  userId: user.id,
  timestamp: new Date().toISOString(),
  error: error instanceof Error ? {
    message: error.message,
    stack: error.stack,
    name: error.name
  } : error
});
```

**Optional Enhancements** (if monitoring service available):
- Send error to Sentry, LogRocket, or similar
- Track metrics: response times, error rates
- Set up alerts for high error rates

**Purpose**: Enable debugging and monitoring in production

---

### Step 12: Update API Documentation (if exists)

**Action**: Document the new endpoint in API documentation

**Files to Update**:
- OpenAPI/Swagger spec (if used)
- README or API docs in `/docs`
- Postman collection (if used)

**Documentation Should Include**:
- Endpoint URL and method
- Authentication requirements
- Request/response examples
- Error codes and meanings
- Example curl commands

**Purpose**: Keep documentation in sync with implementation

---

### Step 13: Code Review Checklist

**Action**: Self-review code against checklist before committing

**Checklist**:
- [ ] Path parameter validation implemented with Zod
- [ ] Authentication check with early return
- [ ] Authorization handled by RLS policies
- [ ] Service layer properly separates business logic
- [ ] Error responses use consistent format
- [ ] Success response matches API specification
- [ ] Error logging includes context for debugging
- [ ] No sensitive data leaked in error responses
- [ ] Response headers include Cache-Control
- [ ] Code follows project style guidelines
- [ ] TypeScript types are correct and complete
- [ ] No console.log statements (only console.error for errors)
- [ ] Early returns for error conditions (no nested if-else)
- [ ] Guard clauses check preconditions first
- [ ] Happy path is at the end of the function

**Purpose**: Ensure code quality and adherence to standards before merge

---

### Step 14: Manual Integration Testing

**Action**: Test complete flow end-to-end in development environment

**Test Scenario**:
1. Create a test flashcard via POST /api/flashcards
2. Verify flashcard exists via GET /api/flashcards/:id
3. Archive flashcard via DELETE /api/flashcards/:id
4. Verify GET returns 404 or flashcard with is_archived=true (depending on GET implementation)
5. Verify flashcard still exists in database with is_archived=true
6. Verify backup (if any) is still accessible

**Purpose**: Confirm all pieces work together correctly

---

### Step 15: Performance Baseline

**Action**: Measure baseline performance for future comparison

**Metrics to Capture**:
1. Response time (P50, P95, P99)
2. Database query execution time
3. Total endpoint execution time
4. Memory usage (if applicable)

**Tools**:
- Use browser DevTools Network tab
- Use `console.time()` in code for debugging
- Use Supabase dashboard for query performance
- Use load testing tool (k6, Artillery) for stress testing

**Document Baseline**: Record metrics for future performance regression detection

---

### Implementation Complete

After completing all steps:
1. Endpoint is fully functional
2. All error cases are handled
3. Security measures are in place
4. Performance is acceptable
5. Code is documented and reviewed
6. Integration tests pass

**Next Steps** (outside this plan):
- Write automated unit tests for service layer
- Write automated integration tests for endpoint
- Deploy to staging environment
- Perform QA testing
- Deploy to production

---

## Summary

This implementation plan provides a comprehensive guide for implementing the DELETE /api/flashcards/:id endpoint with:

✅ **Complete request/response handling**
✅ **Robust error handling with early returns**
✅ **Authentication and authorization via Supabase + RLS**
✅ **Input validation with Zod**
✅ **Service layer separation for testability**
✅ **Performance optimization considerations**
✅ **Security best practices**
✅ **Idempotent behavior**
✅ **Comprehensive logging**
✅ **Step-by-step implementation guide**

The endpoint follows all project conventions and architectural patterns while maintaining clean, maintainable, and secure code.
