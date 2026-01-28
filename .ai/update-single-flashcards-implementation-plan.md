# API Endpoint Implementation Plan: PUT /api/flashcards/:id

## 1. Endpoint Overview

The `PUT /api/flashcards/:id` endpoint allows authenticated users to update an existing flashcard. Users can modify the front text (question), back text (answer), and associated tags. When the front or back fields are updated, the system automatically creates a backup of the previous version with a 24-hour time-to-live (TTL) via a database trigger, enabling the rollback feature.

**Key Features**:
- Partial updates (all fields optional)
- Automatic backup creation for content changes
- Tag reassignment (replaces all existing tags)
- Full flashcard details returned in response

## 2. Request Details

### HTTP Method
`PUT`

### URL Structure
```
PUT /api/flashcards/:id
```

### Path Parameters
- **id** (required): UUID of the flashcard to update
  - Format: Valid UUID v4
  - Example: `550e8400-e29b-41d4-a716-446655440000`

### Headers
- **Authorization** (required): `Bearer <jwt_token>`
- **Content-Type**: `application/json`

### Request Body
All fields are optional, but at least one field must be provided.

```typescript
{
  front?: string;      // Updated question text (1-5000 chars, Markdown)
  back?: string;       // Updated answer text (1-5000 chars, Markdown)
  tag_ids?: string[];  // Array of tag UUIDs (replaces existing tags)
}
```

**Validation Rules**:
- `front` (optional):
  - String type
  - Length: 1-5000 characters
  - Format: Valid Markdown (no HTML tags)
  - Non-empty if provided
- `back` (optional):
  - String type
  - Length: 1-5000 characters
  - Format: Valid Markdown (no HTML tags)
  - Non-empty if provided
- `tag_ids` (optional):
  - Array of strings
  - Each element must be a valid UUID
  - Tags must exist in database and be active
  - Empty array allowed (removes all tags)
- At least one field (front, back, or tag_ids) must be provided

### Example Request
```json
{
  "front": "What is the SOLID principle in software engineering?",
  "back": "SOLID is an acronym for five design principles: Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, and Dependency Inversion.",
  "tag_ids": ["a1b2c3d4-e5f6-7890-abcd-ef1234567890", "b2c3d4e5-f6a7-8901-bcde-f12345678901"]
}
```

## 3. Response Details

### Success Response (200 OK)

Returns the complete flashcard details including updated content, tags, decks, FSRS state, and backup status.

```typescript
{
  id: string;
  front: string;
  back: string;
  tags: TagReference[];           // Array of {id, name}
  decks: DeckReference[];         // Array of {id, name}
  source_metadata: SourceMetadata | null;
  generation_batch_id: string | null;
  state: CardState;               // 'new' | 'learning' | 'review' | 'relearning'
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  due: string | null;
  last_review: string | null;
  is_archived: boolean;
  has_backup: boolean;            // true if backup exists
  created_at: string;
  updated_at: string;             // Updated to current timestamp
}
```

### Error Responses

#### 400 Bad Request
Invalid request format or missing required data.
```json
{
  "error": {
    "code": "BAD_REQUEST",
    "message": "Invalid request body",
    "details": {
      "issues": ["At least one field must be provided"]
    }
  },
  "timestamp": "2026-01-28T10:00:00Z"
}
```

#### 401 Unauthorized
Missing or invalid authentication token.
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required",
    "details": {}
  },
  "timestamp": "2026-01-28T10:00:00Z"
}
```

#### 404 Not Found
Flashcard doesn't exist or user doesn't own it.
```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Flashcard not found",
    "details": {}
  },
  "timestamp": "2026-01-28T10:00:00Z"
}
```

#### 422 Unprocessable Entity
Validation failed for provided data.
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "front": "Text exceeds maximum length of 5000 characters",
      "tag_ids": ["Invalid tag ID: abc123 - tag does not exist or is inactive"]
    }
  },
  "timestamp": "2026-01-28T10:00:00Z"
}
```

#### 500 Internal Server Error
Unexpected server error.
```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred",
    "details": {}
  },
  "timestamp": "2026-01-28T10:00:00Z"
}
```

## 4. Types Used

### Command Model (Request)
```typescript
// From src/types.ts
export interface UpdateFlashcardCommand {
  front?: string;
  back?: string;
  tag_ids?: string[];
}
```

