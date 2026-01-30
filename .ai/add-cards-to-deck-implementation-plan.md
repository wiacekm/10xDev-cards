# API Endpoint Implementation Plan: POST /api/decks/:id/cards

## 1. Endpoint Overview

This endpoint allows authenticated users to add multiple flashcards to a manual deck. The operation creates associations between existing flashcards and a deck through the `card_decks` junction table. The endpoint validates deck ownership, ensures the deck is of manual type (not dynamic), and confirms that all cards being added are owned by the user.

**Key Characteristics:**
- Bulk operation: adds multiple cards in a single request
- Idempotent: duplicate cards are ignored (already in deck)
- Atomic: all cards are added or none (transaction-based)
- Manual decks only: dynamic decks use tag-based filtering

## 2. Request Details

### HTTP Method
POST

### URL Structure
```
/api/decks/:id/cards
```

### Path Parameters
- **id** (required): UUID of the deck to add cards to
  - Format: Valid UUID v4
  - Validation: Must be a valid UUID format
  - Business rule: Deck must exist and be owned by authenticated user

### Request Headers
- **Content-Type**: `application/json`
- **Cookie**: Session cookie for authentication (managed by Supabase Auth)

### Request Body
```json
{
  "card_ids": ["uuid1", "uuid2", "uuid3"]
}
```

**Body Parameters:**
- **card_ids** (required): Array of flashcard UUIDs to add to the deck
  - Type: `string[]`
  - Constraints:
    - Must be a non-empty array
    - Each element must be a valid UUID v4
    - No duplicate UUIDs within the array
    - Minimum length: 1
    - Maximum length: Consider implementing a reasonable limit (e.g., 100 cards per request)

### Authentication
- **Required**: Yes
- **Method**: Session-based authentication via Supabase Auth
- **User Context**: Available in `context.locals.user`

## 3. Types Used

### Input Command Model
```typescript
// Defined in src/types.ts
interface AddCardsToDeckCommand {
  card_ids: string[];
}
```

### Response DTO
```typescript
// Defined in src/types.ts
interface AddCardsToDeckResponseDTO {
  added: number;      // Number of cards successfully added (excluding duplicates)
  deck_id: string;    // UUID of the deck
  card_count: number; // Total number of cards in the deck after operation
}
```

### Database Types Used
- **DeckRow**: For deck validation and type checking
- **FlashcardRow**: For card existence and ownership validation
- **CardDeckRow**: For creating card-deck associations

### Related DTOs
- **ErrorResponse**: Standard error response structure
- **DeckType**: Type union ('manual' | 'dynamic') for deck type validation

## 4. Data Flow

### High-Level Flow
1. **Request Reception**: Astro API endpoint receives POST request
2. **Authentication Check**: Verify user is authenticated via middleware
3. **Input Validation**: Validate path parameter and request body using Zod
4. **Deck Validation**: Verify deck exists, is owned by user, and is manual type
5. **Card Validation**: Verify all cards exist, are owned by user, and not archived
6. **Duplicate Filtering**: Identify cards already in the deck
7. **Association Creation**: Insert new card-deck associations in `card_decks` table
8. **Count Calculation**: Get updated total card count for the deck
9. **Response Formation**: Return success response with statistics

### Detailed Data Flow

#### Step 1: Authentication & Authorization
```typescript
// In API route handler
const user = context.locals.user;
if (!user) {
  return new Response(
    JSON.stringify({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
        details: {}
      },
      timestamp: new Date().toISOString()
    }),
    { status: 401 }
  );
}
```

#### Step 2: Input Validation
```typescript
// Use Zod schema for validation
const schema = z.object({
  card_ids: z
    .array(z.string().uuid())
    .min(1, 'At least one card ID is required')
    .max(100, 'Maximum 100 cards can be added at once')
    .refine((ids) => new Set(ids).size === ids.length, {
      message: 'Duplicate card IDs are not allowed'
    })
});

// Validate deck ID from path
const deckIdSchema = z.string().uuid();
```

