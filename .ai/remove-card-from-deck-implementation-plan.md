# API Endpoint Implementation Plan: DELETE /api/decks/:id/cards/:card_id

## 1. Endpoint Overview

This endpoint removes a card from a manual deck by deleting the association in the `card_decks` junction table. It only works with manual decks - dynamic decks cannot have cards manually removed since their membership is determined by tag filters.

**Key Features:**
- Removes a single card from a specified manual deck
- Validates deck ownership and type before deletion
- Returns updated card count after removal
- Enforces Row Level Security policies for authorization

## 2. Request Details

### HTTP Method
DELETE

### URL Structure
```
/api/decks/:id/cards/:card_id
```

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | UUID | Yes | The unique identifier of the deck |
| `card_id` | UUID | Yes | The unique identifier of the card to remove |

### Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Cookie` | Yes | Contains session authentication cookie |

### Request Body
None - This is a DELETE operation with no body.

### Query Parameters
None

## 3. Response Details

### Success Response (200 OK)

```json
{
  "success": true,
  "message": "Card removed from deck",
  "card_count": 47
}
```

**Response Type:** `RemoveCardFromDeckResponseDTO`

```typescript
interface RemoveCardFromDeckResponseDTO {
  success: true;
  message: string;
  card_count: number;
}
```

### Error Responses

#### 401 Unauthorized
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  },
  "timestamp": "2026-01-30T10:30:00.000Z"
}
```

#### 400 Bad Request - Dynamic Deck
```json
{
  "error": {
    "code": "INVALID_DECK_TYPE",
    "message": "Cannot manually remove cards from dynamic decks"
  },
  "timestamp": "2026-01-30T10:30:00.000Z"
}
```

#### 400 Bad Request - Invalid UUID
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid UUID format",
    "details": {
      "field": "id",
      "value": "invalid-uuid"
    }
  },
  "timestamp": "2026-01-30T10:30:00.000Z"
}
```

#### 404 Not Found - Deck
```json
{
  "error": {
    "code": "DECK_NOT_FOUND",
    "message": "Deck not found or access denied"
  },
  "timestamp": "2026-01-30T10:30:00.000Z"
}
```

#### 404 Not Found - Card
```json
{
  "error": {
    "code": "CARD_NOT_FOUND",
    "message": "Card not found or access denied"
  },
  "timestamp": "2026-01-30T10:30:00.000Z"
}
```

#### 404 Not Found - Association
```json
{
  "error": {
    "code": "ASSOCIATION_NOT_FOUND",
    "message": "Card is not in this deck"
  },
  "timestamp": "2026-01-30T10:30:00.000Z"
}
```

#### 500 Internal Server Error
```json
{
  "error": {
    "code": "INTERNAL_SERVER_ERROR",
    "message": "An unexpected error occurred"
  },
  "timestamp": "2026-01-30T10:30:00.000Z"
}
```

## 4. Type Definitions Used

### DTOs

**RemoveCardFromDeckResponseDTO** (from `src/types.ts`):
```typescript
export interface RemoveCardFromDeckResponseDTO {
  success: true;
  message: string;
  card_count: number;
}
```

**ErrorResponse** (from `src/types.ts`):
```typescript
export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
  };
  timestamp: string;
}
```

### Database Types

**DeckRow** (from database schema):
```typescript
export type DeckRow = Database['public']['Tables']['decks']['Row'];
// Contains: id, user_id, name, description, is_archived, created_at, updated_at
```

**CardDeckRow** (from database schema):
```typescript
export type CardDeckRow = Database['public']['Tables']['card_decks']['Row'];
// Contains: card_id, deck_id, created_at
```

**FlashcardRow** (from database schema):
```typescript
export type FlashcardRow = Database['public']['Tables']['flashcards']['Row'];
// Contains: id, user_id, front, back, and FSRS state fields
```

### Helper Types

**DeckType** (from `src/types.ts`):
```typescript
export type DeckType = 'manual' | 'dynamic';
```

**DeckFilter** (from `src/types.ts`):
```typescript
export interface DeckFilter {
  tag_ids: string[];
}
```

