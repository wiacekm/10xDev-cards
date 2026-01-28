# API Endpoint Implementation Plan: POST /api/flashcards

## 1. Endpoint Overview

**Purpose**: Create a new flashcard manually with user-provided content, optional tags, and optional deck assignments.

**HTTP Method**: POST

**Route**: `/api/flashcards`

**Authentication**: Required (authenticated users only)

**Description**: This endpoint allows authenticated users to manually create a single flashcard with front and back content. Users can optionally associate the flashcard with existing tags and add it to their manual decks. The flashcard is created with default FSRS (Free Spaced Repetition Scheduler) values for a new card.

**Success Response**: 201 Created

**Key Features**:
- Creates flashcard with Markdown support for front and back content
- Initializes FSRS scheduling state with default values
- Supports optional many-to-many relationships with tags and decks
- Returns created flashcard with populated tag references
- Enforces Row Level Security (RLS) through Supabase policies

---

## 2. Request Details

### HTTP Method
POST

### URL Structure
```
/api/flashcards
```

### Headers
- `Content-Type: application/json` (required)
- `Authorization: Bearer <token>` (handled by Supabase session)

### Request Parameters

#### Required Parameters (Body):
- **front** (string)
  - Description: Front content of the flashcard in Markdown format
  - Constraints: Non-empty string, trimmed
  - Example: `"What is TypeScript?"`

- **back** (string)
  - Description: Back content of the flashcard in Markdown format
  - Constraints: Non-empty string, trimmed
  - Example: `"A typed superset of JavaScript"`

#### Optional Parameters (Body):
- **tag_ids** (array of strings)
  - Description: Array of tag UUIDs to associate with the flashcard
  - Constraints: Valid UUID v4 format, tags must exist and be active
  - Default: `[]` (empty array, no tags)
  - Example: `["550e8400-e29b-41d4-a716-446655440000", "6ba7b810-9dad-11d1-80b4-00c04fd430c8"]`

- **deck_ids** (array of strings)
  - Description: Array of manual deck UUIDs to add the flashcard to
  - Constraints: Valid UUID v4 format, decks must exist and belong to authenticated user
  - Default: `[]` (empty array, no deck assignment)
  - Example: `["7c9e6679-7425-40de-944b-e07fc1f90ae7"]`

### Request Body Example
```json
{
  "front": "What is TypeScript?",
  "back": "A typed superset of JavaScript that compiles to plain JavaScript",
  "tag_ids": ["550e8400-e29b-41d4-a716-446655440000"],
  "deck_ids": ["7c9e6679-7425-40de-944b-e07fc1f90ae7"]
}
```

### Minimal Request Body Example
```json
{
  "front": "Question here",
  "back": "Answer here"
}
```

---

## 3. Response Details

### Success Response (201 Created)

**Response Body Structure**: `CreateFlashcardResponseDTO`

#### Response Fields:
- **id** (string): UUID of the created flashcard
- **front** (string): Front content of the flashcard
- **back** (string): Back content of the flashcard
- **tags** (array of TagReference objects): Associated tags with id and name
- **state** (string): FSRS card state, always `"new"` for newly created cards
- **stability** (number): FSRS stability value, default `0`
- **difficulty** (number): FSRS difficulty value, default `0`
- **reps** (number): Number of repetitions, default `0`
- **lapses** (number): Number of lapses, default `0`
- **due** (string | null): Due date for next review, `null` for new cards
- **created_at** (string): ISO 8601 timestamp of creation
- **updated_at** (string): ISO 8601 timestamp of last update

#### Success Response Example
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "front": "What is TypeScript?",
  "back": "A typed superset of JavaScript that compiles to plain JavaScript",
  "tags": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "programming"
    }
  ],
  "state": "new",
  "stability": 0,
  "difficulty": 0,
  "reps": 0,
  "lapses": 0,
  "due": null,
  "created_at": "2026-01-28T10:30:00Z",
  "updated_at": "2026-01-28T10:30:00Z"
}
```

### Error Responses

#### 401 Unauthorized
**Description**: User is not authenticated or session is invalid

**Response Body**:
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required. Please log in to access this resource."
  },
  "timestamp": "2026-01-28T10:30:00Z"
}
```

#### 400 Bad Request
**Description**: Invalid request body structure or missing required fields

**Response Body Examples**:

Missing required field:
```json
{
  "error": {
    "code": "BAD_REQUEST",
    "message": "Invalid request body",
    "details": {
      "front": "Required field missing"
    }
  },
  "timestamp": "2026-01-28T10:30:00Z"
}
```

Invalid data type:
```json
{
  "error": {
    "code": "BAD_REQUEST",
    "message": "Invalid request body",
    "details": {
      "tag_ids": "Expected array, received string"
    }
  },
  "timestamp": "2026-01-28T10:30:00Z"
}
```

#### 422 Unprocessable Entity
**Description**: Request body is valid but business validation failed

**Response Body Examples**:

Invalid tag IDs:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "tag_ids": "One or more tag IDs do not exist or are inactive"
    }
  },
  "timestamp": "2026-01-28T10:30:00Z"
}
```

Invalid deck IDs:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "deck_ids": "One or more deck IDs do not exist or do not belong to you"
    }
  },
  "timestamp": "2026-01-28T10:30:00Z"
}
```

Invalid UUID format:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "tag_ids": "Invalid UUID format"
    }
  },
  "timestamp": "2026-01-28T10:30:00Z"
}
```

#### 500 Internal Server Error
**Description**: Unexpected server error or database failure

**Response Body**:
```json
{
  "error": {
    "code": "INTERNAL_SERVER_ERROR",
    "message": "An unexpected error occurred. Please try again later."
  },
  "timestamp": "2026-01-28T10:30:00Z"
}
```

---

## 4. Types Used

### Command Models (Input)

#### CreateFlashcardCommand
Source: `src/types.ts`

```typescript
export interface CreateFlashcardCommand {
  front: string;
  back: string;
  tag_ids?: string[];
  deck_ids?: string[];
}
```

### Response DTOs (Output)

#### CreateFlashcardResponseDTO
Source: `src/types.ts`

```typescript
export interface CreateFlashcardResponseDTO {
  id: string;
  front: string;
  back: string;
  tags: TagReference[];
  state: CardState;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  due: string | null;
  created_at: string;
  updated_at: string;
}
```

#### TagReference
Source: `src/types.ts`

```typescript
export interface TagReference {
  id: string;
  name: string;
}
```

### Database Types

#### FlashcardInsert
Source: `src/types.ts` (derived from `database.types.ts`)

Used for inserting into the `flashcards` table.

#### CardState Enum
Source: `src/types.ts`

```typescript
export type CardState = 'new' | 'learning' | 'review' | 'relearning';
```

---

## 5. Data Flow

### High-Level Flow Diagram

```
Client Request
    ↓
