# API Endpoint Implementation Plan: GET /api/tags

## 1. Endpoint Overview

The GET `/api/tags` endpoint retrieves a list of tags available in the system. By default, it returns only active tags visible to all authenticated users. Administrators can optionally request to include inactive tags by setting the `include_inactive` query parameter to `true`.

**Key Features**:
- Public endpoint for all authenticated users
- Returns active tags by default
- Admin-only access to inactive tags
- Simple, lightweight response structure
- No pagination required (small dataset)

**Primary Use Cases**:
- Populating tag selection dropdowns in flashcard creation forms
- Displaying available tags for filtering flashcards
- Admin tag management interfaces

## 2. Request Details

### HTTP Method
`GET`

### URL Structure
```
/api/tags
```

### Authentication
- **Required**: Yes
- **Method**: Session-based authentication via Supabase Auth
- **Verification**: User session must be valid and active

### Authorization
- **Default behavior**: All authenticated users can access active tags
- **Admin behavior**: Only users with `role='admin'` in the `profiles` table can access inactive tags

### Query Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `include_inactive` | boolean | No | `false` | Include inactive tags in response (admin only) |

**Query Parameter Examples**:
```
GET /api/tags
GET /api/tags?include_inactive=false
GET /api/tags?include_inactive=true
```

### Request Headers
```
Cookie: sb-<project-ref>-auth-token=<session-token>
```

### Request Body
None (GET request)

## 3. Response Details

### Success Response (200 OK)

**Content-Type**: `application/json`

**Body Structure**:
```json
{
  "tags": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "programming",
      "is_active": true,
      "created_at": "2026-01-15T10:00:00.000Z"
    },
    {
      "id": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
      "name": "mathematics",
      "is_active": true,
      "created_at": "2026-01-16T14:30:00.000Z"
    }
  ]
}
```

**Response Type**: `TagsListResponseDTO`

### Error Responses

#### 400 Bad Request
**Scenario**: Invalid query parameter format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid query parameter: include_inactive must be a boolean"
  },
  "timestamp": "2026-01-28T10:30:00.000Z"
}
```

#### 401 Unauthorized
**Scenario**: No valid authentication session

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  },
  "timestamp": "2026-01-28T10:30:00.000Z"
}
```

#### 403 Forbidden
**Scenario**: Non-admin user attempting to access inactive tags

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Admin access required to view inactive tags"
  },
  "timestamp": "2026-01-28T10:30:00.000Z"
}
```

#### 500 Internal Server Error
**Scenario**: Database connection failure or unexpected error

```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred while fetching tags"
  },
  "timestamp": "2026-01-28T10:30:00.000Z"
}
```

## 4. Types Used

### DTOs

**TagDTO** (defined in `src/types.ts`):
```typescript
interface TagDTO {
  id: string;
  name: string;
  is_active: boolean;
  created_at: string;
}
```

**TagsListResponseDTO** (defined in `src/types.ts`):
```typescript
interface TagsListResponseDTO {
  tags: TagDTO[];
}
```

**ErrorResponse** (defined in `src/types.ts`):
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

### Validation Schemas

**Query Parameter Schema**:
```typescript
import { z } from 'zod';

const GetTagsQuerySchema = z.object({
  include_inactive: z
    .enum(['true', 'false'])
    .optional()
    .default('false')
    .transform(val => val === 'true')
});

type GetTagsQuery = z.infer<typeof GetTagsQuerySchema>;
```

### Database Types

**TagRow** (from `src/db/database.types.ts`):
```typescript
type TagRow = Database['public']['Tables']['tags']['Row'];
```

## 5. Data Flow

### Flow Diagram

```
Client Request
     |
     v
[API Route: GET /api/tags]
     |
     v
[1. Parse & Validate Query Parameters (Zod)]
     |
     +---> Invalid? --> 400 Bad Request
     |
     v
[2. Verify Authentication (Supabase Auth)]
     |
     +---> Not authenticated? --> 401 Unauthorized
     |
     v
[3. Check Authorization (if include_inactive=true)]
     |
     +---> Not admin? --> 403 Forbidden
     |
     v
[4. Call TagsService.getTags()]
     |
     v