## 5. Data Flow

### 1. Request Reception
- Astro endpoint receives DELETE request at `/api/decks/:id/cards/:card_id`
- Middleware extracts user session from cookies
- Path parameters (`id`, `card_id`) are extracted from URL

### 2. Authentication & Authorization
- Middleware verifies user is authenticated
- If not authenticated, return 401 Unauthorized
- User ID is extracted from session: `context.locals.supabase.auth.getUser()`

### 3. Input Validation
- Validate `id` parameter is a valid UUID format
- Validate `card_id` parameter is a valid UUID format
- If validation fails, return 400 Bad Request with details

### 4. Service Layer Processing

**Step 4.1: Fetch Deck with Type Determination**
- Query `decks` table to fetch deck with given `id`
- Verify deck belongs to authenticated user (via RLS)
- If deck not found or user doesn't own it, return 404 Not Found

**Step 4.2: Determine Deck Type**
- Check if deck name starts with "🔍 " prefix (dynamic deck indicator)
- Parse deck description for filter configuration (JSON)
- Determine if deck type is 'manual' or 'dynamic'

**Step 4.3: Validate Deck Type**
- If deck type is 'dynamic', return 400 Bad Request
- Dynamic decks cannot have cards manually removed

**Step 4.4: Verify Card Exists**
- Query `flashcards` table to verify card with `card_id` exists
- Verify card belongs to authenticated user (via RLS)
- If card not found or user doesn't own it, return 404 Not Found

**Step 4.5: Verify Association Exists**
- Query `card_decks` table for association between `card_id` and `deck_id`
- Verify association exists (via RLS)
- If association not found, return 404 Not Found with message "Card is not in this deck"

**Step 4.6: Delete Association**
- Delete row from `card_decks` table where `card_id` and `deck_id` match
- RLS policies ensure user can only delete their own associations
- Database cascade rules: `ON DELETE CASCADE` (handled automatically)

**Step 4.7: Get Updated Card Count**
- Count remaining cards in the deck from `card_decks` table
- Filter by `deck_id` and ensure cards are not archived

### 5. Response Construction
- Build `RemoveCardFromDeckResponseDTO` with:
  - `success: true`
  - `message: "Card removed from deck"`
  - `card_count`: updated count from database
- Return response with 200 OK status

### 6. Error Handling
- Catch database errors and return 500 Internal Server Error
- Log errors for debugging purposes
- Never expose internal error details to client

## 6. Security Considerations

### Authentication
- **Requirement**: User must be authenticated
- **Implementation**: Astro middleware verifies session cookie
- **Enforcement**: Extract user from `context.locals.supabase.auth.getUser()`
- **Failure**: Return 401 Unauthorized if no valid session

### Authorization
- **Requirement**: User can only remove cards from their own decks
- **Implementation**: Row Level Security (RLS) policies on database tables
- **Policies Applied**:
  - `decks` table: `decks_select_authenticated` - `USING (user_id = auth.uid())`
  - `flashcards` table: `flashcards_select_authenticated` - `USING (user_id = auth.uid())`
  - `card_decks` table: `card_decks_delete_authenticated` - Checks both deck and card ownership
- **Enforcement**: Database level - queries automatically filtered by RLS
- **Failure**: Return 404 Not Found (prevents information disclosure)

### Input Validation
- **UUID Format Validation**:
  - Use Zod schema to validate UUID format
  - Prevents SQL injection attacks
  - Validates before any database queries
  
```typescript
const paramsSchema = z.object({
  id: z.string().uuid(),
  card_id: z.string().uuid()
});
```

### Business Logic Validation
- **Deck Type Check**:
  - Ensure deck is manual type before deletion
  - Prevents logical errors in dynamic decks
  - Returns 400 Bad Request if violated

### RLS Policy Enforcement
The `card_decks` DELETE policy ensures proper authorization:

```sql
CREATE POLICY "card_decks_delete_authenticated" ON card_decks
  FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM flashcards WHERE id = card_decks.card_id AND user_id = auth.uid()) AND
    EXISTS (SELECT 1 FROM decks WHERE id = card_decks.deck_id AND user_id = auth.uid())
  );
```

