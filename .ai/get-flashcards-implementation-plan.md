# API Endpoint Implementation Plan: GET /api/flashcards

## 1. Endpoint Overview

This endpoint provides a paginated list of flashcards for the authenticated user with support for filtering, searching, and sorting. It enables users to browse their flashcard collection with various criteria including tags, decks, FSRS state, and text search on the front field.

**Purpose**: List and filter user's flashcards with pagination
**Authentication**: Required (authenticated users only)
**Authorization**: Users can only access their own flashcards (enforced by RLS policies)

## 2. Request Details

### HTTP Method
`GET`

### URL Structure
```
/api/flashcards
```

### Query Parameters

#### Required Parameters
None - all parameters are optional

#### Optional Parameters

| Parameter | Type | Default | Validation | Description |
|-----------|------|---------|------------|-------------|
| `page` | number | 1 | Min: 1 | Current page number (1-indexed) |
| `limit` | number | 20 | Min: 1, Max: 100 | Number of items per page |
| `q` | string | - | Max length: 500 | Search query for front field (case-insensitive, partial match) |
| `tags` | string | - | Comma-separated valid UUIDs | Filter by tag IDs (OR logic - cards with any of these tags) |
| `deck_id` | string | - | Valid UUID | Filter by specific deck |
| `state` | string | - | Enum: 'new', 'learning', 'review', 'relearning' | Filter by FSRS state |
| `archived` | string | "false" | "true" or "false" | Include archived cards |
| `sort` | string | "created_at:desc" | Format: field:direction | Sort field and direction |

#### Supported Sort Fields
- `created_at` - Creation timestamp
- `updated_at` - Last update timestamp
- `due` - Next review date (for FSRS scheduling)

#### Sort Directions
- `asc` - Ascending order
- `desc` - Descending order

### Request Headers
```
Cookie: session_token=<supabase_session>
```

### Request Body
None (GET request)

### Example Requests

**Basic request (default pagination)**
```
GET /api/flashcards
```

**Search with pagination**
```
GET /api/flashcards?q=algorithm&page=2&limit=50
```

**Filter by tags and state**
```
GET /api/flashcards?tags=uuid1,uuid2&state=review&sort=due:asc
```

**Include archived cards**
```
GET /api/flashcards?archived=true&sort=updated_at:desc
```

**Filter by deck**
```
GET /api/flashcards?deck_id=uuid&state=new
```

## 3. Response Details

### Success Response (200 OK)

#### Response Body Type
`PaginatedResponse<FlashcardListItemDTO>`

#### Response Structure
```typescript
{
  "data": FlashcardListItemDTO[],
  "pagination": PaginationMeta
}
```

#### FlashcardListItemDTO Structure
```typescript
{
  "id": string,              // UUID
  "front": string,           // Front content (Markdown)
  "back": string,            // Back content (Markdown)
  "tags": TagReference[],    // Associated tags
  "state": CardState,        // FSRS state enum
  "due": string | null,      // ISO 8601 timestamp
  "created_at": string,      // ISO 8601 timestamp
  "updated_at": string       // ISO 8601 timestamp
}
```

#### TagReference Structure
```typescript
{
  "id": string,    // UUID
  "name": string   // Tag name
}
```

#### PaginationMeta Structure
```typescript
{
  "page": number,         // Current page
  "limit": number,        // Items per page
  "total": number,        // Total matching items
  "total_pages": number   // Total pages
}
```

#### Example Success Response
```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "front": "What is FSRS?",
      "back": "Free Spaced Repetition Scheduler - an algorithm for optimal review timing",
      "tags": [
        {
          "id": "660e8400-e29b-41d4-a716-446655440000",
          "name": "learning"
        }
      ],
      "state": "review",
      "due": "2026-01-28T10:00:00Z",
      "created_at": "2026-01-20T10:00:00Z",
      "updated_at": "2026-01-27T10:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "total_pages": 8
  }
}
```

### Error Responses