### Response DTO
```typescript
// From src/types.ts
export interface FlashcardDetailDTO {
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

export interface TagReference {
  id: string;
  name: string;
}

export interface DeckReference {
  id: string;
  name: string;
}

export interface SourceMetadata {
  excerpt: string;
  offsets: {
    start: number;
    end: number;
  };
}

export type CardState = 'new' | 'learning' | 'review' | 'relearning';
```

## 5. Data Flow

### High-Level Flow
```
1. User sends PUT request with auth token and update data
2. Middleware validates JWT token and extracts user context
3. Endpoint handler validates request body using Zod schema
4. Service layer validates flashcard ownership and tag_ids
5. Database transaction begins:
   a. Update flashcard content (front, back)
   b. Database trigger creates backup if front/back changed
   c. Sync card_tags (delete old, insert new)
   d. Commit transaction
6. Fetch updated flashcard with full details (tags, decks, backup status)
7. Return FlashcardDetailDTO to client
```

### Detailed Flow Diagram

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │ PUT /api/flashcards/:id + JWT + body
       ▼
┌─────────────────────┐
│  Astro Middleware   │
│  - Validate JWT     │
│  - Extract user_id  │
└──────┬──────────────┘
       │ Request + user context
       ▼
┌─────────────────────────────────┐
│  API Handler                    │
│  src/pages/api/flashcards/[id].ts │
│  - Validate path param (UUID)   │
│  - Validate body (Zod)          │
└──────┬──────────────────────────┘
       │ Validated request
       ▼
┌─────────────────────────────────┐
│  Flashcard Service              │
│  src/lib/services/flashcard.service.ts │
│  - Fetch flashcard by ID        │
│  - Check ownership (RLS)        │
│  - Validate tag_ids exist       │
└──────┬──────────────────────────┘
       │ Validation passed
       ▼
┌─────────────────────────────────┐
│  Database Transaction           │
│  1. UPDATE flashcards           │
│     SET front=?, back=?         │
│     (trigger creates backup)    │
│  2. DELETE FROM card_tags       │
│     WHERE card_id=?             │
│  3. INSERT INTO card_tags       │
│     (new tag associations)      │
└──────┬──────────────────────────┘
       │ Transaction committed
       ▼
┌─────────────────────────────────┐
│  Fetch Updated Flashcard        │
│  - Join with tags               │
│  - Join with decks              │
│  - Check backup existence       │
└──────┬──────────────────────────┘
       │ FlashcardDetailDTO
       ▼