This policy ensures:
1. The card belongs to the authenticated user
2. The deck belongs to the authenticated user
3. Both conditions must be true for deletion to succeed

### Data Integrity
- **Foreign Key Constraints**: Enforced at database level
- **Cascade Rules**: `ON DELETE CASCADE` for deck and card deletions
- **Atomic Operations**: Database transaction ensures consistency

### Error Response Security
- **Information Disclosure Prevention**:
  - Return generic 404 for authorization failures
  - Don't reveal whether deck/card exists if user doesn't own it
  - Don't expose internal error details
  - Log detailed errors server-side only

## 7. Error Handling

### Error Categories

#### 1. Authentication Errors (401)
**Cause**: User not authenticated or session expired

**Detection**:
```typescript
const { data: { user }, error } = await supabase.auth.getUser();
if (error || !user) {
  // Handle authentication error
}
```

**Response**:
```typescript
return new Response(
  JSON.stringify({
    error: {
      code: 'UNAUTHORIZED',
      message: 'Authentication required'
    },
    timestamp: new Date().toISOString()
  }),
  { status: 401, headers: { 'Content-Type': 'application/json' } }
);
```

#### 2. Validation Errors (400)
**Cause**: Invalid UUID format in path parameters

**Detection**:
```typescript
const result = paramsSchema.safeParse(params);
if (!result.success) {
  // Handle validation error
}
```

**Response**:
```typescript
return new Response(
  JSON.stringify({
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Invalid UUID format',
      details: {
        field: 'id', // or 'card_id'
        issues: result.error.errors
      }
    },
    timestamp: new Date().toISOString()
  }),
  { status: 400, headers: { 'Content-Type': 'application/json' } }
);
```

#### 3. Business Logic Errors (400)
**Cause**: Attempting to remove card from dynamic deck

**Detection**:
```typescript
const deckType = determineDeckType(deck);
if (deckType === 'dynamic') {
  // Handle invalid deck type error
}
```

**Response**:
```typescript
return new Response(
  JSON.stringify({
    error: {
      code: 'INVALID_DECK_TYPE',
      message: 'Cannot manually remove cards from dynamic decks'
    },
    timestamp: new Date().toISOString()
  }),
  { status: 400, headers: { 'Content-Type': 'application/json' } }
);
```

#### 4. Not Found Errors (404)
**Cause**: Deck, card, or association doesn't exist or user lacks access

**4.1 Deck Not Found**
```typescript
const { data: deck, error } = await supabase
  .from('decks')
  .select('*')
  .eq('id', id)
  .single();

if (error || !deck) {
  return new Response(
    JSON.stringify({
      error: {
        code: 'DECK_NOT_FOUND',
        message: 'Deck not found or access denied'
      },
      timestamp: new Date().toISOString()
    }),
    { status: 404, headers: { 'Content-Type': 'application/json' } }
  );
}
```

**4.2 Card Not Found**
```typescript
const { data: card, error } = await supabase
  .from('flashcards')
  .select('id')
  .eq('id', card_id)
  .single();

if (error || !card) {
  return new Response(
    JSON.stringify({
      error: {
        code: 'CARD_NOT_FOUND',
        message: 'Card not found or access denied'
      },
      timestamp: new Date().toISOString()
    }),
    { status: 404, headers: { 'Content-Type': 'application/json' } }
  );
}
```

**4.3 Association Not Found**
```typescript
const { data: association, error } = await supabase
  .from('card_decks')
  .select('*')
  .eq('deck_id', id)
  .eq('card_id', card_id)
  .single();

if (error || !association) {
  return new Response(
    JSON.stringify({
      error: {
        code: 'ASSOCIATION_NOT_FOUND',
        message: 'Card is not in this deck'
      },
      timestamp: new Date().toISOString()
    }),
    { status: 404, headers: { 'Content-Type': 'application/json' } }
  );
}
```

#### 5. Database Errors (500)
**Cause**: Unexpected database failures, connection issues