API Route Handler (/api/flashcards.ts)
    ↓
Authentication Middleware (Supabase Auth)
    ↓ (if authenticated)
Zod Schema Validation (Request Body)
    ↓ (if valid)
FlashcardService.createFlashcard()
    ↓
Database Transaction BEGIN
    ↓
[Step 1] Validate Tags Exist & Active (if tag_ids provided)
    ↓
[Step 2] Validate Decks Exist & Belong to User (if deck_ids provided)
    ↓
[Step 3] Insert into flashcards table
    ↓
[Step 4] Insert into card_tags junction table (if tag_ids provided)
    ↓
[Step 5] Insert into card_decks junction table (if deck_ids provided)
    ↓
[Step 6] Fetch tag details for response
    ↓
Database Transaction COMMIT
    ↓
Format Response (CreateFlashcardResponseDTO)
    ↓
Return 201 Created with Response Body
```

### Detailed Data Flow Steps

#### Step 1: Authentication Check
- Middleware extracts Supabase session from request
- Validates user is authenticated
- Extracts `user_id` from session
- **On Failure**: Return 401 Unauthorized

#### Step 2: Request Body Parsing & Validation
- Parse JSON request body
- Validate using Zod schema:
  - `front`: required, non-empty string, trimmed
  - `back`: required, non-empty string, trimmed
  - `tag_ids`: optional array of valid UUID v4 strings
  - `deck_ids`: optional array of valid UUID v4 strings
- **On Failure**: Return 400 Bad Request with validation details

#### Step 3: Service Layer - Business Logic
Call `FlashcardService.createFlashcard(userId, command)`:

**3.1 Validate Tags (if tag_ids provided)**
- Query `tags` table to verify all tag_ids exist and `is_active = true`
- **On Failure**: Return 422 Unprocessable Entity

**3.2 Validate Decks (if deck_ids provided)**
- Query `decks` table to verify all deck_ids exist and `user_id = authenticated_user_id` and `is_archived = false`
- RLS policy ensures user can only access their own decks
- **On Failure**: Return 422 Unprocessable Entity

**3.3 Begin Database Transaction**

**3.4 Insert Flashcard**
- Insert into `flashcards` table:
  ```typescript
  {
    user_id: userId, // from authenticated session
    front: command.front,
    back: command.back,
    generation_batch_id: null,
    source_metadata: null,
    is_archived: false,
    // FSRS default values for new cards
    state: 'new',
    stability: 0,
    difficulty: 0,
    reps: 0,
    lapses: 0,
    due: null,
    last_review: null
    // created_at, updated_at set by database defaults
  }
  ```
- Retrieve generated flashcard `id`
- **On Failure**: Rollback transaction, return 500 Internal Server Error

**3.5 Insert Tag Associations (if tag_ids provided)**
- Bulk insert into `card_tags` junction table:
  ```typescript
  tag_ids.map(tag_id => ({
    card_id: flashcard.id,
    tag_id: tag_id
  }))
  ```
- **On Failure**: Rollback transaction, return 500 Internal Server Error

**3.6 Insert Deck Associations (if deck_ids provided)**
- Bulk insert into `card_decks` junction table:
  ```typescript
  deck_ids.map(deck_id => ({
    card_id: flashcard.id,
    deck_id: deck_id
  }))
  ```
- **On Failure**: Rollback transaction, return 500 Internal Server Error

**3.7 Fetch Tag Details**
- Query `tags` table via junction table to get full tag information (id, name):
  ```sql
  SELECT t.id, t.name 
  FROM tags t
  INNER JOIN card_tags ct ON t.id = ct.tag_id
  WHERE ct.card_id = <flashcard_id>
  ```
- **On Failure**: Rollback transaction, return 500 Internal Server Error

**3.8 Commit Transaction**
- Commit all changes to database
- **On Failure**: Rollback transaction, return 500 Internal Server Error

#### Step 4: Format Response
- Map database result to `CreateFlashcardResponseDTO`:
  - Include all flashcard fields
  - Include populated `tags` array with TagReference objects
  - Convert timestamps to ISO 8601 format
  - Ensure `due` is null for new cards

#### Step 5: Return Response
- Set HTTP status to 201 Created
- Return formatted JSON response body

### Database Interactions

#### Tables Involved:
1. **flashcards** (primary table)
2. **card_tags** (junction table for tag relationships)
3. **card_decks** (junction table for deck relationships)
4. **tags** (for validation and response data)
5. **decks** (for validation)

#### RLS Policy Enforcement:
- `flashcards_insert_authenticated`: Ensures `user_id = auth.uid()`
- `card_tags_insert_authenticated`: Ensures flashcard belongs to user
- `card_decks_insert_authenticated`: Ensures flashcard and deck belong to user
- `tags_select_authenticated`: Ensures only active tags are accessible
- `decks_select_authenticated`: Ensures only user's own decks are accessible

---

## 6. Security Considerations

### Authentication & Authorization

#### User Authentication
- **Requirement**: Valid Supabase session required
- **Implementation**: Middleware checks `context.locals.supabase.auth.getSession()`
- **Enforcement**: Return 401 if session is invalid or missing

#### User Authorization
- **Requirement**: Users can only create flashcards for themselves
- **Implementation**: Use `user_id` from authenticated session, never from request body
- **Enforcement**: Database RLS policy `flashcards_insert_authenticated` enforces `user_id = auth.uid()`

### Input Validation

#### Schema Validation (Zod)
- **front**: Required, string, min length 1, trimmed
- **back**: Required, string, min length 1, trimmed
- **tag_ids**: Optional, array of valid UUID v4 strings
- **deck_ids**: Optional, array of valid UUID v4 strings

#### Business Validation
- **Tag validation**: All tag_ids must exist in `tags` table and have `is_active = true`
- **Deck validation**: All deck_ids must exist in `decks` table, belong to user, and have `is_archived = false`
- **Uniqueness**: Database handles unique constraints (none for flashcard creation)

### Injection Prevention

#### SQL Injection
- **Protection**: Using Supabase client with parameterized queries
- **Status**: Protected by default

#### XSS Prevention
- **Note**: Front and back content support Markdown
- **Responsibility**: Frontend must sanitize and render Markdown safely
- **Backend**: Stores content as-is without modification

### Row Level Security (RLS)

#### Flashcards Table
- Policy: `flashcards_insert_authenticated`
- Enforcement: `WITH CHECK (user_id = auth.uid())`
- Effect: Users can only insert flashcards with their own user_id

#### Card Tags Junction
- Policy: `card_tags_insert_authenticated`
- Enforcement: Checks flashcard belongs to user
- Effect: Users can only create tag associations for their own flashcards

#### Card Decks Junction
- Policy: `card_decks_insert_authenticated`
- Enforcement: Checks both flashcard and deck belong to user
- Effect: Users can only add flashcards to their own decks

#### Tags Table
- Policy: `tags_select_authenticated`
- Enforcement: `USING (is_active = true)`
- Effect: Users can only reference active tags

#### Decks Table
- Policy: `decks_select_authenticated`
- Enforcement: `USING (user_id = auth.uid())`
- Effect: Users can only reference their own decks

### Data Integrity

#### Transaction Safety
- All database operations wrapped in transaction
- Rollback on any failure ensures data consistency
- Prevents partial data creation

#### Validation Order
1. Authentication (earliest failure point)
2. Schema validation (catch format errors early)
3. Business validation (verify references exist)
4. Database insertion (protected by RLS and constraints)

### Rate Limiting Considerations
- No specific rate limiting for this endpoint in current spec
- Consider implementing in future:
  - Limit flashcards created per minute per user
  - Prevent abuse of tag/deck associations
  - Global rate limiting via middleware

---

## 7. Error Handling

### Error Categories

#### 1. Authentication Errors (401 Unauthorized)

**Trigger Conditions**:
- No Supabase session found
- Invalid or expired session token
- Session user ID cannot be retrieved

**Error Response Format**:
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required. Please log in to access this resource."
  },
  "timestamp": "2026-01-28T10:30:00Z"
}
```