┌─────────────┐
│   Client    │
│  200 OK     │
└─────────────┘
```

### Database Interactions

1. **Flashcard Ownership Check**:
   ```sql
   SELECT id, user_id, front, back, is_archived
   FROM flashcards
   WHERE id = $1 AND user_id = $2 AND is_archived = false;
   ```

2. **Tag Validation**:
   ```sql
   SELECT id, name, is_active
   FROM tags
   WHERE id = ANY($1) AND is_active = true;
   ```

3. **Update Flashcard** (within transaction):
   ```sql
   UPDATE flashcards
   SET 
     front = COALESCE($1, front),
     back = COALESCE($2, back),
     updated_at = NOW()
   WHERE id = $3 AND user_id = $4
   RETURNING *;
   ```
   Note: The `backup_flashcard_before_update()` trigger runs automatically before this update.

4. **Sync Tags** (within same transaction):
   ```sql
   -- Delete existing tags
   DELETE FROM card_tags WHERE card_id = $1;
   
   -- Insert new tags (if any)
   INSERT INTO card_tags (card_id, tag_id)
   VALUES ($1, unnest($2::uuid[]));
   ```

5. **Fetch Updated Flashcard**:
   ```sql
   SELECT 
     f.*,
     COALESCE(
       json_agg(
         json_build_object('id', t.id, 'name', t.name)
       ) FILTER (WHERE t.id IS NOT NULL),
       '[]'
     ) as tags,
     COALESCE(
       json_agg(
         json_build_object('id', d.id, 'name', d.name)
       ) FILTER (WHERE d.id IS NOT NULL),
       '[]'
     ) as decks,
     EXISTS(SELECT 1 FROM flashcard_backups WHERE flashcard_id = f.id) as has_backup
   FROM flashcards f
   LEFT JOIN card_tags ct ON ct.card_id = f.id
   LEFT JOIN tags t ON t.id = ct.tag_id
   LEFT JOIN card_decks cd ON cd.card_id = f.id
   LEFT JOIN decks d ON d.id = cd.deck_id
   WHERE f.id = $1 AND f.user_id = $2
   GROUP BY f.id;
   ```

## 6. Security Considerations

### Authentication
- **JWT Validation**: All requests must include a valid JWT token in the Authorization header
- **Token Expiry**: Tokens expire after 1 hour (configurable in Supabase)
- **User Context**: User ID extracted from `auth.uid()` in middleware
- **Implementation**: Astro middleware validates token before request reaches handler

### Authorization
- **Row Level Security (RLS)**: Database policies enforce `user_id = auth.uid()` automatically
- **Ownership Check**: Users can only update their own flashcards
- **No Privilege Escalation**: Cannot modify FSRS state or system fields directly
- **RLS Policy** (already exists in database):
  ```sql
  CREATE POLICY "flashcards_update_authenticated" ON flashcards
    FOR UPDATE TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());
  ```

### Input Validation and Sanitization

1. **Path Parameter**:
   - Validate UUID format before database query
   - Prevent SQL injection via parameterized queries

2. **Request Body**:
   - Zod schema validation for type safety
   - String length limits (1-5000 chars)
   - Markdown validation (no HTML tags allowed)
   - XSS prevention via sanitization library (e.g., DOMPurify for Markdown)

3. **Tag IDs**:
   - Validate UUID format
   - Verify tags exist in database
   - Check tags are active (`is_active = true`)
   - Prevent tag injection by querying database

4. **Mass Assignment Protection**:
   - Only allow front, back, tag_ids fields
   - Ignore any other fields in request body
   - Cannot modify: user_id, id, FSRS fields, timestamps, generation_batch_id

### Potential Security Threats

| Threat | Mitigation |
|--------|-----------|
| **IDOR (Insecure Direct Object Reference)** | RLS policies enforce ownership checks |
| **SQL Injection** | Parameterized queries via Supabase client |
| **XSS (Cross-Site Scripting)** | Markdown sanitization, no HTML allowed |
| **Tag Injection** | Validate tag_ids against database |
| **Token Theft** | HTTPS only, httpOnly cookies, short expiry |
| **Race Conditions** | Database transactions ensure atomicity |
| **Mass Assignment** | Explicit field whitelisting in update |
| **Backup Manipulation** | Backup creation via trigger (server-side only) |

### Additional Security Measures
- **HTTPS Only**: All API communication over TLS 1.3
- **CORS Configuration**: Restrict origins to frontend domain
- **Rate Limiting**: 1000 requests per minute per user (enforced by middleware)
- **Audit Logging**: Update operations logged via `updated_at` timestamp

## 7. Error Handling

### Error Scenarios and Responses

| Scenario | Status Code | Error Code | Message |
|----------|-------------|------------|---------|
| Missing JWT token | 401 | UNAUTHORIZED | Authentication required |
| Invalid/expired JWT | 401 | UNAUTHORIZED | Invalid or expired token |
| Invalid UUID format for :id | 400 | BAD_REQUEST | Invalid flashcard ID format |
| Empty request body | 400 | BAD_REQUEST | At least one field must be provided |
| Invalid field types | 400 | BAD_REQUEST | Invalid request body format |
| Flashcard not found | 404 | NOT_FOUND | Flashcard not found |
| Flashcard not owned by user | 404 | NOT_FOUND | Flashcard not found (RLS filters it out) |
| Flashcard is archived | 404 | NOT_FOUND | Flashcard not found |
| front/back too long | 422 | VALIDATION_ERROR | Text exceeds maximum length |
| front/back contains HTML | 422 | VALIDATION_ERROR | HTML tags are not allowed |
| Invalid tag_ids (not UUIDs) | 422 | VALIDATION_ERROR | Invalid tag ID format |
| Tag doesn't exist | 422 | VALIDATION_ERROR | Tag does not exist |
| Tag is inactive | 422 | VALIDATION_ERROR | Tag is not active |
| Database connection failure | 500 | INTERNAL_ERROR | Database connection failed |
| Transaction rollback | 500 | INTERNAL_ERROR | Failed to update flashcard |
| Unexpected error | 500 | INTERNAL_ERROR | An unexpected error occurred |

### Error Response Format

All errors follow the standard ErrorResponse format:

```typescript
{
  error: {
    code: string;           // Machine-readable error code
    message: string;        // Human-readable error message
    details?: object;       // Additional context (validation errors, etc.)
  };
  timestamp: string;        // ISO 8601 timestamp
}
```

### Error Handling Implementation Strategy

1. **Validation Errors** (400/422):
   - Caught by Zod schema validation
   - Return detailed field-level errors in `details` object
   - Example:
     ```typescript
     {
       error: {
         code: "VALIDATION_ERROR",
         message: "Validation failed",
         details: {
           front: "Text exceeds maximum length of 5000 characters",
           tag_ids: ["Invalid tag ID: abc123"]
         }
       },
       timestamp: "2026-01-28T10:00:00Z"
     }
     ```

2. **Authentication Errors** (401):
   - Thrown by middleware
   - Generic message to avoid leaking security info
   - Do not reveal whether token was invalid or expired

3. **Authorization Errors** (404 instead of 403):
   - Return 404 when flashcard not found OR not owned by user
   - Prevents information leakage about flashcard existence
   - RLS automatically filters unauthorized resources

4. **Database Errors** (500):
   - Catch Supabase/Postgres errors
   - Log detailed error server-side
   - Return generic message to client
   - Do not expose database schema or internals

5. **Transaction Rollback**:
   - Any error during transaction causes automatic rollback
   - No partial updates (atomicity guaranteed)
   - Return 500 with generic message

### Error Logging Strategy

- **Client Errors (4xx)**: Log at INFO level (expected errors)
- **Server Errors (5xx)**: Log at ERROR level with full stack trace
- **Sensitive Data**: Never log JWT tokens, user passwords, or sensitive content
- **Error Context**: Include request ID, user ID, timestamp, endpoint

## 8. Performance Considerations

### Optimization Strategies

1. **Database Queries**:
   - **Single Transaction**: All updates (flashcard + tags) in one transaction
   - **Batch Operations**: Use `unnest()` for inserting multiple tags
   - **Efficient Joins**: Single query with LEFT JOINs to fetch tags and decks
   - **Indexed Lookups**: Utilize existing indexes on `flashcards(user_id, id)`

2. **Reduce Round Trips**:
   - Minimize database calls (3 queries total: validate, update, fetch)
   - Use RETURNING clause to get updated data
   - Aggregate tags/decks with json_agg() in single query

3. **Caching Opportunities**:
   - Tag validation results can be cached (tags rarely change)
   - User profile/role can be cached in JWT claims

4. **Connection Pooling**:
   - Supabase handles connection pooling automatically
   - Reuse Supabase client instance

### Potential Bottlenecks

1. **Tag Validation Query**:
   - Problem: Separate query to validate all tag_ids
   - Impact: Additional round trip if many tags
   - Mitigation: Use `WHERE id = ANY($1)` for batch lookup

2. **N+1 Query Problem**:
   - Problem: Fetching tags/decks for flashcard
   - Impact: Multiple queries if not using joins
   - Mitigation: Use LEFT JOINs with json_agg() aggregation

3. **Transaction Locks**:
   - Problem: UPDATE operations lock rows
   - Impact: Concurrent updates on same flashcard may block
   - Mitigation: Keep transactions short, use optimistic locking if needed

4. **Markdown Sanitization**:
   - Problem: CPU-intensive for large text
   - Impact: Response time increases with content length
   - Mitigation: Max length constraint (5000 chars), sanitize only if needed

### Expected Performance

- **Average Response Time**: 50-150ms
  - JWT validation: ~10ms
  - Zod validation: ~5ms
  - Database queries: ~30-100ms (3 queries)
  - Response serialization: ~5ms

- **Throughput**: 500-1000 requests/second per instance
- **Database Load**: Low (simple UPDATE and SELECT queries)

### Scalability Considerations

- **Stateless Design**: No server-side sessions, scales horizontally
- **RLS in Database**: Moves authorization logic to database layer
- **Supabase Auto-scaling**: Database scales automatically under load
- **CDN for Static Assets**: API responses not cacheable (user-specific)

## 9. Implementation Steps

### Step 1: Set Up Validation Schema
**File**: `src/lib/validation/flashcard.schema.ts`

Create Zod schema for request validation:
```typescript
import { z } from 'zod';