#### 401 Unauthorized
**Cause**: User is not authenticated or session is invalid

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  },
  "timestamp": "2026-01-28T10:00:00Z"
}
```

#### 400 Bad Request
**Cause**: Invalid query parameters

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid query parameters",
    "details": {
      "page": "Must be a positive integer",
      "limit": "Must be between 1 and 100",
      "tags": "Must be valid UUID format",
      "state": "Must be one of: new, learning, review, relearning",
      "sort": "Invalid sort format. Expected: field:direction"
    }
  },
  "timestamp": "2026-01-28T10:00:00Z"
}
```

#### 500 Internal Server Error
**Cause**: Database error or unexpected server error

```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred"
  },
  "timestamp": "2026-01-28T10:00:00Z"
}
```

## 4. Data Flow

### High-Level Flow
```
1. Client Request → API Endpoint
2. Middleware validates authentication
3. Endpoint validates query parameters (Zod schema)
4. Service layer builds database query with filters
5. Supabase executes query with RLS policies
6. Service transforms database rows to DTOs
7. Service calculates pagination metadata
8. Endpoint returns formatted response
```

### Detailed Flow

#### Step 1: Authentication (Middleware)
- Middleware extracts Supabase session from cookies
- Validates session with Supabase Auth
- Attaches authenticated user to `context.locals.supabase`
- If invalid: Return 401 Unauthorized

#### Step 2: Input Validation (Endpoint)
- Parse query parameters from URL
- Validate with Zod schema:
  - Parse numeric values (page, limit)
  - Validate UUID formats (tags, deck_id)
  - Validate enum values (state)
  - Validate sort format and fields
  - Parse boolean (archived)
- If invalid: Return 400 Bad Request with details

#### Step 3: Query Building (Service)
- Start with base query: `SELECT * FROM flashcards WHERE user_id = $userId`
- Apply filters conditionally:
  - **archived**: Add `AND is_archived = $archived`
  - **q** (search): Add `AND front ILIKE '%' || $q || '%'`
  - **state**: Add `AND state = $state`
  - **deck_id**: Add JOIN with `card_decks` and filter
  - **tags**: Add JOIN with `card_tags` and filter
- Apply sorting: `ORDER BY $sortField $sortDirection`
- Apply pagination: Calculate `offset = (page - 1) * limit`
- Add `LIMIT` and `OFFSET` clauses

#### Step 4: Execute Query (Supabase)
- Execute main data query with RLS enforcement
- Execute count query for total items (same filters, no pagination)
- Fetch related tags for each flashcard (separate query or JOIN)

#### Step 5: Transform Data (Service)
- Map database rows to `FlashcardListItemDTO` format
- Ensure ISO 8601 timestamp format
- Group tags by flashcard_id
- Handle null values (especially `due` field)

#### Step 6: Calculate Pagination (Service)
- Calculate `total_pages = Math.ceil(total / limit)`
- Build `PaginationMeta` object

#### Step 7: Return Response (Endpoint)
- Format response as `PaginatedResponse<FlashcardListItemDTO>`
- Set status 200 OK
- Return JSON

### Database Queries

#### Main Query Structure (with all filters)
```sql
SELECT 
  f.id,
  f.front,
  f.back,
  f.state,
  f.due,
  f.created_at,
  f.updated_at,
  json_agg(
    json_build_object('id', t.id, 'name', t.name)
  ) FILTER (WHERE t.id IS NOT NULL) as tags
FROM flashcards f
LEFT JOIN card_tags ct ON ct.card_id = f.id
LEFT JOIN tags t ON t.id = ct.tag_id
WHERE f.user_id = $userId
  AND f.is_archived = $archived
  AND ($q IS NULL OR f.front ILIKE '%' || $q || '%')
  AND ($state IS NULL OR f.state = $state)
  AND ($deckId IS NULL OR EXISTS (
    SELECT 1 FROM card_decks WHERE card_id = f.id AND deck_id = $deckId
  ))
  AND ($tagIds IS NULL OR f.id IN (
    SELECT card_id FROM card_tags WHERE tag_id = ANY($tagIds)
  ))
GROUP BY f.id
ORDER BY f.{sortField} {sortDirection}
LIMIT $limit OFFSET $offset;
```