**Handler Implementation**:
- Check for session in middleware
- Return early with 401 if authentication fails
- Log authentication failure for monitoring

**User Action**:
- Redirect to login page
- Refresh authentication token
- Re-authenticate user

---

#### 2. Request Validation Errors (400 Bad Request)

**Trigger Conditions**:
- Missing required field (`front` or `back`)
- Invalid JSON body format
- Invalid data types (e.g., string instead of array)
- Empty strings for required fields after trimming

**Error Response Format**:
```json
{
  "error": {
    "code": "BAD_REQUEST",
    "message": "Invalid request body",
    "details": {
      "front": "Required field missing",
      "tag_ids": "Expected array, received string"
    }
  },
  "timestamp": "2026-01-28T10:30:00Z"
}
```

**Handler Implementation**:
- Validate with Zod schema
- Catch Zod validation errors
- Format error details from Zod error object
- Return specific field-level errors

**Zod Schema Errors to Handle**:
- `required_error`: Field is required but missing
- `invalid_type_error`: Field has wrong data type
- `too_small`: String is empty or too short
- `invalid_string`: String doesn't match format (for UUIDs)

**User Action**:
- Fix request body structure
- Provide missing required fields
- Correct data types
- Ensure non-empty strings

---

#### 3. Business Validation Errors (422 Unprocessable Entity)

**Trigger Conditions**:

##### Tag Validation Failures:
- One or more `tag_ids` don't exist in database
- One or more `tag_ids` have `is_active = false`
- Invalid UUID format in `tag_ids`
- Duplicate tag_ids in request array

##### Deck Validation Failures:
- One or more `deck_ids` don't exist in database
- One or more `deck_ids` don't belong to authenticated user
- One or more `deck_ids` have `is_archived = true`
- Invalid UUID format in `deck_ids`
- Duplicate deck_ids in request array

**Error Response Format**:

Invalid tag IDs:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "tag_ids": "One or more tag IDs do not exist or are inactive",
      "invalid_ids": ["550e8400-e29b-41d4-a716-446655440000"]
    }
  },
  "timestamp": "2026-01-28T10:30:00Z"
}
```

Invalid deck IDs:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "deck_ids": "One or more deck IDs do not exist or do not belong to you",
      "invalid_ids": ["7c9e6679-7425-40de-944b-e07fc1f90ae7"]
    }
  },
  "timestamp": "2026-01-28T10:30:00Z"
}
```

**Handler Implementation**:

```typescript
// Validate tags if provided
if (tag_ids && tag_ids.length > 0) {
  const validTags = await supabase
    .from('tags')
    .select('id')
    .in('id', tag_ids)
    .eq('is_active', true);
  
  if (validTags.data.length !== tag_ids.length) {
    const validIds = validTags.data.map(t => t.id);
    const invalidIds = tag_ids.filter(id => !validIds.includes(id));
    
    return {
      status: 422,
      body: {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details: {
            tag_ids: 'One or more tag IDs do not exist or are inactive',
            invalid_ids: invalidIds
          }
        },
        timestamp: new Date().toISOString()
      }
    };
  }
}

// Validate decks if provided
if (deck_ids && deck_ids.length > 0) {
  const validDecks = await supabase
    .from('decks')
    .select('id')
    .in('id', deck_ids)
    .eq('user_id', userId)
    .eq('is_archived', false);
  
  if (validDecks.data.length !== deck_ids.length) {
    const validIds = validDecks.data.map(d => d.id);
    const invalidIds = deck_ids.filter(id => !validIds.includes(id));
    
    return {
      status: 422,
      body: {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details: {
            deck_ids: 'One or more deck IDs do not exist or do not belong to you',
            invalid_ids: invalidIds
          }
        },
        timestamp: new Date().toISOString()
      }
    };
  }
}
```