**Detection**:
```typescript
try {
  // Database operations
} catch (error) {
  console.error('Database error:', error);
  // Handle internal error
}
```

**Response**:
```typescript
return new Response(
  JSON.stringify({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred'
    },
    timestamp: new Date().toISOString()
  }),
  { status: 500, headers: { 'Content-Type': 'application/json' } }
);
```

**Logging**: Log full error details server-side for debugging

### Error Handling Best Practices

1. **Early Returns**: Handle errors and edge cases at the beginning
2. **Guard Clauses**: Use guard clauses to validate preconditions
3. **Specific Error Codes**: Use descriptive error codes for client handling
4. **Security**: Don't expose sensitive information in error messages
5. **Logging**: Log detailed errors server-side for debugging
6. **User-Friendly Messages**: Provide clear, actionable error messages
7. **Consistent Format**: Follow ErrorResponse interface for all errors

## 8. Performance Considerations

### Database Query Optimization

**1. RLS Policy Performance**
- RLS policies add subqueries to each query
- Index on `user_id` columns ensures fast filtering
- Existing indexes:
  - `decks`: `idx_decks_user` on `(user_id, is_archived, created_at DESC)`
  - `flashcards`: `idx_flashcards_user_archived` on `(user_id, is_archived, created_at DESC)`
  - `card_decks`: Composite primary key `(card_id, deck_id)`

**2. Single SELECT Queries**
- Minimize number of database round trips
- Use `.single()` for operations expecting one row
- Fetch only required columns with `.select()`

**3. Count Query Optimization**
```typescript
// Efficient count query after deletion
const { count } = await supabase
  .from('card_decks')
  .select('*', { count: 'exact', head: true })
  .eq('deck_id', id);
```
- Use `head: true` to skip returning data
- Use `count: 'exact'` for accurate count
- Index on `deck_id` in `card_decks` ensures fast count

### Caching Strategy

**Not Applicable**: This is a write operation (DELETE) that modifies data. No caching should be applied.

**Cache Invalidation**: If deck lists are cached on the client:
- Return updated `card_count` in response
- Client should update local cache with new count
- Consider returning `Last-Modified` header for cache validation

### Network Optimization

**1. Response Size**
- Response payload is minimal (~60 bytes)
- Only returns success status, message, and count
- No unnecessary data transferred

**2. Connection Reuse**
- Supabase client maintains connection pool
- No need for manual connection management
- Keep-Alive headers automatically handled

### Transaction Management

**Not Required**: Single DELETE operation is atomic by default
- No need for explicit transaction
- Database handles atomicity automatically
- RLS policies enforced within the same query context

### Potential Bottlenecks

**1. RLS Policy Subqueries**
- **Impact**: Low - indexes on `user_id` columns
- **Mitigation**: Already optimized with proper indexes

**2. Count Query After Deletion**
- **Impact**: Low - indexed `deck_id` in `card_decks`
- **Mitigation**: Use `head: true` to skip data fetch

**3. Multiple Sequential Queries**
- **Impact**: Medium - 4 separate queries (deck, card, association, count)
- **Mitigation**: Could combine some queries, but clarity vs. performance tradeoff
- **Acceptable**: For typical usage, sequential queries are fast enough (<50ms total)

**4. Network Latency**
- **Impact**: Variable - depends on client-server distance
- **Mitigation**: Use CDN for API endpoints if possible
- **Acceptable**: Single round-trip for deletion

### Monitoring Metrics

**Recommended Metrics to Track**:
1. Average response time (target: <100ms)
2. P95 response time (target: <200ms)
3. Error rate by status code
4. Database query time breakdown
5. RLS policy evaluation time

### Optimization Opportunities

**Current Implementation**: Suitable for typical usage
**Future Optimizations** (if needed):
1. Combine deck and card existence checks in single query
2. Add database function for atomic check-and-delete
3. Implement soft delete if hard delete becomes bottleneck
4. Add query result caching with short TTL (Redis)

**Recommendation**: Implement current design first, optimize based on real-world metrics.

## 9. Implementation Steps

### Step 1: Create Zod Validation Schema
**File**: `src/pages/api/decks/[id]/cards/[card_id].ts`