#### Count Query
```sql
SELECT COUNT(DISTINCT f.id)
FROM flashcards f
WHERE f.user_id = $userId
  AND f.is_archived = $archived
  AND ($q IS NULL OR f.front ILIKE '%' || $q || '%')
  AND ($state IS NULL OR f.state = $state)
  AND ($deckId IS NULL OR EXISTS (
    SELECT 1 FROM card_decks WHERE card_id = f.id AND deck_id = $deckId
  ))
  AND ($tagIds IS NULL OR f.id IN (
    SELECT card_id FROM card_tags WHERE tag_id = ANY($tagIds)
  ));
```

### External Service Interactions
- **Supabase Auth**: Session validation (via middleware)
- **Supabase Database**: Query execution with RLS
- No external API calls required

## 5. Types Used

### DTOs (Data Transfer Objects)

#### FlashcardListItemDTO
Located in: `src/types.ts`

```typescript
export interface FlashcardListItemDTO {
  id: string;
  front: string;
  back: string;
  tags: TagReference[];
  state: CardState;
  due: string | null;
  created_at: string;
  updated_at: string;
}
```

#### TagReference
Located in: `src/types.ts`

```typescript
export interface TagReference {
  id: string;
  name: string;
}
```

#### PaginatedResponse<T>
Located in: `src/types.ts`

```typescript
export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}
```

#### PaginationMeta
Located in: `src/types.ts`

```typescript
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}
```

#### ErrorResponse
Located in: `src/types.ts`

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

### Enums

#### CardState
Located in: `src/types.ts` (derived from database)

```typescript
export type CardState = 'new' | 'learning' | 'review' | 'relearning';
```

### Validation Schemas

#### GetFlashcardsQuerySchema
Location: `src/lib/validation/flashcard.validation.ts`

```typescript
import { z } from 'zod';

// Sort field validation
const sortFieldSchema = z.enum(['created_at', 'updated_at', 'due']);
const sortDirectionSchema = z.enum(['asc', 'desc']);
const sortSchema = z.string().regex(/^(created_at|updated_at|due):(asc|desc)$/);

// Card state validation
const cardStateSchema = z.enum(['new', 'learning', 'review', 'relearning']);

// UUID validation helper
const uuidSchema = z.string().uuid();

// Comma-separated UUIDs validation
const commaSeparatedUuidsSchema = z.string().transform((val, ctx) => {
  const ids = val.split(',').map(id => id.trim());
  for (const id of ids) {
    if (!z.string().uuid().safeParse(id).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Invalid UUID format: ${id}`,
      });
      return z.NEVER;
    }
  }
  return ids;
});

export const getFlashcardsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().max(500).optional(),
  tags: commaSeparatedUuidsSchema.optional(),
  deck_id: uuidSchema.optional(),
  state: cardStateSchema.optional(),
  archived: z.enum(['true', 'false']).default('false').transform(val => val === 'true'),
  sort: sortSchema.default('created_at:desc'),
});

export type GetFlashcardsQuery = z.infer<typeof getFlashcardsQuerySchema>;
```

### Internal Types

#### QueryFilters (internal to service)
```typescript
interface QueryFilters {
  userId: string;
  page: number;
  limit: number;
  archived: boolean;
  searchQuery?: string;
  tagIds?: string[];
  deckId?: string;
  state?: CardState;
  sortField: 'created_at' | 'updated_at' | 'due';
  sortDirection: 'asc' | 'desc';
}
```

## 6. Security Considerations

### Authentication
- **Middleware Enforcement**: Authentication is enforced by Astro middleware before reaching the endpoint
- **Session Validation**: Supabase session is validated on every request
- **User Context**: Authenticated user ID is available in `context.locals.supabase.auth.getUser()`
- **Automatic 401**: Middleware returns 401 if session is invalid or missing

### Authorization
- **Row Level Security (RLS)**: Supabase RLS policies ensure users can only query their own flashcards
- **User ID Filtering**: All queries include `WHERE user_id = auth.uid()` through RLS
- **No Cross-User Access**: Impossible to access other users' data even with valid session
- **RLS Policy**: `flashcards_select_authenticated` policy enforces `user_id = auth.uid()`

### Input Validation
- **Zod Schema Validation**: All query parameters validated before processing
- **UUID Format Validation**: Prevents SQL injection via malformed UUIDs
- **Enum Validation**: State and sort parameters validated against allowed values
- **Range Validation**: Page and limit checked for reasonable bounds
- **String Length Limits**: Search query limited to prevent abuse
- **Parameterized Queries**: Supabase client uses parameterized queries preventing SQL injection

### Data Sanitization
- **No HTML in Response**: Data returned as-is (Markdown format)
- **XSS Prevention**: Frontend responsible for sanitizing Markdown rendering
- **No User Input in Queries**: All filters are parameterized
- **Safe Character Handling**: ILIKE search properly escapes special characters

### Rate Limiting
- **Consideration**: GET endpoints generally have higher rate limits
- **Implementation**: Should be handled at infrastructure level (API gateway, Cloudflare)
- **Recommendation**: 100 requests per minute per user
- **No Database Impact**: Pagination limits prevent excessive data transfer

### CORS & Headers
- **Same-Origin**: API and frontend served from same domain
- **Secure Cookies**: Session cookies should have `HttpOnly`, `Secure`, `SameSite` flags
- **Content-Type**: Response always `application/json`

## 7. Error Handling

### Error Categories

#### 1. Authentication Errors (401)
**Causes**:
- No session cookie present
- Invalid or expired session token
- Session revoked or user deleted

**Handling**:
- Middleware intercepts before endpoint
- Returns standardized 401 response
- Client should redirect to login

**Response**:
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  },
  "timestamp": "2026-01-28T10:00:00Z"
}
```