[5. Query Database via Supabase Client]
     |
     +---> Database Error? --> 500 Internal Error
     |
     v
[6. Transform TagRow[] to TagDTO[]]
     |
     v
[7. Return TagsListResponseDTO]
     |
     v
200 OK Response
```

### Detailed Flow Steps

**Step 1: Query Parameter Validation**
- Extract query parameters from `Astro.url.searchParams`
- Parse using Zod schema `GetTagsQuerySchema`
- If validation fails, return 400 with validation error details

**Step 2: Authentication Check**
- Retrieve Supabase client from `context.locals.supabase`
- Call `supabase.auth.getUser()`
- If no user or invalid session, return 401 Unauthorized

**Step 3: Authorization Check (Conditional)**
- If `include_inactive === true`:
  - Query `profiles` table for user's role
  - If `role !== 'admin'`, return 403 Forbidden
  - Otherwise, proceed to data fetch

**Step 4: Service Layer Call**
- Invoke `TagsService.getTags(supabase, includeInactive)`
- Pass Supabase client and boolean flag

**Step 5: Database Query**
- If `includeInactive === false`: Query active tags only
  ```sql
  SELECT id, name, is_active, created_at 
  FROM tags 
  WHERE is_active = true 
  ORDER BY name ASC
  ```
- If `includeInactive === true` (admin): Query all tags
  ```sql
  SELECT id, name, is_active, created_at 
  FROM tags 
  ORDER BY name ASC
  ```

**Step 6: Data Transformation**
- Map `TagRow[]` from database to `TagDTO[]`
- Format timestamps to ISO 8601 strings
- Handle null/undefined values appropriately

**Step 7: Response Construction**
- Construct `TagsListResponseDTO` object
- Return with 200 OK status
- Set `Content-Type: application/json` header

### External Service Interactions

**Supabase Auth**:
- Purpose: Verify user authentication
- Method: `supabase.auth.getUser()`
- Error Handling: Return 401 if authentication fails

**Supabase Database**:
- Purpose: Fetch tags from `tags` table
- Method: `supabase.from('tags').select('*')`
- Error Handling: Log error and return 500 if query fails

## 6. Security Considerations

### Authentication

**Method**: Session-based authentication via Supabase Auth cookies

**Implementation**:
```typescript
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
    { status: 401, headers: { 'Content-Type': 'application/json' } }
  );
}
```

**Security Measures**:
- Verify session token is present and valid
- Check token expiration
- Ensure user exists in auth.users table
- Never expose authentication implementation details in error messages

### Authorization

**Admin Check Implementation**:
```typescript
if (includeInactive) {
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profileError || profile?.role !== 'admin') {
    return new Response(
      JSON.stringify({
        error: {
          code: 'FORBIDDEN',
          message: 'Admin access required to view inactive tags'
        },
        timestamp: new Date().toISOString()
      }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
```

**Security Measures**:
- Role verification happens in application layer
- RLS policies provide defense-in-depth
- Never trust client-provided role information
- Log unauthorized access attempts

### Row Level Security (RLS)

**Database Policies**:
- Policy: `tags_select_authenticated`
- Enforcement: `USING (is_active = true)`
- Impact: Non-admin users automatically filtered to active tags only

**Admin Override**:
- Admins can query all tags because application layer verifies admin role before query
- RLS still applies, but admin check happens first

### Input Validation

**Query Parameter Sanitization**:
- Use Zod schema for type-safe parsing
- Whitelist allowed values: `['true', 'false']`
- Reject any unexpected parameters
- Never directly interpolate query params into SQL

**SQL Injection Prevention**:
- Use Supabase client's parameterized queries
- Never construct raw SQL strings
- Rely on ORM-style query builder

### Data Exposure

**Information Disclosure**:
- Tags table contains no sensitive information
- Safe to expose all fields: id, name, is_active, created_at
- Error messages should not reveal database structure
- Log detailed errors server-side only

**CORS Considerations**:
- Endpoint should only accept requests from same origin
- Set appropriate CORS headers if needed for mobile apps
- Verify Origin header in production

## 7. Error Handling

### Error Classification

#### Client Errors (4xx)

**400 Bad Request**:
- **Trigger**: Invalid query parameter format
- **Example**: `include_inactive=invalid_value`
- **Response Code**: `VALIDATION_ERROR`
- **Client Action**: Fix query parameter and retry

**401 Unauthorized**:
- **Trigger**: No valid session or expired token
- **Example**: Missing or invalid auth cookie
- **Response Code**: `UNAUTHORIZED`
- **Client Action**: Redirect to login page

**403 Forbidden**:
- **Trigger**: Non-admin requesting inactive tags
- **Example**: Regular user with `include_inactive=true`
- **Response Code**: `FORBIDDEN`
- **Client Action**: Remove `include_inactive` parameter or upgrade permissions

#### Server Errors (5xx)

**500 Internal Server Error**:
- **Trigger**: Database connection failure, unexpected exception
- **Example**: Supabase service down, network timeout
- **Response Code**: `INTERNAL_ERROR` or `DATABASE_ERROR`
- **Client Action**: Retry with exponential backoff, show user-friendly error message

### Error Response Structure

All errors follow the `ErrorResponse` interface:

```typescript
interface ErrorResponse {
  error: {
    code: string;           // Machine-readable error code
    message: string;        // Human-readable error message
    details?: Record<string, any>;  // Optional additional context
  };
  timestamp: string;        // ISO 8601 timestamp
}
```

### Error Handling Strategy

**Validation Errors**:
```typescript
const parseResult = GetTagsQuerySchema.safeParse(queryParams);

if (!parseResult.success) {
  return new Response(
    JSON.stringify({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid query parameters',
        details: parseResult.error.flatten()
      },
      timestamp: new Date().toISOString()
    }),
    { status: 400, headers: { 'Content-Type': 'application/json' } }
  );
}
```

**Database Errors**:
```typescript
try {
  const tags = await TagsService.getTags(supabase, includeInactive);
  // ... success path
} catch (error) {
  console.error('Failed to fetch tags:', error);
  
  return new Response(
    JSON.stringify({
      error: {
        code: 'DATABASE_ERROR',
        message: 'Failed to fetch tags'
      },
      timestamp: new Date().toISOString()
    }),
    { status: 500, headers: { 'Content-Type': 'application/json' } }
  );
}
```

**Unexpected Errors**:
```typescript
try {
  // ... main logic
} catch (error) {
  console.error('Unexpected error in GET /api/tags:', error);
  
  return new Response(
    JSON.stringify({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred'
      },
      timestamp: new Date().toISOString()
    }),
    { status: 500, headers: { 'Content-Type': 'application/json' } }
  );
}
```

### Logging Strategy

**What to Log**:
- Authentication failures (potential security concern)
- Authorization violations (admin access attempts)
- Database errors (infrastructure issues)
- Unexpected exceptions (bugs)

**What NOT to Log**:
- Successful requests (too noisy for simple GET)
- Valid query parameters
- User session tokens

**Log Format**:
```typescript
console.error('[GET /api/tags]', {
  error: error.message,
  userId: user?.id,
  includeInactive,
  timestamp: new Date().toISOString()
});
```

## 8. Performance Considerations

### Query Optimization

**Database Indexes**:
- Primary key index on `tags.id` (automatically created)
- Unique index on `tags.name` (defined in schema)
- Partial index on `tags.is_active` for filtering (recommended)

**Recommended Index**:
```sql
CREATE INDEX idx_tags_active ON tags (is_active, name) 
WHERE is_active = true;
```

**Query Performance**:
- Expected table size: < 100 rows
- Query time: < 10ms
- No joins required
- Simple WHERE clause with index support

### Caching Strategy

**Client-Side Caching**:
- Set `Cache-Control: public, max-age=300` (5 minutes)
- Tags change infrequently, safe to cache
- Reduce server load for repeated requests

**Server-Side Caching**:
- Consider in-memory cache for tags list
- Invalidate on tag creation/update/deletion
- Use Redis or similar for multi-instance deployments

**Implementation Example**:
```typescript
// In response headers
return new Response(JSON.stringify(responseBody), {
  status: 200,
  headers: {
    'Content-Type': 'application/json',
    'Cache-Control': 'public, max-age=300',
    'ETag': generateETag(responseBody)
  }
});
```

### Response Size

**Expected Payload**:
- Single tag: ~150 bytes
- 50 tags: ~7.5 KB
- 100 tags: ~15 KB

**Optimization**:
- No pagination needed (small dataset)
- GZIP compression reduces size by ~70%
- Consider ETag for conditional requests

### Connection Pooling

**Supabase Client**:
- Reuse client from `context.locals.supabase`
- Connection pooling handled by Supabase SDK
- No manual connection management required

### Monitoring

**Key Metrics**:
- Response time (target: < 100ms p95)
- Error rate (target: < 0.1%)
- Cache hit rate (if implemented)
- Database query duration

**Alerting Thresholds**:
- Response time > 500ms
- Error rate > 1%
- Database query time > 100ms

## 9. Implementation Steps

### Step 1: Create Validation Schema

**File**: `src/lib/validation/tags.validation.ts`

**Tasks**:
- Import Zod library
- Define `GetTagsQuerySchema` for query parameter validation
- Export schema and inferred types

**Code Structure**:
```typescript
import { z } from 'zod';

export const GetTagsQuerySchema = z.object({
  include_inactive: z
    .enum(['true', 'false'])
    .optional()
    .default('false')
    .transform(val => val === 'true')
});

export type GetTagsQuery = z.infer<typeof GetTagsQuerySchema>;
```

### Step 2: Create Tags Service

**File**: `src/lib/services/tags.service.ts`

**Tasks**:
- Import SupabaseClient type from `src/db/supabase.client.ts`
- Import TagDTO from `src/types.ts`
- Create `getTags` function that accepts Supabase client and includeInactive flag
- Query tags table with appropriate WHERE clause
- Transform database rows to TagDTO format
- Handle and throw descriptive errors
- Export service functions

**Function Signature**:
```typescript
export async function getTags(
  supabase: SupabaseClient,
  includeInactive: boolean = false
): Promise<TagDTO[]>
```

**Implementation Details**:
- Use `supabase.from('tags').select('*')`
- Add `.eq('is_active', true)` filter if `includeInactive === false`
- Add `.order('name', { ascending: true })` for consistent ordering
- Map database timestamps to ISO 8601 strings
- Throw error if database query fails

### Step 3: Create API Route File

**File**: `src/pages/api/tags/index.ts`

**Tasks**:
- Create Astro API route file
- Export `prerender = false` constant
- Import necessary types and utilities
- Create GET request handler

**Code Structure**:
```typescript
import type { APIRoute } from 'astro';
import { GetTagsQuerySchema } from '@/lib/validation/tags.validation';
import { getTags } from '@/lib/services/tags.service';
import type { TagsListResponseDTO, ErrorResponse } from '@/types';

export const prerender = false;

export const GET: APIRoute = async (context) => {
  // Implementation in next steps
};
```

### Step 4: Implement Authentication Check

**Location**: Inside GET handler

**Tasks**:
- Extract Supabase client from `context.locals.supabase`
- Call `supabase.auth.getUser()`
- Check if user exists and session is valid
- Return 401 Unauthorized if authentication fails

**Implementation**:
```typescript
const { data: { user }, error: authError } = await context.locals.supabase.auth.getUser();

if (authError || !user) {
  return new Response(
    JSON.stringify({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required'
      },
      timestamp: new Date().toISOString()
    } as ErrorResponse),
    { 
      status: 401, 
      headers: { 'Content-Type': 'application/json' } 
    }
  );
}
```

### Step 5: Implement Query Parameter Validation

**Location**: After authentication check in GET handler

**Tasks**:
- Extract query parameters from `context.url.searchParams`
- Convert URLSearchParams to object
- Parse with Zod schema using `safeParse()`
- Return 400 Bad Request if validation fails
- Extract validated `includeInactive` boolean

**Implementation**:
```typescript
const queryParams = Object.fromEntries(context.url.searchParams);
const parseResult = GetTagsQuerySchema.safeParse(queryParams);