export const updateFlashcardSchema = z.object({
  front: z.string().min(1).max(5000).optional(),
  back: z.string().min(1).max(5000).optional(),
  tag_ids: z.array(z.string().uuid()).optional(),
}).refine(
  (data) => data.front !== undefined || data.back !== undefined || data.tag_ids !== undefined,
  { message: "At least one field must be provided" }
);

export const flashcardIdSchema = z.string().uuid();
```

### Step 2: Create Service Layer
**File**: `src/lib/services/flashcard.service.ts`

Implement business logic for flashcard updates:
```typescript
import type { SupabaseClient } from '@/db/supabase.client';
import type { FlashcardDetailDTO, UpdateFlashcardCommand } from '@/types';
import { ApiError } from '@/lib/errors';

export class FlashcardService {
  constructor(private supabase: SupabaseClient) {}

  async updateFlashcard(
    flashcardId: string,
    userId: string,
    command: UpdateFlashcardCommand
  ): Promise<FlashcardDetailDTO> {
    // 1. Validate flashcard exists and user owns it
    const flashcard = await this.validateOwnership(flashcardId, userId);
    
    // 2. Validate tag_ids if provided
    if (command.tag_ids !== undefined) {
      await this.validateTags(command.tag_ids);
    }
    
    // 3. Start transaction
    const { data, error } = await this.supabase.rpc('update_flashcard_with_tags', {
      p_flashcard_id: flashcardId,
      p_user_id: userId,
      p_front: command.front ?? null,
      p_back: command.back ?? null,
      p_tag_ids: command.tag_ids ?? null
    });
    
    if (error) {
      throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to update flashcard');
    }
    
    // 4. Fetch updated flashcard with full details
    return await this.getFlashcardDetail(flashcardId, userId);
  }