#### 2. Validation Errors (400)
**Causes**:
- Invalid page/limit values (out of range, non-numeric)
- Malformed UUID in tags or deck_id
- Invalid state enum value
- Invalid sort format or field
- Search query too long

**Handling**:
- Zod validation catches all format errors
- Return descriptive error with field-specific messages
- Include all validation errors in details object

**Response Example**:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid query parameters",
    "details": {
      "page": "Must be a positive integer",
      "limit": "Must be between 1 and 100",
      "tags": "Invalid UUID format",
      "state": "Must be one of: new, learning, review, relearning"
    }
  },
  "timestamp": "2026-01-28T10:00:00Z"
}
```

#### 3. Database Errors (500)
**Causes**:
- Supabase connection failure
- Query timeout
- RLS policy error
- Unexpected database constraint violation

**Handling**:
- Catch all database exceptions
- Log error details server-side
- Return generic error to client (no sensitive details)
- Use error logging service for monitoring

**Response**:
```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred"
  },
  "timestamp": "2026-01-28T10:00:00Z"
}
```

#### 4. Empty Results (200)
**Cause**: No flashcards match filters

**Handling**:
- Return 200 OK (not an error)
- Return empty data array
- Pagination shows total: 0

**Response**:
```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "total_pages": 0
  }
}
```

### Error Logging Strategy

#### What to Log
- All 500 errors with full stack trace
- Authentication failures (security monitoring)
- Validation errors (aggregate for pattern detection)
- Query performance issues (slow queries)

#### Log Format
```typescript
{
  level: 'error',
  timestamp: '2026-01-28T10:00:00Z',
  endpoint: 'GET /api/flashcards',
  user_id: 'uuid',
  error_code: 'INTERNAL_ERROR',
  message: 'Database query failed',
  stack: '...',
  query_params: { /* sanitized */ },
  duration_ms: 1234
}
```

#### Where to Log
- Console for development
- External service (e.g., Sentry, LogRocket) for production
- Do not log sensitive data (passwords, full session tokens)

### Error Response Helper
Location: `src/lib/errors.ts`

```typescript
export function createErrorResponse(
  code: string,
  message: string,
  details?: Record<string, any>
): ErrorResponse {
  return {
    error: {
      code,
      message,
      details,
    },
    timestamp: new Date().toISOString(),
  };
}
```

## 8. Performance Considerations

### Database Optimization

#### Index Usage
The following indexes from the database plan are utilized:

1. **idx_flashcards_user_archived**
   - Used for: Base query filtering by user_id and is_archived
   - Covers: Most common query path
   - Impact: Critical for performance

2. **idx_flashcards_user_due**
   - Used for: Sorting by due date
   - Covers: Review scheduling queries
   - Impact: Moderate (when sorting by due)

3. **idx_card_tags_card** & **idx_card_tags_tag**
   - Used for: Tag filtering and JOIN operations
   - Covers: Tag-based filtering
   - Impact: High when filtering by tags

4. **idx_card_decks_deck** & **idx_card_decks_card**
   - Used for: Deck filtering
   - Covers: Deck-based filtering
   - Impact: High when filtering by deck

#### Query Optimization Strategies

1. **Selective Column Loading**
   - Only fetch columns needed for `FlashcardListItemDTO`
   - Avoid loading `source_metadata` and FSRS details not used in list view
   - Reduces data transfer and memory usage

2. **Efficient Tag Loading**
   - Use `json_agg` to load tags in single query
   - Avoid N+1 query problem
   - Alternative: Use PostgREST's embedded resources

3. **Count Query Optimization**
   - Use `COUNT(DISTINCT f.id)` to handle JOINs correctly
   - Consider caching count for stable filters
   - Run count and data queries in parallel if possible

4. **Search Query Optimization**
   - ILIKE with wildcards is relatively slow
   - Consider adding GIN index for full-text search if needed
   - Alternative: Use PostgreSQL `tsvector` for complex searches

5. **Pagination Offset Performance**
   - OFFSET becomes slow for large page numbers
   - Consider cursor-based pagination for very large datasets
   - Current implementation sufficient for typical use (< 10,000 cards per user)

### Caching Strategies

#### Client-Side Caching
- Cache responses in browser (React Query, SWR)
- Cache duration: 30-60 seconds for list view
- Invalidate on mutations (create, update, delete)

#### Server-Side Caching
- Not recommended for user-specific data
- Consider edge caching for public tag lists only
- Use Supabase's built-in connection pooling

#### Response Size Optimization
- Keep default limit reasonable (20 items)
- Enforce max limit (100 items)
- Use compression (gzip/brotli) at HTTP level

### Performance Monitoring

#### Metrics to Track
- Query execution time (target: < 100ms for typical query)
- Database connection pool usage
- Response payload size
- Request rate per user
- Error rate

#### Slow Query Thresholds
- < 50ms: Excellent
- 50-100ms: Good
- 100-500ms: Acceptable
- 500ms+: Needs optimization

#### Optimization Triggers
- If average query time > 200ms: Review indexes and query plan
- If 95th percentile > 500ms: Consider denormalization
- If count queries slow: Consider approximate counts or caching

### Scalability Considerations

#### Horizontal Scaling
- Endpoint is stateless (scales horizontally)
- Supabase handles database read replicas
- Load balancer distributes requests

#### Vertical Scaling
- Database connection pool sizing
- Increase Supabase tier for more concurrent connections
- Consider read replicas for high traffic

#### Data Growth
- Expected growth: ~1000 cards per active user
- Pagination and indexes handle up to ~100,000 cards per user
- Archive old cards to maintain performance
- Consider partitioning if single users exceed 1M cards

## 9. Implementation Steps

### Step 1: Create Validation Schema
**File**: `src/lib/validation/flashcard.validation.ts`

1. Import Zod and types
2. Create UUID validation helper
3. Create comma-separated UUIDs transformer
4. Define sort field and direction enums
5. Create `getFlashcardsQuerySchema` with all validations
6. Export schema and inferred type
7. Write unit tests for edge cases

**Acceptance Criteria**:
- Schema validates all query parameters correctly
- Default values applied as specified
- Invalid inputs produce descriptive error messages
- Type inference works correctly

### Step 2: Create/Update Service Method
**File**: `src/lib/services/flashcard.service.ts`

1. Add method `listFlashcards(filters: QueryFilters): Promise<PaginatedResponse<FlashcardListItemDTO>>`
2. Build base query with user_id filter
3. Apply conditional filters (archived, search, state, deck_id, tags)
4. Add sorting logic
5. Add pagination (LIMIT/OFFSET)
6. Execute count query in parallel
7. Execute data query with tag aggregation
8. Transform rows to DTOs
9. Calculate pagination metadata
10. Return formatted response

**Query Building**:
- Use Supabase query builder or raw SQL
- Ensure all parameters are properly escaped
- Handle null/undefined filter values
- Use proper JOIN types (LEFT JOIN for tags)

**Error Handling**:
- Catch database errors
- Throw custom service errors
- Log errors with context

**Acceptance Criteria**:
- Returns correct data for all filter combinations
- Pagination math is correct
- Tags are properly loaded and grouped
- Query is efficient (uses indexes)
- Empty results handled correctly

### Step 3: Create API Endpoint Handler
**File**: `src/pages/api/flashcards/index.ts`

1. Export `prerender = false` for SSR
2. Import types, validation schema, and service
3. Create `GET` handler function
4. Extract Supabase client from `context.locals`
5. Parse query parameters from request URL
6. Validate with Zod schema (try-catch)
7. Handle validation errors (400)
8. Extract user ID from session
9. Build filters object for service
10. Call service method
11. Return formatted JSON response (200)
12. Handle service errors (500)

**Request Flow**:
```typescript
export const prerender = false;