Create validation schema for path parameters:

```typescript
import { z } from 'zod';

const pathParamsSchema = z.object({
  id: z.string().uuid('Invalid deck ID format'),
  card_id: z.string().uuid('Invalid card ID format')
});
```

**Purpose**: Validate UUID format before processing
**Error Handling**: Return 400 Bad Request if validation fails

### Step 2: Set Up Astro Endpoint Handler
**File**: `src/pages/api/decks/[id]/cards/[card_id].ts`

Create DELETE handler with proper Astro configuration:

```typescript
import type { APIRoute } from 'astro';

export const prerender = false;

export const DELETE: APIRoute = async (context) => {
  // Implementation in next steps
};
```

**Configuration**:
- `prerender = false`: Disable static generation
- Export DELETE function for HTTP DELETE method
- Use APIRoute type for type safety

### Step 3: Implement Authentication Check
**Inside DELETE handler**

Extract and verify authenticated user:

```typescript
const supabase = context.locals.supabase;

const { data: { user }, error: authError } = await supabase.auth.getUser();

if (authError || !user) {
  return new Response(
    JSON.stringify({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required'
      },
      timestamp: new Date().toISOString()
    }),
    { 
      status: 401, 
      headers: { 'Content-Type': 'application/json' } 
    }
  );
}
```

**Purpose**: Ensure user is authenticated before proceeding
**Security**: Use supabase from context.locals (per backend rules)

### Step 4: Extract and Validate Path Parameters
**Inside DELETE handler**

Extract parameters from URL and validate:

```typescript
const { id, card_id } = context.params;

const paramsValidation = pathParamsSchema.safeParse({ id, card_id });

if (!paramsValidation.success) {
  const firstError = paramsValidation.error.errors[0];
  return new Response(
    JSON.stringify({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid parameter format',
        details: {
          field: firstError.path[0],
          issue: firstError.message
        }
      },
      timestamp: new Date().toISOString()
    }),
    { 
      status: 400, 
      headers: { 'Content-Type': 'application/json' } 
    }
  );
}

const { id: deckId, card_id: cardId } = paramsValidation.data;
```

**Purpose**: Validate UUID format and extract clean values
**Error Handling**: Return 400 with specific validation error

### Step 5: Create Deck Service Function - Remove Card
**File**: `src/lib/services/deck.service.ts`

Add or update service function for removing cards:

```typescript
import type { SupabaseClient } from '@/db/supabase.client';
import type { DeckType } from '@/types';

interface RemoveCardFromDeckResult {
  success: boolean;
  cardCount: number;
  error?: {
    code: string;
    message: string;
    status: number;
  };
}

export async function removeCardFromDeck(
  supabase: SupabaseClient,
  deckId: string,
  cardId: string
): Promise<RemoveCardFromDeckResult> {
  // Implementation in next steps
}
```

**Purpose**: Encapsulate business logic in reusable service
**Return**: Result object with success status and card count

### Step 6: Implement Deck Existence and Type Validation
**Inside removeCardFromDeck function**

Fetch deck and validate type:

```typescript
// Fetch deck
const { data: deck, error: deckError } = await supabase
  .from('decks')
  .select('id, name, description, is_archived')
  .eq('id', deckId)
  .eq('is_archived', false)
  .single();

if (deckError || !deck) {
  return {
    success: false,
    cardCount: 0,
    error: {
      code: 'DECK_NOT_FOUND',
      message: 'Deck not found or access denied',
      status: 404
    }
  };
}

// Determine deck type
const deckType = determineDeckType(deck);

if (deckType === 'dynamic') {
  return {
    success: false,
    cardCount: 0,
    error: {
      code: 'INVALID_DECK_TYPE',
      message: 'Cannot manually remove cards from dynamic decks',
      status: 400
    }
  };
}
```

**RLS Policy**: `decks_select_authenticated` ensures user ownership
**Business Logic**: Reject operation on dynamic decks

### Step 7: Implement Helper Function - Determine Deck Type
**File**: `src/lib/services/deck.service.ts`