**User Action**:
- Verify tag IDs are valid and active
- Verify deck IDs exist and belong to user
- Check for typos in UUIDs
- Remove invalid IDs from request

---

#### 4. Database Errors (500 Internal Server Error)

**Trigger Conditions**:
- Database connection failure
- Transaction commit failure
- Unexpected constraint violations
- RLS policy violations (should not occur with proper validation)
- Timeout errors
- Resource exhaustion

**Error Response Format**:
```json
{
  "error": {
    "code": "INTERNAL_SERVER_ERROR",
    "message": "An unexpected error occurred. Please try again later."
  },
  "timestamp": "2026-01-28T10:30:00Z"
}
```

**Handler Implementation**:
- Catch all unhandled exceptions
- Log full error details to server logs (not exposed to client)
- Rollback any pending transactions
- Return generic error message (don't expose internal details)

**Logging Strategy**:
```typescript
try {
  // ... database operations
} catch (error) {
  console.error('Error creating flashcard:', {
    userId,
    error: error.message,
    stack: error.stack,
    timestamp: new Date().toISOString()
  });
  
  return {
    status: 500,
    body: {
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred. Please try again later.'
      },
      timestamp: new Date().toISOString()
    }
  };
}
```

**User Action**:
- Retry request after brief delay
- Check system status page
- Contact support if error persists

---

### Error Response Standardization

All error responses follow the `ErrorResponse` type from `src/types.ts`:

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

### Error Code Definitions

| HTTP Status | Error Code | Description |
|------------|-----------|-------------|
| 401 | `UNAUTHORIZED` | User not authenticated |
| 400 | `BAD_REQUEST` | Invalid request structure or format |
| 422 | `VALIDATION_ERROR` | Business validation failed |
| 500 | `INTERNAL_SERVER_ERROR` | Unexpected server error |

### Validation Order & Early Returns

Validate in order of cost (cheapest first):

1. **Authentication** (middleware, before route handler)
2. **Schema validation** (Zod, in route handler)
3. **Business validation** (database queries, in service)
4. **Database operations** (most expensive, last)

This ensures expensive operations only run when basic validation passes.

---

## 8. Performance Considerations

### Database Query Optimization

#### 1. Batch Inserts for Relationships
**Optimization**: Use bulk insert for `card_tags` and `card_decks` junction tables

**Implementation**:
```typescript
// Instead of inserting one by one
for (const tag_id of tag_ids) {
  await supabase.from('card_tags').insert({ card_id, tag_id });
}

// Use bulk insert
await supabase.from('card_tags').insert(
  tag_ids.map(tag_id => ({ card_id, tag_id }))
);
```

**Benefit**: Reduces round trips to database from N to 1

---

#### 2. Single Query for Tag Validation
**Optimization**: Validate all tags in one query using `.in()` filter

**Implementation**:
```typescript
const { data: validTags } = await supabase
  .from('tags')
  .select('id')
  .in('id', tag_ids)
  .eq('is_active', true);
```

**Benefit**: Single query instead of one per tag

---

#### 3. Single Query for Deck Validation
**Optimization**: Validate all decks in one query using `.in()` filter

**Implementation**:
```typescript
const { data: validDecks } = await supabase
  .from('decks')
  .select('id')
  .in('id', deck_ids)
  .eq('user_id', userId)
  .eq('is_archived', false);
```

**Benefit**: Single query instead of one per deck, RLS enforces user ownership

---

#### 4. Optimized Tag Fetch for Response
**Optimization**: Use single JOIN query to fetch tag details

**Implementation**:
```typescript
const { data: tags } = await supabase
  .from('card_tags')
  .select('tag_id, tags(id, name)')
  .eq('card_id', flashcard_id);
```

**Benefit**: Single query with JOIN instead of N+1 queries

---

#### 5. Transaction Management
**Strategy**: Use Supabase transactions for atomic operations

**Implementation**:
```typescript
// Wrap all inserts in a single transaction
const { data, error } = await supabase.rpc('create_flashcard_with_relations', {
  p_user_id: userId,
  p_front: front,
  p_back: back,
  p_tag_ids: tag_ids,
  p_deck_ids: deck_ids
});
```

**Benefit**: 
- Ensures atomicity (all or nothing)
- Reduces connection overhead
- Faster than multiple sequential inserts

**Note**: Consider creating a PostgreSQL function for complex multi-table inserts

---

### Index Utilization

The following indexes from the database schema are utilized:

#### 1. Primary Key Lookups
- `flashcards.id` (PK, automatic index)
- `tags.id` (PK, automatic index)
- `decks.id` (PK, automatic index)

**Usage**: Fast lookups for validation and response data

---

#### 2. Foreign Key Indexes
- `idx_flashcards_user_archived` on `flashcards(user_id, is_archived, created_at DESC)`
- `idx_card_tags_tag` on `card_tags(tag_id)`
- `idx_card_tags_card` on `card_tags(card_id)`
- `idx_card_decks_deck` on `card_decks(deck_id)`
- `idx_card_decks_card` on `card_decks(card_id)`

**Usage**: Efficient joins and relationship queries

---

#### 3. Validation Queries
- `tags` table: Primary key lookup + `is_active` filter (consider composite index if needed)
- `decks` table: `idx_decks_user` on `decks(user_id, is_archived, created_at DESC)`

**Usage**: Fast validation of tag and deck existence

---

### Caching Strategies

#### 1. Tag List Caching (Future Enhancement)
**Opportunity**: Tag list is global and changes infrequently

**Strategy**:
- Cache active tags in Redis/memory with TTL
- Invalidate cache when tags are updated (admin action)
- Reduce database queries for tag validation

**Expected Benefit**: 50-90% reduction in tag validation queries

---

#### 2. User Session Caching
**Current**: Supabase handles session caching automatically

**Benefit**: Fast authentication without database lookup

---

### Potential Bottlenecks

#### 1. Tag Validation Query
**Scenario**: Request with many tag_ids (e.g., 10+)

**Mitigation**:
- Limit maximum number of tags per flashcard (e.g., 10)
- Use `.in()` filter for single query
- Consider caching tag list

**Expected Load**: Low (most flashcards have 1-3 tags)

---

#### 2. Deck Validation Query
**Scenario**: Request with many deck_ids (e.g., 5+)

**Mitigation**:
- Limit maximum number of decks per flashcard (e.g., 5)
- Use `.in()` filter for single query
- RLS policy provides efficient filtering

**Expected Load**: Low (most flashcards added to 1 deck)

---

#### 3. Transaction Duration
**Scenario**: Multiple table inserts in one transaction

**Mitigation**:
- Keep transaction scope minimal
- Use bulk inserts where possible
- Ensure proper indexing on junction tables
- Consider database function for atomicity

**Expected Duration**: < 100ms for typical request

---

#### 4. Concurrent Inserts
**Scenario**: Multiple users creating flashcards simultaneously

**Mitigation**:
- PostgreSQL handles concurrent inserts well
- No unique constraints that would cause conflicts
- RLS policies use indexed columns (user_id)
- Each user operates on their own data

**Expected Behavior**: Linear scaling with proper connection pooling

---

### Response Time Targets

| Operation | Target Time | Notes |
|-----------|------------|-------|
| Authentication check | < 10ms | Cached by Supabase |
| Schema validation | < 5ms | In-memory Zod validation |
| Tag validation | < 20ms | Single indexed query |
| Deck validation | < 20ms | Single indexed query with RLS |
| Flashcard insert | < 30ms | Single row insert |
| Junction inserts | < 40ms | Bulk inserts (2 queries max) |
| Tag fetch | < 20ms | Single JOIN query |
| **Total Endpoint** | **< 150ms** | **P95 target** |

---

### Optimization Strategies

#### Immediate Implementations:
1. Use bulk inserts for junction tables
2. Validate tags/decks with single `.in()` queries
3. Fetch tags with single JOIN query
4. Return early on validation failures

#### Future Enhancements:
1. Cache active tags list (Redis/in-memory)
2. Implement database function for atomic multi-table insert
3. Add response caching for frequently accessed data
4. Implement request batching for bulk operations
5. Monitor slow query log and optimize as needed

---

### Monitoring Recommendations

**Metrics to Track**:
- Endpoint response time (P50, P95, P99)
- Database query duration by operation
- Error rate by error type
- Transaction rollback rate
- Tag/deck validation query performance
- Concurrent request handling capacity

**Alerts**:
- Response time > 500ms (P95)
- Error rate > 5%
- Transaction failure rate > 1%

---

## 9. Implementation Steps

### Step 1: Create Zod Validation Schema
**File**: `src/lib/validation/flashcard.schema.ts` (new file)

**Task**: Define Zod schema for request body validation

**Implementation**:
```typescript
import { z } from 'zod';

export const createFlashcardSchema = z.object({
  front: z.string().trim().min(1, 'Front content is required'),
  back: z.string().trim().min(1, 'Back content is required'),
  tag_ids: z.array(z.string().uuid('Invalid tag ID format')).optional().default([]),
  deck_ids: z.array(z.string().uuid('Invalid deck ID format')).optional().default([])
});

export type CreateFlashcardInput = z.infer<typeof createFlashcardSchema>;
```

**Validation Details**:
- `front` and `back` are trimmed and must be non-empty after trimming
- `tag_ids` and `deck_ids` must be arrays of valid UUID v4 strings
- Optional fields default to empty arrays if not provided

**Error Handling**: Zod will throw `ZodError` with detailed field-level validation errors

---

### Step 2: Create Flashcard Service
**File**: `src/lib/services/flashcard.service.ts` (new file)

**Task**: Implement business logic for flashcard creation

**Implementation Structure**:

```typescript
import type { SupabaseClient } from '@supabase/supabase-js';
import type { 
  CreateFlashcardCommand, 
  CreateFlashcardResponseDTO,
  TagReference 
} from '../../types';

export class FlashcardService {
  constructor(private supabase: SupabaseClient) {}

  async createFlashcard(
    userId: string,
    command: CreateFlashcardCommand
  ): Promise<CreateFlashcardResponseDTO> {
    // Implementation details in sub-steps
  }
}
```

**Responsibilities**:
- Validate business rules (tags exist and active, decks exist and owned by user)
- Execute database transaction
- Handle errors and rollback on failure
- Format response data

---

### Step 2.1: Validate Tags (in FlashcardService)
**Task**: Verify all provided tag IDs exist and are active

**Implementation**:
```typescript
// Validate tags if provided
if (command.tag_ids && command.tag_ids.length > 0) {
  const { data: validTags, error: tagError } = await this.supabase
    .from('tags')
    .select('id')
    .in('id', command.tag_ids)
    .eq('is_active', true);
  
  if (tagError) {
    throw new Error(`Tag validation failed: ${tagError.message}`);
  }
  
  if (!validTags || validTags.length !== command.tag_ids.length) {
    const validIds = validTags?.map(t => t.id) ?? [];
    const invalidIds = command.tag_ids.filter(id => !validIds.includes(id));
    
    throw new ValidationError(
      'One or more tag IDs do not exist or are inactive',
      { invalid_ids: invalidIds }
    );
  }
}
```

**Error Handling**: Throw `ValidationError` with details about invalid tag IDs

---

### Step 2.2: Validate Decks (in FlashcardService)
**Task**: Verify all provided deck IDs exist, belong to user, and are not archived

**Implementation**:
```typescript
// Validate decks if provided
if (command.deck_ids && command.deck_ids.length > 0) {
  const { data: validDecks, error: deckError } = await this.supabase
    .from('decks')
    .select('id')
    .in('id', command.deck_ids)
    .eq('user_id', userId)
    .eq('is_archived', false);
  
  if (deckError) {
    throw new Error(`Deck validation failed: ${deckError.message}`);
  }
  
  if (!validDecks || validDecks.length !== command.deck_ids.length) {
    const validIds = validDecks?.map(d => d.id) ?? [];
    const invalidIds = command.deck_ids.filter(id => !validIds.includes(id));
    
    throw new ValidationError(
      'One or more deck IDs do not exist or do not belong to you',
      { invalid_ids: invalidIds }
    );
  }
}
```

**Error Handling**: Throw `ValidationError` with details about invalid deck IDs

**Note**: RLS policy automatically filters decks by user_id, providing additional security

---

### Step 2.3: Insert Flashcard (in FlashcardService)
**Task**: Insert new flashcard into database with FSRS defaults

**Implementation**:
```typescript
// Insert flashcard
const { data: flashcard, error: insertError } = await this.supabase
  .from('flashcards')
  .insert({
    user_id: userId,
    front: command.front,
    back: command.back,
    generation_batch_id: null,
    source_metadata: null,
    is_archived: false,
    // FSRS default values for new cards
    state: 'new',
    stability: 0,
    difficulty: 0,
    reps: 0,
    lapses: 0,
    due: null,
    last_review: null
  })
  .select()
  .single();

if (insertError || !flashcard) {
  throw new Error(`Failed to create flashcard: ${insertError?.message}`);
}
```

**FSRS Default Values**:
- `state`: 'new' (card has never been reviewed)
- `stability`: 0 (initial stability)
- `difficulty`: 0 (initial difficulty)
- `reps`: 0 (no repetitions yet)
- `lapses`: 0 (no lapses yet)
- `due`: null (new cards don't have a due date until first review)
- `last_review`: null (never reviewed)

**Note**: `created_at` and `updated_at` are set automatically by database defaults

---

### Step 2.4: Insert Tag Associations (in FlashcardService)
**Task**: Create relationships in card_tags junction table

**Implementation**:
```typescript
// Insert tag associations if provided
if (command.tag_ids && command.tag_ids.length > 0) {
  const tagInserts = command.tag_ids.map(tag_id => ({
    card_id: flashcard.id,
    tag_id: tag_id
  }));
  
  const { error: tagInsertError } = await this.supabase
    .from('card_tags')
    .insert(tagInserts);
  
  if (tagInsertError) {
    throw new Error(`Failed to associate tags: ${tagInsertError.message}`);
  }
}
```

**Optimization**: Bulk insert instead of individual inserts

**RLS Enforcement**: `card_tags_insert_authenticated` policy ensures flashcard belongs to user

---

### Step 2.5: Insert Deck Associations (in FlashcardService)
**Task**: Create relationships in card_decks junction table

**Implementation**:
```typescript
// Insert deck associations if provided
if (command.deck_ids && command.deck_ids.length > 0) {
  const deckInserts = command.deck_ids.map(deck_id => ({
    card_id: flashcard.id,
    deck_id: deck_id
  }));
  
  const { error: deckInsertError } = await this.supabase
    .from('card_decks')
    .insert(deckInserts);
  
  if (deckInsertError) {
    throw new Error(`Failed to add flashcard to decks: ${deckInsertError.message}`);
  }
}
```

**Optimization**: Bulk insert instead of individual inserts

**RLS Enforcement**: `card_decks_insert_authenticated` policy ensures flashcard and deck belong to user

---

### Step 2.6: Fetch Tag Details (in FlashcardService)
**Task**: Retrieve full tag information for response

**Implementation**:
```typescript
// Fetch tag details for response
let tags: TagReference[] = [];

if (command.tag_ids && command.tag_ids.length > 0) {
  const { data: tagData, error: tagFetchError } = await this.supabase
    .from('card_tags')
    .select('tags(id, name)')
    .eq('card_id', flashcard.id);
  
  if (tagFetchError) {
    throw new Error(`Failed to fetch tag details: ${tagFetchError.message}`);
  }
  
  tags = tagData?.map(item => ({
    id: item.tags.id,
    name: item.tags.name
  })) ?? [];
}
```

**Optimization**: Use Supabase's relationship query syntax for efficient JOIN

**Note**: Returns empty array if no tags associated

---

### Step 2.7: Format and Return Response (in FlashcardService)
**Task**: Map database result to CreateFlashcardResponseDTO

**Implementation**:
```typescript
// Format response
const response: CreateFlashcardResponseDTO = {
  id: flashcard.id,
  front: flashcard.front,
  back: flashcard.back,
  tags: tags,
  state: flashcard.state as CardState,
  stability: flashcard.stability,
  difficulty: flashcard.difficulty,
  reps: flashcard.reps,
  lapses: flashcard.lapses,
  due: flashcard.due,
  created_at: flashcard.created_at,
  updated_at: flashcard.updated_at
};

return response;
```

**Data Transformation**:
- Ensure all timestamps are in ISO 8601 format
- Cast `state` to `CardState` type
- Include populated `tags` array

---

### Step 3: Create Custom Error Classes
**File**: `src/lib/errors/index.ts` (new file)

**Task**: Define custom error types for better error handling

**Implementation**:
```typescript
export class ValidationError extends Error {
  constructor(
    message: string,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class AuthenticationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthenticationError';
  }
}

export class DatabaseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DatabaseError';
  }
}
```

**Usage**: Throw specific error types in service layer, catch in route handler

---

### Step 4: Create API Route Handler
**File**: `src/pages/api/flashcards.ts` (new file)

**Task**: Implement Astro API endpoint

**Implementation Structure**:
```typescript
import type { APIRoute } from 'astro';
import { createFlashcardSchema } from '../../lib/validation/flashcard.schema';
import { FlashcardService } from '../../lib/services/flashcard.service';
import { ValidationError, AuthenticationError } from '../../lib/errors';
import type { ErrorResponse } from '../../types';

export const prerender = false;

export const POST: APIRoute = async (context) => {
  // Implementation in sub-steps
};
```

**Astro Configuration**:
- `export const prerender = false`: Ensures API route runs on server
- Use uppercase `POST` for handler function
- Return Response objects with proper status codes and JSON bodies

---

### Step 4.1: Authentication Check (in POST handler)
**Task**: Verify user is authenticated

**Implementation**:
```typescript
// Get authenticated user
const { data: { session }, error: authError } = await context.locals.supabase.auth.getSession();

if (authError || !session?.user) {
  const errorResponse: ErrorResponse = {
    error: {
      code: 'UNAUTHORIZED',
      message: 'Authentication required. Please log in to access this resource.'
    },
    timestamp: new Date().toISOString()
  };
  
  return new Response(JSON.stringify(errorResponse), {
    status: 401,
    headers: { 'Content-Type': 'application/json' }
  });
}

const userId = session.user.id;
```

**Flow**:
- Access Supabase client from `context.locals.supabase` (set by middleware)
- Get current session
- Return 401 if no session or no user
- Extract user ID for subsequent operations

---

### Step 4.2: Parse and Validate Request Body (in POST handler)
**Task**: Parse JSON and validate with Zod schema

**Implementation**:
```typescript
// Parse request body
let requestBody;
try {
  requestBody = await context.request.json();
} catch (parseError) {
  const errorResponse: ErrorResponse = {
    error: {
      code: 'BAD_REQUEST',
      message: 'Invalid JSON body'
    },
    timestamp: new Date().toISOString()
  };
  
  return new Response(JSON.stringify(errorResponse), {
    status: 400,
    headers: { 'Content-Type': 'application/json' }
  });
}

// Validate with Zod schema
const validationResult = createFlashcardSchema.safeParse(requestBody);

if (!validationResult.success) {
  const errorResponse: ErrorResponse = {
    error: {
      code: 'BAD_REQUEST',
      message: 'Invalid request body',
      details: validationResult.error.flatten().fieldErrors
    },
    timestamp: new Date().toISOString()
  };
  
  return new Response(JSON.stringify(errorResponse), {
    status: 400,
    headers: { 'Content-Type': 'application/json' }
  });
}

const command = validationResult.data;
```

**Error Handling**:
- Catch JSON parsing errors (malformed JSON)
- Use Zod's `safeParse()` to avoid throwing exceptions
- Format Zod errors using `flatten().fieldErrors` for client-friendly format

---

### Step 4.3: Call Service Layer (in POST handler)
**Task**: Execute business logic via FlashcardService

**Implementation**:
```typescript
try {
  const flashcardService = new FlashcardService(context.locals.supabase);
  const result = await flashcardService.createFlashcard(userId, command);
  
  return new Response(JSON.stringify(result), {
    status: 201,
    headers: { 'Content-Type': 'application/json' }
  });
} catch (error) {
  // Error handling in next step
}
```

**Flow**:
- Instantiate FlashcardService with Supabase client from context
- Pass authenticated user ID and validated command
- Return 201 Created with result on success

---

### Step 4.4: Handle Service Errors (in POST handler)
**Task**: Catch and format errors from service layer

**Implementation**:
```typescript
} catch (error) {
  // Handle validation errors (422)
  if (error instanceof ValidationError) {
    const errorResponse: ErrorResponse = {
      error: {
        code: 'VALIDATION_ERROR',
        message: error.message,
        details: error.details
      },
      timestamp: new Date().toISOString()
    };
    
    return new Response(JSON.stringify(errorResponse), {
      status: 422,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  
  // Handle authentication errors (401)
  if (error instanceof AuthenticationError) {
    const errorResponse: ErrorResponse = {
      error: {
        code: 'UNAUTHORIZED',
        message: error.message
      },
      timestamp: new Date().toISOString()
    };
    
    return new Response(JSON.stringify(errorResponse), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  
  // Handle all other errors as 500
  console.error('Error creating flashcard:', {
    userId,
    error: error instanceof Error ? error.message : 'Unknown error',
    stack: error instanceof Error ? error.stack : undefined,
    timestamp: new Date().toISOString()
  });
  
  const errorResponse: ErrorResponse = {
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred. Please try again later.'
    },
    timestamp: new Date().toISOString()
  };
  
  return new Response(JSON.stringify(errorResponse), {
    status: 500,
    headers: { 'Content-Type': 'application/json' }
  });
}
```

**Error Type Mapping**:
- `ValidationError` → 422 Unprocessable Entity
- `AuthenticationError` → 401 Unauthorized
- Other errors → 500 Internal Server Error

**Logging**: Log full error details for debugging (server-side only)

**Security**: Never expose internal error details to client

---

### Step 5: Update Type Exports (if needed)
**File**: `src/types.ts`

**Task**: Ensure all required types are exported

**Verification**:
- ✅ `CreateFlashcardCommand` - already defined
- ✅ `CreateFlashcardResponseDTO` - already defined
- ✅ `TagReference` - already defined
- ✅ `CardState` - already defined
- ✅ `ErrorResponse` - already defined

**Action**: No changes needed, all types already exist in `src/types.ts`

---

### Step 6: Test Authentication Middleware
**File**: `src/middleware/index.ts`

**Task**: Verify Supabase client is available in context.locals

**Expected Middleware Setup**:
```typescript
import { defineMiddleware } from 'astro:middleware';
import { createSupabaseClient } from '../db/supabase.client';

export const onRequest = defineMiddleware(async (context, next) => {
  // Create Supabase client for this request
  context.locals.supabase = createSupabaseClient(context);
  
  return next();
});
```

**Verification**:
- Ensure middleware creates Supabase client
- Ensure client is attached to `context.locals`
- Ensure middleware runs before API routes

**Action**: Verify existing middleware or implement if missing

---

### Step 7: Manual Testing Checklist

#### Test Case 1: Successful Creation (Minimal)
**Request**:
```bash
POST /api/flashcards
Content-Type: application/json
Authorization: Bearer <valid-token>

{
  "front": "What is JavaScript?",
  "back": "A programming language"
}
```

**Expected Response**: 201 Created with flashcard data, empty tags array

---

#### Test Case 2: Successful Creation (With Tags)
**Request**:
```bash
POST /api/flashcards
Content-Type: application/json
Authorization: Bearer <valid-token>

{
  "front": "What is TypeScript?",
  "back": "A typed superset of JavaScript",
  "tag_ids": ["<valid-tag-id>"]
}
```

**Expected Response**: 201 Created with flashcard data and populated tags array

---

#### Test Case 3: Successful Creation (With Decks)
**Request**:
```bash
POST /api/flashcards
Content-Type: application/json
Authorization: Bearer <valid-token>

{
  "front": "What is React?",
  "back": "A JavaScript library for building user interfaces",
  "deck_ids": ["<valid-deck-id>"]
}
```

**Expected Response**: 201 Created with flashcard added to specified deck

---

#### Test Case 4: Authentication Failure
**Request**:
```bash
POST /api/flashcards
Content-Type: application/json
# No Authorization header

{
  "front": "Test",
  "back": "Test"
}
```

**Expected Response**: 401 Unauthorized

---

#### Test Case 5: Missing Required Field
**Request**:
```bash
POST /api/flashcards
Content-Type: application/json
Authorization: Bearer <valid-token>

{
  "front": "Test"
  # Missing "back" field
}
```

**Expected Response**: 400 Bad Request with field error details

---

#### Test Case 6: Invalid Tag ID
**Request**:
```bash
POST /api/flashcards
Content-Type: application/json
Authorization: Bearer <valid-token>

{
  "front": "Test",
  "back": "Test",
  "tag_ids": ["00000000-0000-0000-0000-000000000000"]
}
```

**Expected Response**: 422 Unprocessable Entity with invalid tag details

---

#### Test Case 7: Invalid Deck ID (Not Owned)
**Request**:
```bash
POST /api/flashcards
Content-Type: application/json
Authorization: Bearer <valid-token>

{
  "front": "Test",
  "back": "Test",
  "deck_ids": ["<another-users-deck-id>"]
}
```

**Expected Response**: 422 Unprocessable Entity with invalid deck details

---

#### Test Case 8: Invalid UUID Format
**Request**:
```bash
POST /api/flashcards
Content-Type: application/json
Authorization: Bearer <valid-token>

{
  "front": "Test",
  "back": "Test",
  "tag_ids": ["not-a-uuid"]
}
```

**Expected Response**: 400 Bad Request with UUID format error

---

#### Test Case 9: Empty Strings (After Trimming)
**Request**:
```bash
POST /api/flashcards
Content-Type: application/json
Authorization: Bearer <valid-token>

{
  "front": "   ",
  "back": "   "
}
```

**Expected Response**: 400 Bad Request (fields required)

---

#### Test Case 10: Malformed JSON
**Request**:
```bash
POST /api/flashcards
Content-Type: application/json
Authorization: Bearer <valid-token>

{
  "front": "Test"
  "back": "Test"  # Missing comma
}
```

**Expected Response**: 400 Bad Request (invalid JSON)

---

### Step 8: Verify RLS Policies
**Task**: Ensure database RLS policies are active

**Verification Steps**:

1. **Check flashcards table**:
   ```sql
   -- Verify RLS is enabled
   SELECT tablename, rowsecurity 
   FROM pg_tables 
   WHERE tablename = 'flashcards';
   
   -- Verify insert policy exists
   SELECT policyname, cmd 
   FROM pg_policies 
   WHERE tablename = 'flashcards' AND cmd = 'INSERT';
   ```

2. **Check card_tags table**:
   ```sql
   SELECT tablename, rowsecurity 
   FROM pg_tables 
   WHERE tablename = 'card_tags';
   ```

3. **Check card_decks table**:
   ```sql
   SELECT tablename, rowsecurity 
   FROM pg_tables 
   WHERE tablename = 'card_decks';
   ```

**Expected Result**: All tables have RLS enabled and appropriate policies

---

### Step 9: Update API Documentation
**File**: `.ai/api-plan.md`

**Task**: Mark endpoint as implemented

**Action**:
- Add implementation status: ✅ Implemented
- Add implementation date
- Link to implementation files
- Note any deviations from original spec (if any)

---

### Step 10: Code Review Checklist

Before considering implementation complete, verify:

- [ ] Zod schema matches API specification exactly
- [ ] All required fields are validated
- [ ] Optional fields have proper defaults
- [ ] Service layer handles all business validation
- [ ] Tag validation checks existence and is_active
- [ ] Deck validation checks existence, ownership, and is_archived
- [ ] Bulk inserts used for junction tables
- [ ] Tag details fetched with efficient query
- [ ] All error types have proper status codes
- [ ] Error responses match ErrorResponse type
- [ ] Authentication uses context.locals.supabase
- [ ] user_id comes from session, never from request
- [ ] RLS policies are active on all tables
- [ ] Service errors are caught and formatted in handler
- [ ] Internal errors are logged but not exposed to client
- [ ] Response matches CreateFlashcardResponseDTO exactly
- [ ] 201 Created status used for success
- [ ] All TypeScript types are properly imported
- [ ] No hardcoded values (use constants if needed)
- [ ] Code follows project structure conventions
- [ ] All manual test cases pass

---

## Implementation Summary

This implementation plan provides comprehensive guidance for creating the POST /api/flashcards endpoint with:

1. **Input validation** using Zod schemas
2. **Business logic** in a dedicated service layer
3. **Database operations** with proper transaction handling
4. **Security** via authentication and RLS policies
5. **Error handling** with specific status codes and messages
6. **Performance** optimizations for database queries
7. **Type safety** using TypeScript throughout

The endpoint creates flashcards with optional tag and deck associations, initializes FSRS scheduling state, and returns complete flashcard data with populated relationships.

**Key Files to Create/Modify**:
- `src/pages/api/flashcards.ts` - API route handler
- `src/lib/services/flashcard.service.ts` - Service layer
- `src/lib/validation/flashcard.schema.ts` - Zod schemas
- `src/lib/errors/index.ts` - Custom error classes

**Dependencies**:
- Existing: Supabase client, database types, shared types
- May need: Middleware for auth (verify or implement)

**Testing Strategy**:
- Manual API testing with various scenarios
- Verify RLS policies prevent unauthorized access
- Validate error responses match specification
- Confirm performance meets targets (< 150ms P95)