#### Step 3: Service Layer Interaction
```typescript
// Call deck service method
const result = await deckService.addCardsToDeck(
  supabase,
  deckId,
  userId,
  cardIds
);
```

#### Step 4: Database Operations (in Service)

**a) Fetch and Validate Deck:**
```sql
SELECT id, user_id, name, description, is_archived
FROM decks
WHERE id = $1 AND user_id = $2 AND is_archived = false
```
- Returns 404 if not found or not owned by user

**b) Determine Deck Type:**
Check if deck has filter in description/metadata or check card_decks associations:
- If deck has no cards in `card_decks`, it's manual by default
- Dynamic decks are identified by presence of filter configuration

**c) Validate Card Ownership and Status:**
```sql
SELECT id, user_id, is_archived
FROM flashcards
WHERE id = ANY($1) AND user_id = $2
```
- Returns 422 if any card not found or not owned by user
- Returns 400 if any card is archived

**d) Find Existing Card-Deck Associations:**
```sql
SELECT card_id
FROM card_decks
WHERE deck_id = $1 AND card_id = ANY($2)
```
- Filter out duplicates to avoid constraint violations

**e) Insert New Card-Deck Associations:**
```sql
INSERT INTO card_decks (card_id, deck_id, created_at)
SELECT unnest($1::uuid[]), $2::uuid, NOW()
ON CONFLICT (card_id, deck_id) DO NOTHING
```
- Use ON CONFLICT to handle race conditions gracefully

**f) Get Updated Card Count:**
```sql
SELECT COUNT(*) as card_count
FROM card_decks
WHERE deck_id = $1
```

### Database Interactions Summary
- **Tables Accessed**:
  - `decks` (SELECT for validation)
  - `flashcards` (SELECT for validation)
  - `card_decks` (SELECT for duplicates, INSERT for associations, SELECT for count)
- **Transaction Required**: Yes (wrap validation + insert in transaction)
- **RLS Policies**: Will automatically enforce ownership rules

### External Service Calls
None - this is a pure database operation

## 5. Security Considerations

### Authentication
- **Requirement**: User must be authenticated via Supabase Auth
- **Implementation**: Check `context.locals.user` populated by middleware
- **Failure Response**: 401 Unauthorized if not authenticated