Create helper to determine if deck is manual or dynamic:

```typescript
function determineDeckType(deck: {
  name: string;
  description: string | null;
}): DeckType {
  // Dynamic decks have 🔍 prefix and filter in description
  if (deck.name.startsWith('🔍 ')) {
    try {
      if (deck.description) {
        const parsed = JSON.parse(deck.description);
        if (parsed.filter && Array.isArray(parsed.filter.tag_ids)) {
          return 'dynamic';
        }
      }
    } catch {
      // Invalid JSON or no filter - treat as manual
    }
  }
  return 'manual';
}
```

**Convention**: Dynamic decks identified by prefix and JSON filter
**Fallback**: Treat ambiguous decks as manual

### Step 8: Implement Card Existence Validation
**Inside removeCardFromDeck function**

Verify card exists and belongs to user:

```typescript
const { data: card, error: cardError } = await supabase
  .from('flashcards')
  .select('id')
  .eq('id', cardId)
  .eq('is_archived', false)
  .single();

if (cardError || !card) {
  return {
    success: false,
    cardCount: 0,
    error: {
      code: 'CARD_NOT_FOUND',
      message: 'Card not found or access denied',
      status: 404
    }
  };
}
```

**RLS Policy**: `flashcards_select_authenticated` ensures user ownership
**Filter**: Only non-archived cards

### Step 9: Verify Card-Deck Association Exists
**Inside removeCardFromDeck function**

Check if card is actually in the deck:

```typescript
const { data: association, error: associationError } = await supabase
  .from('card_decks')
  .select('card_id, deck_id')
  .eq('deck_id', deckId)
  .eq('card_id', cardId)
  .single();

if (associationError || !association) {
  return {
    success: false,
    cardCount: 0,
    error: {
      code: 'ASSOCIATION_NOT_FOUND',
      message: 'Card is not in this deck',
      status: 404
    }
  };
}
```

**RLS Policy**: `card_decks_select_authenticated` ensures both deck and card ownership
**Specific Error**: Different error code for missing association

### Step 10: Delete Card-Deck Association
**Inside removeCardFromDeck function**

Remove the association from database:

```typescript
const { error: deleteError } = await supabase
  .from('card_decks')
  .delete()
  .eq('deck_id', deckId)
  .eq('card_id', cardId);

if (deleteError) {
  console.error('Failed to remove card from deck:', deleteError);
  return {
    success: false,
    cardCount: 0,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to remove card from deck',
      status: 500
    }
  };
}
```

**RLS Policy**: `card_decks_delete_authenticated` enforces authorization
**Error Logging**: Log delete failures for debugging
**Atomicity**: Single DELETE operation is atomic

### Step 11: Get Updated Card Count
**Inside removeCardFromDeck function**

Count remaining cards in the deck:

```typescript
const { count, error: countError } = await supabase
  .from('card_decks')
  .select('*', { count: 'exact', head: true })
  .eq('deck_id', deckId);

if (countError) {
  console.error('Failed to count cards:', countError);
  // Non-critical error - return 0 as fallback
}

const cardCount = count ?? 0;
```

**Optimization**: Use `head: true` to skip fetching data
**Fallback**: Return 0 if count query fails (non-critical)
**Performance**: Index on `deck_id` ensures fast count

### Step 12: Return Success Result
**Inside removeCardFromDeck function**

Return successful result with updated count:

```typescript
return {
  success: true,
  cardCount,
};
```

### Step 13: Call Service from Endpoint Handler
**Inside DELETE handler in endpoint file**

Call the service function and handle result:

```typescript
try {
  const result = await removeCardFromDeck(supabase, deckId, cardId);

  if (!result.success) {
    return new Response(
      JSON.stringify({
        error: {
          code: result.error!.code,
          message: result.error!.message
        },
        timestamp: new Date().toISOString()
      }),
      { 
        status: result.error!.status, 
        headers: { 'Content-Type': 'application/json' } 
      }
    );
  }

  const response: RemoveCardFromDeckResponseDTO = {
    success: true,
    message: 'Card removed from deck',
    card_count: result.cardCount
  };

  return new Response(
    JSON.stringify(response),
    { 
      status: 200, 
      headers: { 'Content-Type': 'application/json' } 
    }
  );
} catch (error) {
  console.error('Unexpected error in DELETE /api/decks/:id/cards/:card_id:', error);
  
  return new Response(
    JSON.stringify({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred'
      },
      timestamp: new Date().toISOString()
    }),
    { 
      status: 500, 
      headers: { 'Content-Type': 'application/json' } 
    }
  );
}
```