  private async validateOwnership(flashcardId: string, userId: string) {
    const { data, error } = await this.supabase
      .from('flashcards')
      .select('id, front, back')
      .eq('id', flashcardId)
      .eq('user_id', userId)
      .eq('is_archived', false)
      .single();
    
    if (error || !data) {
      throw new ApiError(404, 'NOT_FOUND', 'Flashcard not found');
    }
    
    return data;
  }

  private async validateTags(tagIds: string[]) {
    if (tagIds.length === 0) return; // Empty array is valid (removes all tags)
    
    const { data, error } = await this.supabase
      .from('tags')
      .select('id')
      .in('id', tagIds)
      .eq('is_active', true);
    
    if (error) {
      throw new ApiError(500, 'INTERNAL_ERROR', 'Failed to validate tags');
    }
    
    if (data.length !== tagIds.length) {
      const foundIds = new Set(data.map(t => t.id));
      const invalidIds = tagIds.filter(id => !foundIds.has(id));
      throw new ApiError(
        422,
        'VALIDATION_ERROR',
        'Invalid tag IDs',
        { invalid_tag_ids: invalidIds }
      );
    }
  }

  async getFlashcardDetail(
    flashcardId: string,
    userId: string
  ): Promise<FlashcardDetailDTO> {
    const { data, error } = await this.supabase
      .from('flashcards')
      .select(`
        *,
        tags:card_tags(tag:tags(id, name)),
        decks:card_decks(deck:decks(id, name))
      `)
      .eq('id', flashcardId)
      .eq('user_id', userId)
      .single();
    
    if (error || !data) {
      throw new ApiError(404, 'NOT_FOUND', 'Flashcard not found');
    }
    
    // Check if backup exists
    const { data: backup } = await this.supabase
      .from('flashcard_backups')
      .select('flashcard_id')
      .eq('flashcard_id', flashcardId)
      .single();
    
    return {
      id: data.id,
      front: data.front,
      back: data.back,
      tags: data.tags.map((t: any) => ({ id: t.tag.id, name: t.tag.name })),
      decks: data.decks.map((d: any) => ({ id: d.deck.id, name: d.deck.name })),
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
      has_backup: !!backup,
      created_at: data.created_at,
      updated_at: data.updated_at
    };
  }
}
```

### Step 3: Create Database RPC Function (Optional Optimization)
**File**: Create new migration or add to existing service functions

```sql
CREATE OR REPLACE FUNCTION update_flashcard_with_tags(
  p_flashcard_id UUID,
  p_user_id UUID,
  p_front TEXT DEFAULT NULL,
  p_back TEXT DEFAULT NULL,
  p_tag_ids UUID[] DEFAULT NULL
)
RETURNS void
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Update flashcard (trigger will create backup automatically)
  UPDATE flashcards
  SET 
    front = COALESCE(p_front, front),
    back = COALESCE(p_back, back),
    updated_at = NOW()
  WHERE id = p_flashcard_id AND user_id = p_user_id;
  
  -- Update tags if provided
  IF p_tag_ids IS NOT NULL THEN
    -- Delete existing tags
    DELETE FROM card_tags WHERE card_id = p_flashcard_id;
    
    -- Insert new tags (if array not empty)
    IF array_length(p_tag_ids, 1) > 0 THEN
      INSERT INTO card_tags (card_id, tag_id)
      SELECT p_flashcard_id, unnest(p_tag_ids);
    END IF;
  END IF;