import type { APIRoute } from 'astro';
import { getFlashcardsQuerySchema } from '@/lib/validation/flashcard.validation';
import { listFlashcards } from '@/lib/services/flashcard.service';
import { createErrorResponse } from '@/lib/errors';

export const GET: APIRoute = async ({ request, locals }) => {
  try {
    // 1. Extract query params
    const url = new URL(request.url);
    const rawParams = Object.fromEntries(url.searchParams);

    // 2. Validate query params
    const validatedParams = getFlashcardsQuerySchema.parse(rawParams);

    // 3. Get user session
    const { data: { user }, error: authError } = await locals.supabase.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify(createErrorResponse('UNAUTHORIZED', 'Authentication required')),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 4. Parse sort parameter
    const [sortField, sortDirection] = validatedParams.sort.split(':');

    // 5. Build filters
    const filters = {
      userId: user.id,
      page: validatedParams.page,
      limit: validatedParams.limit,
      archived: validatedParams.archived,
      searchQuery: validatedParams.q,
      tagIds: validatedParams.tags,
      deckId: validatedParams.deck_id,
      state: validatedParams.state,
      sortField,
      sortDirection,
    };

    // 6. Call service
    const result = await listFlashcards(locals.supabase, filters);

    // 7. Return response
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  } catch (error) {
    // Handle Zod validation errors
    if (error instanceof z.ZodError) {
      const details = error.errors.reduce((acc, err) => {
        acc[err.path.join('.')] = err.message;
        return acc;
      }, {} as Record<string, string>);

      return new Response(
        JSON.stringify(createErrorResponse('VALIDATION_ERROR', 'Invalid query parameters', details)),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Handle other errors
    console.error('Error listing flashcards:', error);
    return new Response(
      JSON.stringify(createErrorResponse('INTERNAL_ERROR', 'An unexpected error occurred')),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
```

**Acceptance Criteria**:
- Endpoint accessible at `/api/flashcards`
- GET requests handled correctly
- Query parameters validated
- Authentication enforced
- Errors formatted consistently
- Response format matches specification

### Step 4: Update Error Utilities (if needed)
**File**: `src/lib/errors.ts`

1. Ensure `createErrorResponse` helper exists
2. Add any missing error codes
3. Ensure timestamp formatting is ISO 8601
4. Export error types

**Acceptance Criteria**:
- Helper function creates consistent error format
- All error codes documented
- TypeScript types exported

### Step 5: Test with Supabase Client
**Manual Testing**

1. Start development server
2. Authenticate as test user
3. Test basic request: `GET /api/flashcards`
4. Test pagination: `GET /api/flashcards?page=2&limit=10`
5. Test search: `GET /api/flashcards?q=test`
6. Test tag filtering: `GET /api/flashcards?tags=uuid1,uuid2`
7. Test deck filtering: `GET /api/flashcards?deck_id=uuid`
8. Test state filtering: `GET /api/flashcards?state=review`
9. Test sorting: `GET /api/flashcards?sort=due:asc`
10. Test archived: `GET /api/flashcards?archived=true`
11. Test combined filters
12. Test empty results
13. Test invalid parameters (expect 400)
14. Test without authentication (expect 401)

**Acceptance Criteria**:
- All test cases pass
- Response times acceptable (< 200ms)
- Empty results return valid structure
- Errors formatted correctly

### Step 6: Add Integration Tests (Optional but Recommended)
**File**: `src/lib/services/flashcard.service.test.ts`

1. Set up test database/Supabase instance
2. Create test fixtures (users, flashcards, tags)
3. Test service method with various filters
4. Test pagination edge cases (first page, last page, beyond last)
5. Test empty results
6. Test error handling
7. Clean up test data

**Test Cases**:
- List all flashcards (no filters)
- Paginate through all results
- Search by text (partial match, case insensitive)
- Filter by single tag
- Filter by multiple tags (OR logic)
- Filter by deck
- Filter by state
- Include archived cards
- Sort by each field (asc and desc)
- Combine multiple filters
- Test with no results
- Test with large datasets

**Acceptance Criteria**:
- All tests pass
- Code coverage > 80%
- Edge cases covered
- Tests are deterministic

### Step 7: Add API Documentation
**File**: Update API documentation (README or OpenAPI spec)

1. Document endpoint URL
2. Document all query parameters
3. Document response format
4. Add example requests and responses
5. Document error codes
6. Add authentication requirements

**Acceptance Criteria**:
- Documentation complete and accurate
- Examples tested and verified
- Error scenarios documented

### Step 8: Performance Testing
**Tools**: Use curl, Postman, or k6 for load testing

1. Test with empty database (baseline)
2. Test with typical user dataset (~100 cards)
3. Test with large dataset (~1000 cards)
4. Test with complex filters
5. Test concurrent requests
6. Measure query execution times
7. Profile slow queries with Supabase dashboard

**Metrics to Measure**:
- Average response time
- 95th percentile response time
- Database query execution time
- Payload size
- Error rate

**Acceptance Criteria**:
- Average response time < 200ms
- 95th percentile < 500ms
- No database connection pool exhaustion
- No memory leaks
- Query plan uses indexes efficiently

### Step 9: Code Review Checklist

**Security**:
- [ ] Authentication enforced by middleware
- [ ] RLS policies active and correct
- [ ] All inputs validated
- [ ] No SQL injection vulnerabilities
- [ ] Error messages don't leak sensitive data

**Code Quality**:
- [ ] TypeScript types used throughout
- [ ] No `any` types
- [ ] Consistent error handling
- [ ] Proper logging implemented
- [ ] Code follows project style guide

**Functionality**:
- [ ] All query parameters work correctly
- [ ] Pagination math is correct
- [ ] Empty results handled gracefully
- [ ] Tags loaded efficiently (no N+1)
- [ ] Sorting works for all fields
- [ ] Filters can be combined

**Performance**:
- [ ] Database indexes used
- [ ] No unnecessary queries
- [ ] Response payload optimized
- [ ] Query execution time acceptable
- [ ] Parallel queries where possible

**Documentation**:
- [ ] Code commented appropriately
- [ ] API documentation updated
- [ ] Types documented
- [ ] Error codes documented

### Step 10: Deployment Checklist

**Pre-Deployment**:
- [ ] All tests passing
- [ ] Linter checks passing
- [ ] TypeScript compiles without errors
- [ ] Code reviewed and approved
- [ ] Performance tested
- [ ] Database migrations applied (if any)

**Deployment**:
- [ ] Deploy to staging environment
- [ ] Smoke test on staging
- [ ] Monitor error logs
- [ ] Test authentication flow
- [ ] Deploy to production
- [ ] Monitor error rates and performance

**Post-Deployment**:
- [ ] Verify endpoint accessible
- [ ] Check authentication working
- [ ] Monitor response times
- [ ] Check error logs for issues
- [ ] Update status page/changelog
- [ ] Notify team of deployment

**Rollback Plan**:
- If critical issues found, revert deployment
- Fallback to previous version
- Investigate and fix issues
- Re-deploy after verification

---

## Summary

This endpoint provides a robust, performant, and secure way to list user flashcards with filtering, search, and pagination. Key considerations:

1. **Security**: Authentication required, RLS policies enforced, all inputs validated
2. **Performance**: Indexed queries, efficient JOINs, reasonable pagination limits
3. **Usability**: Flexible filtering, search, and sorting options
4. **Maintainability**: Clean separation of concerns (validation, service, endpoint), comprehensive error handling
5. **Scalability**: Stateless design, efficient queries, horizontal scaling ready

The implementation follows the tech stack guidelines (Astro, Supabase, TypeScript, Zod) and project conventions for code organization and error handling.