**Error Handling**: Handle both service errors and unexpected exceptions
**Type Safety**: Use RemoveCardFromDeckResponseDTO for response
**Logging**: Log unexpected errors for debugging

### Step 14: Add Import Statements
**File**: `src/pages/api/decks/[id]/cards/[card_id].ts`

Add all necessary imports at the top:

```typescript
import type { APIRoute } from 'astro';
import { z } from 'zod';
import type { RemoveCardFromDeckResponseDTO } from '@/types';
import { removeCardFromDeck } from '@/lib/services/deck.service';
```

**Organization**: Group imports by source (astro, external, internal)

### Step 15: Export Type Definitions
**File**: `src/lib/services/deck.service.ts`

Ensure all types are properly exported:

```typescript
export type { RemoveCardFromDeckResult };
```

**Purpose**: Make service types available for testing and reuse

### Step 16: Add JSDoc Comments
**Files**: Both endpoint and service files

Add comprehensive documentation:

```typescript
/**
 * DELETE /api/decks/:id/cards/:card_id
 * 
 * Removes a card from a manual deck by deleting the association in the
 * card_decks junction table.
 * 
 * @param context - Astro API context
 * @returns Response with updated card count or error
 * 
 * @example
 * // Success response (200)
 * {
 *   "success": true,
 *   "message": "Card removed from deck",
 *   "card_count": 47
 * }
 * 
 * @throws {401} Unauthorized - User not authenticated
 * @throws {400} Bad Request - Invalid UUID or dynamic deck
 * @throws {404} Not Found - Deck, card, or association not found
 * @throws {500} Internal Server Error - Database error
 */
```

**Purpose**: Provide clear documentation for developers
**Format**: Follow JSDoc standard conventions

### Step 17: Verify File Structure
**Expected Files**:

```
src/
├── pages/
│   └── api/
│       └── decks/
│           └── [id]/
│               └── cards/
│                   └── [card_id].ts  (new file)
├── lib/
│   └── services/
│       └── deck.service.ts  (updated)
└── types.ts  (existing)
```

**Routing**: Astro file-based routing handles nested dynamic paths
**Separation**: Endpoint handles HTTP, service handles business logic

### Step 18: Run Linter and Fix Issues
**Command**:

```bash
npm run lint
```

**Fix Common Issues**:
- Import order
- Unused variables
- Type annotations
- Formatting

**Auto-fix**:
```bash
npm run lint:fix
```

### Step 19: Test Endpoint Manually
**Prerequisites**:
- Development server running
- Authenticated user session
- Existing manual deck with cards

**Test Scenarios**:

**1. Successful Card Removal**
```bash
curl -X DELETE http://localhost:4321/api/decks/{deck_id}/cards/{card_id} \
  -H "Cookie: session=..." \
  -v
```
Expected: 200 OK with updated card count

**2. Invalid UUID Format**
```bash
curl -X DELETE http://localhost:4321/api/decks/invalid-uuid/cards/123 \
  -H "Cookie: session=..." \
  -v
```
Expected: 400 Bad Request with validation error

**3. Unauthenticated Request**
```bash
curl -X DELETE http://localhost:4321/api/decks/{deck_id}/cards/{card_id} \
  -v
```
Expected: 401 Unauthorized

**4. Dynamic Deck**
```bash
# Use deck_id of a dynamic deck
curl -X DELETE http://localhost:4321/api/decks/{dynamic_deck_id}/cards/{card_id} \
  -H "Cookie: session=..." \
  -v
```
Expected: 400 Bad Request with deck type error