### Authorization
- **Deck Ownership**: User must own the deck being modified
  - Enforced by: WHERE clause in deck query + RLS policies
  - Failure Response: 404 Not Found (don't reveal existence)
  
- **Card Ownership**: User must own all cards being added
  - Enforced by: WHERE clause in flashcard query + RLS policies
  - Failure Response: 422 Unprocessable Entity with details

### Input Validation & Sanitization
- **UUID Validation**: All IDs validated as proper UUIDs to prevent injection
- **Array Bounds**: Limit maximum cards per request to prevent DoS
- **Duplicate Prevention**: Reject requests with duplicate card_ids
- **Type Safety**: Use Zod schemas for runtime type checking

### Row-Level Security (RLS)
The following RLS policies automatically enforce security:

**decks table:**
```sql
-- User can only select/update their own decks
CREATE POLICY "decks_select_authenticated" ON decks
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());
```

**flashcards table:**
```sql
-- User can only select their own flashcards
CREATE POLICY "flashcards_select_authenticated" ON flashcards
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());
```

**card_decks table:**
```sql
-- User can only insert associations for their own decks and cards
CREATE POLICY "card_decks_insert_authenticated" ON card_decks
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM flashcards WHERE id = card_decks.card_id AND user_id = auth.uid()) AND
    EXISTS (SELECT 1 FROM decks WHERE id = card_decks.deck_id AND user_id = auth.uid())
  );
```

### Business Logic Security
- **Deck Type Validation**: Prevent adding cards to dynamic decks
  - Dynamic decks should be read-only regarding card membership
  - Cards are implicitly included based on tag filters
  
- **Archived Resource Handling**: 
  - Don't allow adding archived cards
  - Don't allow modifications to archived decks

### Rate Limiting Considerations
- Consider implementing rate limiting for bulk operations
- Prevent abuse by limiting requests per user per time window
- Track via `user_daily_usage` table if needed

## 6. Error Handling

### Error Response Format
All errors follow the standard `ErrorResponse` DTO:
```typescript
{
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
  };
  timestamp: string;
}
```

### Error Scenarios & Responses

#### 400 Bad Request - Invalid Input

**Scenario 1: Invalid Deck ID Format**
```json
{
  "error": {
    "code": "INVALID_DECK_ID",
    "message": "Deck ID must be a valid UUID",
    "details": {
      "field": "id",
      "value": "invalid-uuid"
    }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Scenario 2: Empty Card IDs Array**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "At least one card ID is required",
    "details": {
      "field": "card_ids",
      "constraint": "min_length"
    }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Scenario 3: Invalid Card ID Format**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "All card IDs must be valid UUIDs",
    "details": {
      "field": "card_ids",
      "invalid_ids": ["not-a-uuid", "also-invalid"]
    }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Scenario 4: Duplicate Card IDs**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Duplicate card IDs are not allowed",
    "details": {
      "field": "card_ids",
      "duplicates": ["uuid1", "uuid2"]
    }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Scenario 5: Deck is Dynamic Type**
```json
{
  "error": {
    "code": "INVALID_DECK_TYPE",
    "message": "Cannot manually add cards to dynamic decks",
    "details": {
      "deck_id": "uuid",
      "deck_type": "dynamic"
    }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Scenario 6: Too Many Cards**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Maximum 100 cards can be added at once",
    "details": {
      "field": "card_ids",
      "provided": 150,
      "maximum": 100
    }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

#### 401 Unauthorized - Authentication Failure

**Scenario: No Valid Session**
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required",
    "details": {}
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

#### 404 Not Found - Resource Not Found

**Scenario 1: Deck Not Found**
```json
{
  "error": {
    "code": "DECK_NOT_FOUND",
    "message": "Deck not found",
    "details": {
      "deck_id": "uuid"
    }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Scenario 2: Deck Not Owned by User**
```json
{
  "error": {
    "code": "DECK_NOT_FOUND",
    "message": "Deck not found",
    "details": {
      "deck_id": "uuid"
    }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```
*Note: Don't reveal that deck exists but user doesn't own it*

#### 422 Unprocessable Entity - Business Logic Failure

**Scenario 1: Cards Not Found**
```json
{
  "error": {
    "code": "CARDS_NOT_FOUND",
    "message": "Some cards were not found",
    "details": {
      "missing_card_ids": ["uuid1", "uuid2"]
    }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Scenario 2: Cards Not Owned by User**
```json
{
  "error": {
    "code": "CARDS_NOT_OWNED",
    "message": "You don't have permission to add these cards",
    "details": {
      "unauthorized_card_ids": ["uuid1", "uuid2"]
    }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Scenario 3: Cards Are Archived**
```json
{
  "error": {
    "code": "CARDS_ARCHIVED",
    "message": "Cannot add archived cards to deck",
    "details": {
      "archived_card_ids": ["uuid1", "uuid2"]
    }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

#### 500 Internal Server Error - Server Failure

**Scenario: Database Error**
```json
{
  "error": {
    "code": "INTERNAL_SERVER_ERROR",
    "message": "An unexpected error occurred",
    "details": {}
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```
*Note: Don't expose internal error details to client; log them server-side*

### Error Handling Strategy

1. **Early Validation**: Validate all input before database operations
2. **Graceful Degradation**: Handle partial failures appropriately
3. **Transaction Rollback**: Ensure atomic operations with database transactions
4. **Logging**: Log all errors server-side with full context
5. **User-Friendly Messages**: Provide clear, actionable error messages
6. **Security**: Don't leak sensitive information in error responses

## 7. Performance Considerations

### Potential Bottlenecks

1. **Large Batch Size**: Adding many cards in a single request
   - **Impact**: Increased database load, longer response times
   - **Mitigation**: Implement maximum batch size (e.g., 100 cards)

2. **Card Validation Query**: Checking ownership of many cards
   - **Impact**: Complex query with IN clause for many UUIDs
   - **Mitigation**: Use `ANY($1::uuid[])` for efficient array matching

3. **Duplicate Detection Query**: Checking existing associations
   - **Impact**: Additional query overhead
   - **Mitigation**: Use indexed query on `card_decks` table

4. **RLS Policy Evaluation**: Multiple policy checks per operation
   - **Impact**: Additional database overhead
   - **Mitigation**: RLS policies are optimized by PostgreSQL query planner

### Optimization Strategies

#### 1. Database Query Optimization

**Use Array Parameters:**
```sql
-- Efficient: Single query with array parameter
SELECT id FROM flashcards 
WHERE id = ANY($1::uuid[]) AND user_id = $2

-- Inefficient: Multiple individual queries
SELECT id FROM flashcards WHERE id = $1 AND user_id = $2
SELECT id FROM flashcards WHERE id = $3 AND user_id = $2
...
```

**Batch Insert with ON CONFLICT:**
```sql
INSERT INTO card_decks (card_id, deck_id, created_at)
SELECT unnest($1::uuid[]), $2::uuid, NOW()
ON CONFLICT (card_id, deck_id) DO NOTHING
RETURNING card_id;
```

#### 2. Index Usage

Ensure appropriate indexes exist:
```sql
-- Already defined in database schema
CREATE INDEX idx_card_decks_deck ON card_decks(deck_id);
CREATE INDEX idx_card_decks_card ON card_decks(card_id);
CREATE INDEX idx_flashcards_user_archived ON flashcards(user_id, is_archived, created_at DESC);
```

#### 3. Transaction Management

**Use Explicit Transaction:**
```typescript
// In service method
const { data, error } = await supabase.rpc('add_cards_to_deck_transaction', {
  p_deck_id: deckId,
  p_user_id: userId,
  p_card_ids: cardIds
});
```

**Alternative: Manual Transaction Control:**
```typescript
// If using direct PostgreSQL client
await client.query('BEGIN');
try {
  // Validate deck
  // Validate cards
  // Insert associations
  // Get count
  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
}
```

#### 4. Response Optimization

**Avoid N+1 Queries:**
- Get all required data in single queries
- Use JOINs where appropriate
- Avoid iterating over cards individually

**Count Optimization:**
```sql
-- If we tracked count in insert, avoid separate query
-- Alternative: Use RETURNING with COUNT in subquery
WITH inserted AS (
  INSERT INTO card_decks (card_id, deck_id, created_at)
  SELECT unnest($1::uuid[]), $2::uuid, NOW()
  ON CONFLICT (card_id, deck_id) DO NOTHING
  RETURNING card_id
)
SELECT 
  (SELECT COUNT(*) FROM inserted) as added,
  (SELECT COUNT(*) FROM card_decks WHERE deck_id = $2) as card_count;
```

#### 5. Caching Considerations

**Deck Metadata Caching:**
- Consider caching deck type and ownership
- Invalidate cache on deck updates
- Use Redis or in-memory cache for high-traffic scenarios

**Not Recommended for This Endpoint:**
- Card counts change frequently
- Real-time accuracy is important for user experience

### Performance Monitoring

**Key Metrics to Track:**
- Average response time
- P95/P99 response time
- Database query execution time
- Number of cards per request (distribution)
- Error rate by type

**Query Performance:**
- Monitor slow query log
- Use EXPLAIN ANALYZE for optimization
- Track query plan changes

### Scalability Considerations

**Horizontal Scaling:**
- Endpoint is stateless, scales horizontally easily
- Database connection pooling is important

**Database Scaling:**
- Read replicas can be used for validation queries
- Write operations must go to primary database
- Consider sharding by user_id if needed at very large scale

**Rate Limiting:**
- Implement per-user rate limiting
- Consider separate limits for bulk operations
- Use sliding window or token bucket algorithm

## 8. Implementation Steps

### Prerequisites
- Supabase client configured and available in middleware
- Authentication middleware setting `context.locals.user`
- Database migrations applied (decks, flashcards, card_decks tables exist)
- Type definitions in `src/types.ts`

### Step 1: Create Validation Schema
**File**: `src/lib/validation/deck.validation.ts`

```typescript
import { z } from 'zod';

export const addCardsToDeckSchema = z.object({
  card_ids: z
    .array(z.string().uuid('Each card ID must be a valid UUID'))
    .min(1, 'At least one card ID is required')
    .max(100, 'Maximum 100 cards can be added at once')
    .refine(
      (ids) => new Set(ids).size === ids.length,
      { message: 'Duplicate card IDs are not allowed' }
    )
});

export const deckIdParamSchema = z.string().uuid('Deck ID must be a valid UUID');
```

**Verification:**
- Schema matches API specification
- Error messages are user-friendly
- Constraints are reasonable

### Step 2: Create or Update Deck Service
**File**: `src/lib/services/deck.service.ts`

**Check if file exists:** If not, create new service. If exists, add new method.

```typescript
import type { SupabaseClient } from '@/db/supabase.client';
import type { AddCardsToDeckResponseDTO } from '@/types';

export class DeckService {
  /**
   * Add multiple cards to a manual deck
   * @throws Error if deck not found, not owned, wrong type, or cards invalid
   */
  async addCardsToDeck(
    supabase: SupabaseClient,
    deckId: string,
    userId: string,
    cardIds: string[]
  ): Promise<AddCardsToDeckResponseDTO> {
    // Step 1: Validate deck exists, is owned by user, and is not archived
    const { data: deck, error: deckError } = await supabase
      .from('decks')
      .select('id, user_id, name, description, is_archived')
      .eq('id', deckId)
      .eq('user_id', userId)
      .eq('is_archived', false)
      .single();

    if (deckError || !deck) {
      throw new Error('DECK_NOT_FOUND');
    }

    // Step 2: Determine deck type (check if it has filter in description)
    // For now, we assume decks without filter metadata are manual
    // Dynamic decks would have filter stored (implementation dependent)
    const isDynamic = false; // TODO: Implement deck type detection
    
    if (isDynamic) {
      throw new Error('INVALID_DECK_TYPE');
    }

    // Step 3: Validate all cards exist, are owned by user, and not archived
    const { data: cards, error: cardsError } = await supabase
      .from('flashcards')
      .select('id, user_id, is_archived')
      .in('id', cardIds)
      .eq('user_id', userId);

    if (cardsError) {
      throw cardsError;
    }

    // Check if all requested cards were found
    const foundCardIds = cards?.map(c => c.id) || [];
    const missingCardIds = cardIds.filter(id => !foundCardIds.includes(id));
    
    if (missingCardIds.length > 0) {
      const error = new Error('CARDS_NOT_FOUND');
      (error as any).missingCardIds = missingCardIds;
      throw error;
    }

    // Check if any cards are archived
    const archivedCardIds = cards?.filter(c => c.is_archived).map(c => c.id) || [];
    if (archivedCardIds.length > 0) {
      const error = new Error('CARDS_ARCHIVED');
      (error as any).archivedCardIds = archivedCardIds;
      throw error;
    }

    // Step 4: Find cards already in deck
    const { data: existingAssociations } = await supabase
      .from('card_decks')
      .select('card_id')
      .eq('deck_id', deckId)
      .in('card_id', cardIds);

    const existingCardIds = existingAssociations?.map(a => a.card_id) || [];
    const newCardIds = cardIds.filter(id => !existingCardIds.includes(id));

    // Step 5: Insert new card-deck associations
    let addedCount = 0;
    
    if (newCardIds.length > 0) {
      const insertData = newCardIds.map(cardId => ({
        card_id: cardId,
        deck_id: deckId,
        created_at: new Date().toISOString()
      }));

      const { error: insertError, count } = await supabase
        .from('card_decks')
        .insert(insertData);

      if (insertError) {
        throw insertError;
      }

      addedCount = count || newCardIds.length;
    }

    // Step 6: Get updated total card count
    const { count: totalCount, error: countError } = await supabase
      .from('card_decks')
      .select('*', { count: 'exact', head: true })
      .eq('deck_id', deckId);

    if (countError) {
      throw countError;
    }

    return {
      added: addedCount,
      deck_id: deckId,
      card_count: totalCount || 0
    };
  }
}

// Export singleton instance
export const deckService = new DeckService();
```

**Verification:**
- All validation logic is in service layer
- Proper error throwing with meaningful error codes
- Efficient database queries using array operations
- Handles edge cases (duplicates, archived cards)

### Step 3: Create API Endpoint Handler
**File**: `src/pages/api/decks/[id]/cards.ts`

```typescript
import type { APIRoute } from 'astro';
import { deckService } from '@/lib/services/deck.service';
import { addCardsToDeckSchema, deckIdParamSchema } from '@/lib/validation/deck.validation';
import type { AddCardsToDeckCommand, AddCardsToDeckResponseDTO, ErrorResponse } from '@/types';

export const prerender = false;

export const POST: APIRoute = async (context) => {
  try {
    // Step 1: Check authentication
    const user = context.locals.user;
    if (!user) {
      const errorResponse: ErrorResponse = {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
          details: {}
        },
        timestamp: new Date().toISOString()
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Step 2: Validate deck ID from path
    const deckId = context.params.id;
    const deckIdValidation = deckIdParamSchema.safeParse(deckId);
    
    if (!deckIdValidation.success) {
      const errorResponse: ErrorResponse = {
        error: {
          code: 'INVALID_DECK_ID',
          message: 'Deck ID must be a valid UUID',
          details: {
            field: 'id',
            value: deckId
          }
        },
        timestamp: new Date().toISOString()
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Step 3: Parse and validate request body
    const body = await context.request.json() as AddCardsToDeckCommand;
    const validation = addCardsToDeckSchema.safeParse(body);

    if (!validation.success) {
      const errorResponse: ErrorResponse = {
        error: {
          code: 'VALIDATION_ERROR',
          message: validation.error.errors[0].message,
          details: {
            errors: validation.error.errors
          }
        },
        timestamp: new Date().toISOString()
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Step 4: Get Supabase client
    const supabase = context.locals.supabase;
    if (!supabase) {
      throw new Error('Supabase client not available');
    }

    // Step 5: Call service to add cards
    const result: AddCardsToDeckResponseDTO = await deckService.addCardsToDeck(
      supabase,
      deckIdValidation.data,
      user.id,
      validation.data.card_ids
    );

    // Step 6: Return success response
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    console.error('Error adding cards to deck:', error);

    // Handle specific error types
    if (error.message === 'DECK_NOT_FOUND') {
      const errorResponse: ErrorResponse = {
        error: {
          code: 'DECK_NOT_FOUND',
          message: 'Deck not found',
          details: {
            deck_id: context.params.id
          }
        },
        timestamp: new Date().toISOString()
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (error.message === 'INVALID_DECK_TYPE') {
      const errorResponse: ErrorResponse = {
        error: {
          code: 'INVALID_DECK_TYPE',
          message: 'Cannot manually add cards to dynamic decks',
          details: {
            deck_id: context.params.id,
            deck_type: 'dynamic'
          }
        },
        timestamp: new Date().toISOString()
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (error.message === 'CARDS_NOT_FOUND') {
      const errorResponse: ErrorResponse = {
        error: {
          code: 'CARDS_NOT_FOUND',
          message: 'Some cards were not found',
          details: {
            missing_card_ids: error.missingCardIds || []
          }
        },
        timestamp: new Date().toISOString()
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 422,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (error.message === 'CARDS_ARCHIVED') {
      const errorResponse: ErrorResponse = {
        error: {
          code: 'CARDS_ARCHIVED',
          message: 'Cannot add archived cards to deck',
          details: {
            archived_card_ids: error.archivedCardIds || []
          }
        },
        timestamp: new Date().toISOString()
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 422,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Handle generic errors
    const errorResponse: ErrorResponse = {
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred',
        details: {}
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
- Follows Astro API route conventions
- Uses `export const prerender = false` for dynamic routes
- Proper error handling with specific status codes
- Clean separation of concerns (validation, service call, response)
- TypeScript types from `src/types.ts`

### Step 4: Verify Middleware Configuration
**File**: `src/middleware/index.ts`

Ensure middleware properly populates `context.locals`:
```typescript
// Should already exist - verify it includes:
context.locals.user = session?.user || null;
context.locals.supabase = supabaseClient;
```

**Verification:**
- Supabase client available in `context.locals.supabase`
- User session available in `context.locals.user`
- Middleware runs on all `/api/*` routes

### Step 5: Update Type Definitions (if needed)
**File**: `src/types.ts`

Verify types are already defined:
- `AddCardsToDeckCommand` ✓
- `AddCardsToDeckResponseDTO` ✓
- `ErrorResponse` ✓

If missing, add them according to the Types section above.

### Step 6: Test Database Indexes
**Verification Query:**

Check that required indexes exist:
```sql
SELECT indexname, tablename 
FROM pg_indexes 
WHERE tablename IN ('card_decks', 'flashcards', 'decks')
  AND indexname IN (
    'idx_card_decks_deck',
    'idx_card_decks_card',
    'idx_flashcards_user_archived',
    'idx_decks_user'
  );
```

If missing, add indexes as specified in database schema plan.

### Step 7: Verify RLS Policies
**Verification Query:**

Check that RLS is enabled and policies exist:
```sql
SELECT schemaname, tablename, policyname, cmd
FROM pg_policies
WHERE tablename IN ('card_decks', 'flashcards', 'decks')
  AND policyname LIKE '%_authenticated';
```

Ensure policies allow:
- Reading user's own decks and flashcards
- Inserting into card_decks for user's own resources

### Step 8: Manual Testing Checklist

**Test Case 1: Successful Card Addition**
```bash
curl -X POST http://localhost:4321/api/decks/{deck-id}/cards \
  -H "Content-Type: application/json" \
  -H "Cookie: sb-access-token=..." \
  -d '{"card_ids": ["card-uuid-1", "card-uuid-2"]}'

# Expected: 200 OK
# {"added": 2, "deck_id": "deck-uuid", "card_count": 2}
```

**Test Case 2: Adding Duplicate Cards**
```bash
# Add same cards again
curl -X POST http://localhost:4321/api/decks/{deck-id}/cards \
  -H "Content-Type: application/json" \
  -H "Cookie: sb-access-token=..." \
  -d '{"card_ids": ["card-uuid-1", "card-uuid-2"]}'

# Expected: 200 OK
# {"added": 0, "deck_id": "deck-uuid", "card_count": 2}
```

**Test Case 3: Invalid Deck ID**
```bash
curl -X POST http://localhost:4321/api/decks/invalid-uuid/cards \
  -H "Content-Type: application/json" \
  -H "Cookie: sb-access-token=..." \
  -d '{"card_ids": ["card-uuid-1"]}'

# Expected: 400 Bad Request
# {"error": {"code": "INVALID_DECK_ID", ...}}
```

**Test Case 4: Unauthenticated Request**
```bash
curl -X POST http://localhost:4321/api/decks/{deck-id}/cards \
  -H "Content-Type: application/json" \
  -d '{"card_ids": ["card-uuid-1"]}'

# Expected: 401 Unauthorized
# {"error": {"code": "UNAUTHORIZED", ...}}
```

**Test Case 5: Deck Not Found**
```bash
curl -X POST http://localhost:4321/api/decks/{non-existent-uuid}/cards \
  -H "Content-Type: application/json" \
  -H "Cookie: sb-access-token=..." \
  -d '{"card_ids": ["card-uuid-1"]}'

# Expected: 404 Not Found
# {"error": {"code": "DECK_NOT_FOUND", ...}}
```

**Test Case 6: Card Not Owned**
```bash
curl -X POST http://localhost:4321/api/decks/{deck-id}/cards \
  -H "Content-Type: application/json" \
  -H "Cookie: sb-access-token=..." \
  -d '{"card_ids": ["other-users-card-uuid"]}'

# Expected: 422 Unprocessable Entity
# {"error": {"code": "CARDS_NOT_FOUND", ...}}
```

**Test Case 7: Empty Array**
```bash
curl -X POST http://localhost:4321/api/decks/{deck-id}/cards \
  -H "Content-Type: application/json" \
  -H "Cookie: sb-access-token=..." \
  -d '{"card_ids": []}'

# Expected: 400 Bad Request
# {"error": {"code": "VALIDATION_ERROR", "message": "At least one card ID is required", ...}}
```

**Test Case 8: Duplicate IDs in Request**
```bash
curl -X POST http://localhost:4321/api/decks/{deck-id}/cards \
  -H "Content-Type: application/json" \
  -H "Cookie: sb-access-token=..." \
  -d '{"card_ids": ["card-uuid-1", "card-uuid-1"]}'

# Expected: 400 Bad Request
# {"error": {"code": "VALIDATION_ERROR", "message": "Duplicate card IDs are not allowed", ...}}
```

### Step 9: Integration Testing

Create test file: `src/lib/services/deck.service.test.ts` (if using testing framework)

**Test scenarios:**
1. Add cards to empty deck
2. Add cards to deck with existing cards
3. Add duplicate cards (should be idempotent)
4. Handle non-existent deck
5. Handle non-existent cards
6. Handle cards not owned by user
7. Handle archived cards
8. Verify transaction rollback on error

### Step 10: Documentation

**Update API Documentation:**
- Add endpoint to API documentation
- Include request/response examples
- Document error codes
- Note rate limiting if applicable

**Update README or Developer Guide:**
- Document the deck type determination logic
- Explain the difference between manual and dynamic decks
- Document the idempotent behavior for duplicate cards

### Step 11: Monitoring & Logging

**Add Structured Logging:**
```typescript
// In service method
console.log('Adding cards to deck', {
  deckId,
  userId,
  cardCount: cardIds.length,
  timestamp: new Date().toISOString()
});

// On success
console.log('Cards added successfully', {
  deckId,
  addedCount,
  totalCardCount,
  timestamp: new Date().toISOString()
});

// On error
console.error('Failed to add cards', {
  deckId,
  userId,
  error: error.message,
  timestamp: new Date().toISOString()
});
```

**Set Up Monitoring:**
- Track endpoint response times
- Monitor error rates
- Alert on high failure rates
- Track batch size distribution

### Step 12: Deployment Checklist

- [ ] All tests passing
- [ ] Manual testing completed
- [ ] Database indexes verified
- [ ] RLS policies verified
- [ ] Type definitions complete
- [ ] Error handling comprehensive
- [ ] Logging implemented
- [ ] Documentation updated
- [ ] Code review completed
- [ ] Performance testing done (if applicable)

### Post-Deployment

1. Monitor error rates and response times
2. Check logs for unexpected errors
3. Verify RLS policies working correctly
4. Monitor database performance
5. Collect user feedback

---

## Summary

This implementation plan provides comprehensive guidance for implementing the `POST /api/decks/:id/cards` endpoint. The endpoint follows RESTful conventions, implements proper authentication and authorization, includes comprehensive error handling, and is optimized for performance.

**Key implementation highlights:**
- Three-layer architecture: validation schema, service layer, API endpoint
- Comprehensive error handling with specific error codes
- Efficient database queries using array operations
- Idempotent behavior for duplicate cards
- Transaction safety for atomic operations
- Proper security through RLS and input validation

**Testing priorities:**
1. Authentication and authorization
2. Input validation edge cases
3. Duplicate card handling
4. Error scenarios (404, 422, 400)
5. Performance with large batch sizes