END;
$$;

COMMENT ON FUNCTION update_flashcard_with_tags IS 
  'Updates flashcard content and tags in a single transaction';
```

### Step 4: Create Error Handler
**File**: `src/lib/errors/index.ts`

```typescript
export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function handleError(error: unknown): Response {
  console.error('API Error:', error);
  
  if (error instanceof ApiError) {
    return new Response(
      JSON.stringify({
        error: {
          code: error.code,
          message: error.message,
          details: error.details || {}
        },
        timestamp: new Date().toISOString()
      }),
      {
        status: error.statusCode,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
  
  // Unexpected errors
  return new Response(
    JSON.stringify({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
        details: {}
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

### Step 5: Create Markdown Sanitizer
**File**: `src/lib/utils/markdown.ts`

```typescript
import { marked } from 'marked';
import DOMPurify from 'isomorphic-dompurify';

export function sanitizeMarkdown(text: string): string {
  // Parse markdown to HTML
  const html = marked.parse(text);
  
  // Sanitize HTML (remove script tags, event handlers, etc.)
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [], // Strip all HTML, keep only text
    KEEP_CONTENT: true
  });
  
  return clean;
}

export function validateMarkdown(text: string): boolean {
  // Check if text contains HTML tags
  const htmlTagPattern = /<[^>]*>/g;
  return !htmlTagPattern.test(text);
}
```

### Step 6: Implement API Endpoint
**File**: `src/pages/api/flashcards/[id].ts`

```typescript
import type { APIRoute } from 'astro';
import { FlashcardService } from '@/lib/services/flashcard.service';
import { updateFlashcardSchema, flashcardIdSchema } from '@/lib/validation/flashcard.schema';
import { handleError, ApiError } from '@/lib/errors';
import { validateMarkdown } from '@/lib/utils/markdown';

export const prerender = false;

export const PUT: APIRoute = async ({ params, request, locals }) => {
  try {
    // 1. Validate authentication (done by middleware)
    const user = locals.user;
    if (!user) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    
    // 2. Validate path parameter
    const { id } = params;
    const flashcardIdResult = flashcardIdSchema.safeParse(id);
    if (!flashcardIdResult.success) {
      throw new ApiError(400, 'BAD_REQUEST', 'Invalid flashcard ID format');
    }
    
    // 3. Parse and validate request body
    const body = await request.json();
    const validationResult = updateFlashcardSchema.safeParse(body);
    
    if (!validationResult.success) {
      throw new ApiError(
        400,
        'BAD_REQUEST',
        'Invalid request body',
        { issues: validationResult.error.issues }
      );
    }
    
    const command = validationResult.data;
    
    // 4. Validate markdown (no HTML tags)
    if (command.front && !validateMarkdown(command.front)) {
      throw new ApiError(
        422,
        'VALIDATION_ERROR',
        'HTML tags are not allowed in front field'
      );
    }
    
    if (command.back && !validateMarkdown(command.back)) {
      throw new ApiError(
        422,
        'VALIDATION_ERROR',
        'HTML tags are not allowed in back field'
      );
    }
    
    // 5. Update flashcard via service
    const service = new FlashcardService(locals.supabase);
    const updatedFlashcard = await service.updateFlashcard(
      flashcardIdResult.data,
      user.id,
      command
    );
    
    // 6. Return success response
    return new Response(
      JSON.stringify(updatedFlashcard),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }
    );
    
  } catch (error) {
    return handleError(error);
  }
};
```

### Step 7: Update Middleware (if needed)
**File**: `src/middleware/index.ts`

Ensure JWT validation and user context extraction:
```typescript
import { defineMiddleware } from 'astro:middleware';
import { createClient } from '@supabase/supabase-js';

export const onRequest = defineMiddleware(async ({ request, locals }, next) => {
  // Initialize Supabase client
  const supabase = createClient(
    import.meta.env.SUPABASE_URL,
    import.meta.env.SUPABASE_ANON_KEY,
    { auth: { persistSession: false } }
  );
  
  locals.supabase = supabase;
  
  // Extract JWT from Authorization header
  const authHeader = request.headers.get('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    
    // Validate JWT
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (!error && user) {
      locals.user = {
        id: user.id,
        email: user.email!,
        role: user.user_metadata?.role || 'user'
      };
    }
  }
  
  return next();
});
```

### Step 8: Add Type Definitions for Locals
**File**: `src/env.d.ts`

```typescript
/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    supabase: import('@supabase/supabase-js').SupabaseClient;
    user?: {
      id: string;
      email: string;
      role: 'user' | 'admin';
    };
  }
}
```

### Step 9: Write Unit Tests
**File**: `src/lib/services/__tests__/flashcard.service.test.ts`

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { FlashcardService } from '../flashcard.service';
import { ApiError } from '@/lib/errors';

describe('FlashcardService.updateFlashcard', () => {
  let service: FlashcardService;
  let mockSupabase: any;
  
  beforeEach(() => {
    mockSupabase = {
      from: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn(),
      in: vi.fn().mockReturnThis(),
      rpc: vi.fn()
    };
    
    service = new FlashcardService(mockSupabase);
  });
  
  it('should update flashcard successfully', async () => {
    // Test implementation
  });
  
  it('should throw 404 when flashcard not found', async () => {
    // Test implementation
  });
  
  it('should throw 422 when tag_ids are invalid', async () => {
    // Test implementation
  });
  
  // More test cases...
});
```

### Step 10: Integration Testing
**File**: `tests/api/flashcards.test.ts`

```typescript
import { describe, it, expect } from 'vitest';
import { app } from '@/test-utils/app';

describe('PUT /api/flashcards/:id', () => {
  it('should update flashcard with valid data', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/flashcards/valid-uuid',
      headers: {
        'Authorization': 'Bearer valid-token',
        'Content-Type': 'application/json'
      },
      payload: {
        front: 'Updated question',
        back: 'Updated answer'
      }
    });
    
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      front: 'Updated question',
      back: 'Updated answer'
    });
  });
  
  // More integration tests...
});
```

### Step 11: Documentation
**File**: Update API documentation with examples and error scenarios

### Step 12: Manual Testing Checklist
- [ ] Test with valid data (front only)
- [ ] Test with valid data (back only)
- [ ] Test with valid data (tag_ids only)
- [ ] Test with all fields
- [ ] Test with empty array for tag_ids (remove all tags)
- [ ] Test with invalid UUID for :id
- [ ] Test with non-existent flashcard ID
- [ ] Test with flashcard owned by another user
- [ ] Test with archived flashcard
- [ ] Test without authentication token
- [ ] Test with expired token
- [ ] Test with empty request body
- [ ] Test with text exceeding 5000 chars
- [ ] Test with HTML tags in front/back
- [ ] Test with invalid tag_ids (non-UUID)
- [ ] Test with non-existent tag_ids
- [ ] Test with inactive tag_ids
- [ ] Verify backup is created when front/back changes
- [ ] Verify backup is NOT created when only tags change
- [ ] Test concurrent updates on same flashcard
- [ ] Performance test with multiple tags

---

## Summary

This implementation plan provides comprehensive guidance for building the PUT /api/flashcards/:id endpoint. Key highlights:

- **Atomic Updates**: Database transaction ensures all-or-nothing updates
- **Automatic Backup**: Trigger handles backup creation transparently
- **Security First**: JWT validation, RLS policies, input sanitization
- **Comprehensive Validation**: Zod schemas, tag verification, ownership checks
- **Error Handling**: Detailed error responses with proper status codes
- **Performance**: Optimized queries, batch operations, minimal round trips
- **Maintainability**: Service layer abstraction, clear separation of concerns
- **Testability**: Unit and integration test structure provided

The endpoint follows REST best practices, adheres to the tech stack (Astro, Supabase, TypeScript), and implements all security and business logic requirements from the API specification.