**5. Non-existent Association**
```bash
# Use card_id that's not in the deck
curl -X DELETE http://localhost:4321/api/decks/{deck_id}/cards/{other_card_id} \
  -H "Cookie: session=..." \
  -v
```
Expected: 404 Not Found with association error

**6. Access to Other User's Deck**
```bash
# Use deck_id belonging to different user
curl -X DELETE http://localhost:4321/api/decks/{other_user_deck_id}/cards/{card_id} \
  -H "Cookie: session=..." \
  -v
```
Expected: 404 Not Found (RLS policy blocks access)

### Step 20: Verify Database State
**After Successful Deletion**:

Check database to verify:

```sql
-- Verify association is deleted
SELECT * FROM card_decks 
WHERE deck_id = 'deck-uuid' AND card_id = 'card-uuid';
-- Should return no rows

-- Verify deck still exists
SELECT * FROM decks WHERE id = 'deck-uuid';
-- Should return deck row

-- Verify card still exists
SELECT * FROM flashcards WHERE id = 'card-uuid';
-- Should return card row

-- Verify card count
SELECT COUNT(*) FROM card_decks WHERE deck_id = 'deck-uuid';
-- Should match card_count in response
```

**Purpose**: Ensure only the association is deleted, not the card or deck

### Step 21: Update API Documentation
**File**: `.ai/api-plan.md`

Update implementation status:

```markdown
#### DELETE /api/decks/:id/cards/:card_id
Status: ✅ Implemented

Implementation Details:
- File: `src/pages/api/decks/[id]/cards/[card_id].ts`
- Service: `src/lib/services/deck.service.ts#removeCardFromDeck`
- Validation: Zod schema for UUID parameters
- RLS: Enforced via card_decks delete policy
- Error Codes: UNAUTHORIZED, VALIDATION_ERROR, INVALID_DECK_TYPE, 
               DECK_NOT_FOUND, CARD_NOT_FOUND, ASSOCIATION_NOT_FOUND,
               INTERNAL_SERVER_ERROR
```

### Step 22: Create Integration Test (Optional)
**File**: `tests/api/decks/remove-card.test.ts`

Create automated test suite:

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { createTestClient } from '@/tests/utils/test-client';

describe('DELETE /api/decks/:id/cards/:card_id', () => {
  // Test implementation
});
```

**Test Coverage**:
- Successful card removal
- UUID validation
- Authentication check
- Authorization check (RLS)
- Deck type validation
- Association existence check
- Error responses

### Step 23: Review and Refactor
**Code Review Checklist**:
- [ ] All error cases handled
- [ ] Early returns for error conditions
- [ ] Type safety throughout
- [ ] Proper logging for debugging
- [ ] RLS policies enforced
- [ ] No SQL injection vulnerabilities
- [ ] Clean, readable code
- [ ] JSDoc comments complete
- [ ] No hardcoded values
- [ ] Proper error messages

**Refactoring Opportunities**:
- Extract common error response builder
- Create shared UUID validation schema
- Add helper for consistent error logging

### Step 24: Final Testing
**Complete Test Suite**:

Run all tests to ensure no regressions:

```bash
# Type checking
npm run type-check

# Linting
npm run lint

# Unit tests
npm run test

# Integration tests
npm run test:integration

# E2E tests (if available)
npm run test:e2e
```

**Manual Testing**:
- Test all error scenarios
- Test with multiple users
- Test with large decks
- Test concurrent deletions
- Verify response times

### Implementation Complete

The endpoint is now fully implemented and ready for production use.

**Summary of Created/Modified Files**:
1. `src/pages/api/decks/[id]/cards/[card_id].ts` - New endpoint file
2. `src/lib/services/deck.service.ts` - Updated service file
3. `.ai/api-plan.md` - Updated documentation

**Security Measures Implemented**:
- Authentication required
- RLS policies enforced
- UUID validation
- Deck type validation
- Error message security

**Performance Optimizations**:
- Indexed queries
- Minimal data transfer
- Efficient count query
- Single DELETE operation

The implementation follows all guidelines from the tech stack, implementation rules, and database plan.