if (!parseResult.success) {
  return new Response(
    JSON.stringify({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid query parameters',
        details: parseResult.error.flatten()
      },
      timestamp: new Date().toISOString()
    } as ErrorResponse),
    { 
      status: 400, 
      headers: { 'Content-Type': 'application/json' } 
    }
  );
}

const { include_inactive: includeInactive } = parseResult.data;
```

### Step 6: Implement Authorization Check

**Location**: After query validation in GET handler

**Tasks**:
- Check if `includeInactive === true`
- If true, query profiles table for user role
- Verify role is 'admin'
- Return 403 Forbidden if non-admin
- Skip check if `includeInactive === false`

**Implementation**:
```typescript
if (includeInactive) {
  const { data: profile, error: profileError } = await context.locals.supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profileError || profile?.role !== 'admin') {
    return new Response(
      JSON.stringify({
        error: {
          code: 'FORBIDDEN',
          message: 'Admin access required to view inactive tags'
        },
        timestamp: new Date().toISOString()
      } as ErrorResponse),
      { 
        status: 403, 
        headers: { 'Content-Type': 'application/json' } 
      }
    );
  }
}
```

### Step 7: Fetch Tags from Service

**Location**: After authorization check in GET handler

**Tasks**:
- Call `getTags` service function
- Pass Supabase client and includeInactive flag
- Wrap in try-catch for error handling
- Log errors to console
- Return 500 Internal Error if service throws

**Implementation**:
```typescript
let tags: TagDTO[];

try {
  tags = await getTags(context.locals.supabase, includeInactive);
} catch (error) {
  console.error('[GET /api/tags] Failed to fetch tags:', {
    error: error instanceof Error ? error.message : 'Unknown error',
    userId: user.id,
    includeInactive,
    timestamp: new Date().toISOString()
  });
  
  return new Response(
    JSON.stringify({
      error: {
        code: 'DATABASE_ERROR',
        message: 'Failed to fetch tags'
      },
      timestamp: new Date().toISOString()
    } as ErrorResponse),
    { 
      status: 500, 
      headers: { 'Content-Type': 'application/json' } 
    }
  );
}
```

### Step 8: Return Success Response

**Location**: End of GET handler

**Tasks**:
- Construct TagsListResponseDTO object
- Serialize to JSON
- Return with 200 OK status
- Set appropriate headers (Content-Type, Cache-Control)

**Implementation**:
```typescript
const responseBody: TagsListResponseDTO = {
  tags
};

return new Response(JSON.stringify(responseBody), {
  status: 200,
  headers: {
    'Content-Type': 'application/json',
    'Cache-Control': 'public, max-age=300'
  }
});
```

### Step 9: Add Global Error Handler

**Location**: Wrap entire GET handler logic

**Tasks**:
- Add outer try-catch block
- Catch any unexpected errors
- Log with full context
- Return generic 500 error
- Never expose internal details

**Implementation**:
```typescript
export const GET: APIRoute = async (context) => {
  try {
    // All previous steps here
  } catch (error) {
    console.error('[GET /api/tags] Unexpected error:', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString()
    });
    
    return new Response(
      JSON.stringify({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred'
        },
        timestamp: new Date().toISOString()
      } as ErrorResponse),
      { 
        status: 500, 
        headers: { 'Content-Type': 'application/json' } 
      }
    );
  }
};
```

### Step 10: Verify File Structure

**Tasks**:
- Ensure all files are in correct directories:
  - `src/pages/api/tags/index.ts` (API route)
  - `src/lib/services/tags.service.ts` (Service layer)
  - `src/lib/validation/tags.validation.ts` (Validation schemas)
- Verify imports are using correct paths
- Check TypeScript types are properly imported
- Ensure `@/` alias resolves correctly (tsconfig.json)

### Step 11: Type Safety Verification

**Tasks**:
- Run TypeScript compiler: `npx tsc --noEmit`
- Fix any type errors
- Ensure all function signatures match
- Verify SupabaseClient type is imported from correct location
- Confirm all DTOs match types.ts definitions

---

## Summary

This implementation plan provides comprehensive guidance for building the GET `/api/tags` endpoint. The endpoint follows best practices for:

- **Security**: Multi-layer authentication and authorization
- **Validation**: Type-safe input validation with Zod
- **Error Handling**: Comprehensive error scenarios with appropriate status codes
- **Performance**: Optimized queries with caching recommendations
- **Maintainability**: Clean separation of concerns with service layer
- **Type Safety**: Full TypeScript support throughout

The endpoint is production-ready and follows the established patterns in the 10xCards codebase.
