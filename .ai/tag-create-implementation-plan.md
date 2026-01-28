# API Endpoint Implementation Plan: POST /api/tags

## 1. Endpoint Overview

The POST /api/tags endpoint creates a new tag in the system. This is an admin-only operation that allows administrators to add new tags to the global tag pool, which can then be used by all users when creating or categorizing flashcards.

**Key Characteristics:**
- Admin-only access (requires authenticated user with admin role)
- Creates a single tag with a unique name
- Returns the newly created tag with auto-generated ID and timestamp
- Enforces tag name uniqueness (case-insensitive)
- Supports optional active/inactive status flag

## 2. Request Details

**HTTP Method:** POST

**URL Structure:** `/api/tags`

**Authentication:** Required (Supabase session via middleware)

**Authorization:** Admin role required

**Request Headers:**
- `Content-Type: application/json`
- Session cookie (managed by Supabase Auth)

**Required Parameters:**
- `name` (string): The tag name
  - Must be non-empty after trimming
  - Will be normalized to lowercase for consistency
  - Must be unique (case-insensitive check)
  - Recommended max length: 50 characters

**Optional Parameters:**
- `is_active` (boolean): Whether the tag is active and available for use
  - Defaults to `true` if not provided
  - Inactive tags are not visible to regular users

**Request Body Example:**
```json
{
  "name": "science",
  "is_active": true
}
```

**Request Body Schema (Zod):**
```typescript
{
  name: z.string()
    .trim()
    .min(1, "Tag name cannot be empty")
    .max(50, "Tag name must be 50 characters or less")
    .transform(val => val.toLowerCase()),
  is_active: z.boolean().optional().default(true)
}
```

## 3. Response Details

**Success Response (201 Created):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "science",
  "is_active": true,
  "created_at": "2026-01-27T11:00:00.000Z"
}
```

**Error Responses:**

**401 Unauthorized:**
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  },
  "timestamp": "2026-01-27T11:00:00.000Z"
}
```

**403 Forbidden:**
```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Admin role required"
  },
  "timestamp": "2026-01-27T11:00:00.000Z"
}
```

**400 Bad Request (Invalid Input):**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": {
      "name": "Tag name cannot be empty"
    }
  },
  "timestamp": "2026-01-27T11:00:00.000Z"
}
```

**409 Conflict (Duplicate Name):**
```json
{
  "error": {
    "code": "TAG_NAME_EXISTS",
    "message": "Tag with this name already exists",
    "details": {
      "name": "science"
    }
  },
  "timestamp": "2026-01-27T11:00:00.000Z"
}
```

**500 Internal Server Error:**
```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred"
  },
  "timestamp": "2026-01-27T11:00:00.000Z"
}
```

## 4. Types Used

### DTOs (Data Transfer Objects)

**TagDTO** (Response type - defined in `src/types.ts`):
```typescript
interface TagDTO {
  id: string;
  name: string;
  is_active: boolean;
  created_at: string;
}
```

### Command Models

**CreateTagCommand** (Request body type - defined in `src/types.ts`):
```typescript
interface CreateTagCommand {
  name: string;
  is_active?: boolean;
}
```

### Database Types

**TagInsert** (Database insert type - from `src/db/database.types.ts`):
```typescript
type TagInsert = {
  id?: string;  // Auto-generated if not provided
  name: string;
  is_active?: boolean;  // Defaults to true
  created_at?: string;  // Auto-generated
}
```

**TagRow** (Database row type - from `src/db/database.types.ts`):
```typescript
type TagRow = {
  id: string;
  name: string;
  is_active: boolean;
  created_at: string;
}
```

### Custom Error Types

**TagNameExistsError** (New - to be added to `src/lib/errors.ts`):
```typescript
class TagNameExistsError extends Error {
  tagName: string;
  
  constructor(tagName: string) {
    super('Tag with this name already exists');
    this.name = 'TagNameExistsError';
    this.tagName = tagName;
  }
}
```

## 5. Data Flow

### High-Level Flow
1. **Request Reception**: Astro endpoint receives POST request at `/api/tags`
2. **Middleware Processing**: Astro middleware extracts Supabase client and user session
3. **Authentication Check**: Endpoint verifies user is authenticated
4. **Authorization Check**: Endpoint verifies user has admin role
5. **Input Validation**: Zod schema validates and transforms request body
6. **Business Logic**: Service layer handles tag creation
7. **Database Operation**: Supabase client inserts tag into database
8. **Response Formation**: Transform database row to TagDTO
9. **Response Return**: Send 201 Created with TagDTO

### Detailed Flow Diagram

```
Client Request
    ↓
POST /api/tags
    ↓
Astro Middleware
├─ Extract Supabase client → context.locals.supabase
└─ Extract user session → context.locals.session
    ↓
Endpoint Handler (src/pages/api/tags/index.ts)
├─ Check authentication
│  └─ If no session → 401 Unauthorized
├─ Check authorization (isUserAdmin)
│  └─ If not admin → 403 Forbidden
├─ Parse request body
├─ Validate with CreateTagSchema (Zod)
│  └─ If invalid → 400 Bad Request
└─ Call TagsService.createTag()
    ↓
TagsService.createTag() (src/lib/services/tags.service.ts)
├─ Normalize tag name (lowercase, trim)
├─ Check for duplicate name (case-insensitive)
│  └─ If exists → throw TagNameExistsError → 409 Conflict
├─ Insert tag into database
│  ├─ Supabase RLS policy validates admin role
│  └─ Database enforces UNIQUE constraint on name
├─ Handle database errors
│  └─ If error → throw Error → 500 Internal Server Error
└─ Return TagRow
    ↓
Endpoint Handler
├─ Transform TagRow to TagDTO
└─ Return Response(JSON.stringify(tagDTO), { status: 201 })
    ↓
Client receives 201 Created with TagDTO
```

### Database Interaction Details

**Table**: `tags`

**RLS Policy Applied**: `tags_insert_authenticated`
```sql
CREATE POLICY "tags_insert_authenticated" ON tags
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );
```

**Insert Operation**:
```typescript
const { data, error } = await supabase
  .from('tags')
  .insert({
    name: normalizedName,
    is_active: command.is_active ?? true
  })
  .select('id, name, is_active, created_at')
  .single();
```

**Database Constraints Enforced**:
- `name` UNIQUE constraint (case-sensitive at DB level, but we check case-insensitive)
- `name` NOT NULL constraint
- `id` auto-generated as UUID
- `created_at` auto-generated as current timestamp

## 6. Security Considerations

### Authentication
- **Mechanism**: Supabase session-based authentication via cookies
- **Validation**: Check `context.locals.session` for authenticated user
- **Error Handling**: Return 401 if session is null or expired

### Authorization
- **Role Check**: Verify user has `role = 'admin'` in profiles table
- **Implementation**: Use `isUserAdmin()` helper from tags.service.ts
- **RLS Enforcement**: Database-level policy enforces admin check as defense-in-depth
- **Error Handling**: Return 403 if user is not admin

### Input Validation
- **Schema Validation**: Use Zod schema to validate all input fields
- **Sanitization**: 
  - Trim whitespace from tag name
  - Convert to lowercase for consistency
  - Limit length to prevent abuse
- **SQL Injection Prevention**: Supabase client uses parameterized queries
- **XSS Prevention**: No HTML rendering of tag names in API responses

### Data Integrity
- **Uniqueness**: Case-insensitive duplicate check before insert
- **Database Constraints**: UNIQUE constraint on name as final safeguard
- **Transaction Safety**: Single insert operation (atomic)

### Rate Limiting
- **Consideration**: Admin-only operation, low frequency expected
- **Recommendation**: Consider implementing rate limiting if abuse is detected
- **Implementation**: Could use middleware to track admin operations per time window

### Audit Trail
- **Created Timestamp**: Automatically recorded in `created_at` field
- **User Attribution**: Implicit through admin role requirement
- **Future Enhancement**: Consider adding `created_by` field to track which admin created tag

## 7. Error Handling

### Error Categories and Responses

#### 1. Authentication Errors (401)
**Scenario**: User is not authenticated
**Detection**: `context.locals.session` is null
**Response Code**: 401 Unauthorized
**Error Code**: `UNAUTHORIZED`
**Message**: "Authentication required"
**Handling**:
```typescript
if (!session) {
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

#### 2. Authorization Errors (403)
**Scenario**: User is authenticated but not an admin
**Detection**: `isUserAdmin()` returns false
**Response Code**: 403 Forbidden
**Error Code**: `FORBIDDEN`
**Message**: "Admin role required"
**Handling**:
```typescript
const isAdmin = await isUserAdmin(supabase, session.user.id);
if (!isAdmin) {
  return new Response(
    JSON.stringify({
      error: {
        code: 'FORBIDDEN',
        message: 'Admin role required'
      },
      timestamp: new Date().toISOString()
    }),
    { status: 403, headers: { 'Content-Type': 'application/json' } }
  );
}
```

#### 3. Validation Errors (400)
**Scenario**: Request body fails Zod validation
**Detection**: Zod parse throws ZodError
**Response Code**: 400 Bad Request
**Error Code**: `VALIDATION_ERROR`
**Message**: "Invalid request data"
**Details**: Include field-specific validation errors
**Handling**:
```typescript
try {
  const command = CreateTagSchema.parse(body);
} catch (error) {
  if (error instanceof z.ZodError) {
    return new Response(
      JSON.stringify({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request data',
          details: error.flatten().fieldErrors
        },
        timestamp: new Date().toISOString()
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
```

**Common Validation Errors**:
- Empty name: "Tag name cannot be empty"
- Name too long: "Tag name must be 50 characters or less"
- Invalid type: "Expected string, received number"
- Invalid is_active: "Expected boolean, received string"

#### 4. Conflict Errors (409)
**Scenario**: Tag name already exists (case-insensitive)
**Detection**: `TagNameExistsError` thrown from service
**Response Code**: 409 Conflict
**Error Code**: `TAG_NAME_EXISTS`
**Message**: "Tag with this name already exists"
**Details**: Include the conflicting tag name
**Handling**:
```typescript
try {
  const tag = await createTag(supabase, command);
} catch (error) {
  if (error instanceof TagNameExistsError) {
    return new Response(
      JSON.stringify({
        error: {
          code: 'TAG_NAME_EXISTS',
          message: 'Tag with this name already exists',
          details: { name: error.tagName }
        },
        timestamp: new Date().toISOString()
      }),
      { status: 409, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
```

#### 5. Database Errors (500)
**Scenario**: Unexpected database error during insert
**Detection**: Supabase query returns error
**Response Code**: 500 Internal Server Error
**Error Code**: `INTERNAL_ERROR`
**Message**: "An unexpected error occurred"
**Logging**: Log full error details server-side
**Handling**:
```typescript
if (error) {
  console.error('Failed to create tag:', error);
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

#### 6. Malformed Request Body (400)
**Scenario**: Request body is not valid JSON
**Detection**: JSON.parse() throws SyntaxError
**Response Code**: 400 Bad Request
**Error Code**: `INVALID_JSON`
**Message**: "Invalid JSON in request body"
**Handling**:
```typescript
let body;
try {
  body = await request.json();
} catch (error) {
  return new Response(
    JSON.stringify({
      error: {
        code: 'INVALID_JSON',
        message: 'Invalid JSON in request body'
      },
      timestamp: new Date().toISOString()
    }),
    { status: 400, headers: { 'Content-Type': 'application/json' } }
  );
}
```

### Error Handling Best Practices

1. **Early Returns**: Check authentication and authorization first, before parsing body
2. **Specific Error Types**: Use custom error classes for business logic errors
3. **Consistent Format**: All error responses follow ErrorResponse DTO structure
4. **No Information Leakage**: Don't expose internal error details to clients
5. **Server-Side Logging**: Log full error details for debugging
6. **Timestamps**: Include timestamp in all error responses for correlation

## 8. Performance Considerations

### Database Query Optimization

**Duplicate Check Performance**:
- Use indexed query on `name` column (lowercase comparison)
- Single SELECT query before INSERT
- Database UNIQUE constraint as fallback (prevents race conditions)

**Index Recommendation**:
```sql
-- Create case-insensitive index for duplicate checking
CREATE INDEX idx_tags_name_lower ON tags (LOWER(name));
```

### Caching Strategy

**Tag List Caching**:
- Tags are relatively static (admin-only modifications)
- Consider caching tag list on frontend after creation
- Invalidate cache on successful tag creation
- No server-side caching needed for this endpoint

### Concurrency Handling

**Race Condition Prevention**:
- Database UNIQUE constraint prevents duplicate inserts
- If two admins create same tag simultaneously:
  - First insert succeeds
  - Second insert fails with database error
  - Second request returns 409 Conflict

**Transaction Isolation**:
- Single INSERT operation (inherently atomic)
- No transaction management needed

### Response Time Expectations

**Expected Latency**:
- Authentication check: < 10ms (in-memory session)
- Authorization check: < 50ms (single DB query)
- Validation: < 5ms (Zod parsing)
- Duplicate check: < 50ms (indexed query)
- Insert operation: < 100ms (single row)
- **Total expected**: < 250ms

**Performance Monitoring**:
- Log slow queries (> 500ms)
- Monitor admin operation frequency
- Track validation error rates

### Scalability Considerations

**Load Characteristics**:
- Very low frequency (admin-only, infrequent operation)
- No pagination needed (single resource creation)
- Minimal database load impact

**Bottleneck Analysis**:
- Not a bottleneck endpoint (low traffic)
- Database write capacity sufficient for expected load
- No external API calls (no network latency)

### Resource Usage

**Memory**:
- Minimal (single tag object)
- Request body size limit: ~1KB

**Database Connections**:
- Single connection from pool
- Short-lived transaction
- Automatic connection release

**Network**:
- Small request payload (< 1KB)
- Small response payload (< 1KB)

## 9. Implementation Steps

### Step 1: Create Validation Schema
**File**: `src/lib/validation/tags.validation.ts`

**Action**: Add CreateTagSchema for request body validation

**Code**:
```typescript
/**
 * Schema for POST /api/tags request body.
 * 
 * Validates and transforms tag creation data:
 * - name: required, trimmed, lowercase, 1-50 characters
 * - is_active: optional boolean, defaults to true
 */
export const CreateTagSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Tag name cannot be empty")
    .max(50, "Tag name must be 50 characters or less")
    .transform((val) => val.toLowerCase()),
  is_active: z.boolean().optional().default(true),
});

/**
 * Inferred type for POST /api/tags request body after validation.
 */
export type CreateTagInput = z.infer<typeof CreateTagSchema>;
```

**Verification**: 
- Import and test schema with valid/invalid inputs
- Verify transformation (lowercase, trim) works correctly

---

### Step 2: Create Custom Error Class
**File**: `src/lib/errors.ts`

**Action**: Add TagNameExistsError for duplicate name handling

**Code**:
```typescript
/**
 * Error thrown when attempting to create a tag with a name that already exists.
 * Returns HTTP 409 to indicate conflict with existing resource.
 */
export class TagNameExistsError extends Error {
  tagName: string;

  constructor(tagName: string) {
    super('Tag with this name already exists');
    this.name = 'TagNameExistsError';
    this.tagName = tagName;
  }
}
```

**Verification**:
- Verify error can be instantiated and thrown
- Check error properties (name, tagName, message)

---

### Step 3: Implement Service Method
**File**: `src/lib/services/tags.service.ts`

**Action**: Add createTag method to TagsService

**Code**:
```typescript
import { TagNameExistsError } from "@/lib/errors";
import type { CreateTagCommand, TagDTO } from "@/types";

/**
 * Creates a new tag in the database.
 * 
 * @param supabase - The Supabase client instance from context.locals
 * @param command - The tag creation command with name and optional is_active
 * @returns Promise with the created TagDTO
 * @throws TagNameExistsError if tag name already exists (case-insensitive)
 * @throws Error if database operation fails
 */
export async function createTag(
  supabase: SupabaseClient,
  command: CreateTagCommand
): Promise<TagDTO> {
  // Normalize name for duplicate check (already lowercase from validation)
  const normalizedName = command.name.toLowerCase().trim();

  // Check for existing tag with same name (case-insensitive)
  const { data: existingTag, error: checkError } = await supabase
    .from("tags")
    .select("id, name")
    .ilike("name", normalizedName)
    .maybeSingle();

  if (checkError) {
    throw new Error(`Failed to check for duplicate tag: ${checkError.message}`);
  }

  if (existingTag) {
    throw new TagNameExistsError(normalizedName);
  }

  // Insert new tag
  const { data, error } = await supabase
    .from("tags")
    .insert({
      name: normalizedName,
      is_active: command.is_active ?? true,
    })
    .select("id, name, is_active, created_at")
    .single();

  if (error) {
    throw new Error(`Failed to create tag: ${error.message}`);
  }

  // Transform to DTO
  const tagDTO: TagDTO = {
    id: data.id,
    name: data.name,
    is_active: data.is_active,
    created_at: data.created_at,
  };

  return tagDTO;
}
```

**Verification**:
- Test with valid input (should create tag)
- Test with duplicate name (should throw TagNameExistsError)
- Test with database error (should throw Error)

---

### Step 4: Create API Endpoint Handler
**File**: `src/pages/api/tags/index.ts`

**Action**: Add POST handler to existing tags endpoint

**Code**:
```typescript
import type { APIRoute } from "astro";
import { z } from "zod";
import { createTag, getTags, isUserAdmin } from "@/lib/services/tags.service";
import { CreateTagSchema } from "@/lib/validation/tags.validation";
import { TagNameExistsError } from "@/lib/errors";
import type { TagDTO, ErrorResponse } from "@/types";

/**
 * POST /api/tags
 * Creates a new tag (admin only)
 */
export const POST: APIRoute = async ({ request, locals }) => {
  const supabase = locals.supabase;
  const session = locals.session;

  // 1. Check authentication
  if (!session) {
    const errorResponse: ErrorResponse = {
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required",
      },
      timestamp: new Date().toISOString(),
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  // 2. Check authorization (admin role)
  try {
    const isAdmin = await isUserAdmin(supabase, session.user.id);
    if (!isAdmin) {
      const errorResponse: ErrorResponse = {
        error: {
          code: "FORBIDDEN",
          message: "Admin role required",
        },
        timestamp: new Date().toISOString(),
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      });
    }
  } catch (error) {
    console.error("Failed to check admin role:", error);
    const errorResponse: ErrorResponse = {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred",
      },
      timestamp: new Date().toISOString(),
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  // 3. Parse request body
  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    const errorResponse: ErrorResponse = {
      error: {
        code: "INVALID_JSON",
        message: "Invalid JSON in request body",
      },
      timestamp: new Date().toISOString(),
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // 4. Validate request body
  let command: z.infer<typeof CreateTagSchema>;
  try {
    command = CreateTagSchema.parse(body);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorResponse: ErrorResponse = {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request data",
          details: error.flatten().fieldErrors,
        },
        timestamp: new Date().toISOString(),
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }
    // Unexpected validation error
    console.error("Unexpected validation error:", error);
    const errorResponse: ErrorResponse = {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred",
      },
      timestamp: new Date().toISOString(),
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  // 5. Create tag via service
  try {
    const tag: TagDTO = await createTag(supabase, command);

    // Return 201 Created with tag data
    return new Response(JSON.stringify(tag), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    // Handle specific business logic errors
    if (error instanceof TagNameExistsError) {
      const errorResponse: ErrorResponse = {
        error: {
          code: "TAG_NAME_EXISTS",
          message: "Tag with this name already exists",
          details: { name: error.tagName },
        },
        timestamp: new Date().toISOString(),
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 409,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Handle unexpected errors
    console.error("Failed to create tag:", error);
    const errorResponse: ErrorResponse = {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred",
      },
      timestamp: new Date().toISOString(),
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};

// Export existing GET handler (if it exists in the file)
// export const GET: APIRoute = async ({ request, locals }) => { ... };
```

**Verification**:
- Test POST with authenticated admin user (should return 201)
- Test POST with authenticated non-admin user (should return 403)
- Test POST without authentication (should return 401)
- Test POST with invalid body (should return 400)
- Test POST with duplicate name (should return 409)

---

### Step 5: Update Endpoint Configuration
**File**: `src/pages/api/tags/index.ts`

**Action**: Ensure endpoint is configured for SSR (not prerendered)

**Code** (add at top of file if not present):
```typescript
export const prerender = false;
```

**Verification**:
- Verify endpoint is not prerendered during build
- Check that middleware runs on every request

---

### Step 6: Verify Middleware Integration
**File**: `src/middleware/index.ts`

**Action**: Ensure Supabase client and session are available in context.locals

**Verification**:
- Check that `context.locals.supabase` is defined
- Check that `context.locals.session` is populated for authenticated requests
- Verify middleware runs before endpoint handler

---

### Step 7: Test Authentication Flow
**Test Cases**:

1. **Unauthenticated Request**:
   - Send POST without session cookie
   - Expected: 401 Unauthorized

2. **Authenticated Non-Admin Request**:
   - Send POST with regular user session
   - Expected: 403 Forbidden

3. **Authenticated Admin Request**:
   - Send POST with admin user session
   - Expected: 201 Created or appropriate error

**Verification Commands**:
```bash
# Test unauthenticated
curl -X POST http://localhost:3000/api/tags \
  -H "Content-Type: application/json" \
  -d '{"name":"test-tag"}'

# Test authenticated (replace with actual session cookie)
curl -X POST http://localhost:3000/api/tags \
  -H "Content-Type: application/json" \
  -H "Cookie: sb-access-token=..." \
  -d '{"name":"test-tag"}'
```

---

### Step 8: Test Validation
**Test Cases**:

1. **Valid Input**:
   ```json
   {"name": "science", "is_active": true}
   ```
   Expected: 201 Created

2. **Empty Name**:
   ```json
   {"name": ""}
   ```
   Expected: 400 Bad Request with validation error

3. **Name Too Long**:
   ```json
   {"name": "a".repeat(51)}
   ```
   Expected: 400 Bad Request with validation error

4. **Invalid Type**:
   ```json
   {"name": 123}
   ```
   Expected: 400 Bad Request with validation error

5. **Missing Name**:
   ```json
   {"is_active": true}
   ```
   Expected: 400 Bad Request with validation error

6. **Invalid JSON**:
   ```
   {name: "test"}
   ```
   Expected: 400 Bad Request with JSON parse error

---

### Step 9: Test Duplicate Handling
**Test Cases**:

1. **Create First Tag**:
   - POST with name "science"
   - Expected: 201 Created

2. **Create Duplicate (Same Case)**:
   - POST with name "science"
   - Expected: 409 Conflict

3. **Create Duplicate (Different Case)**:
   - POST with name "SCIENCE"
   - Expected: 409 Conflict (case-insensitive check)

4. **Create Duplicate (With Whitespace)**:
   - POST with name " science "
   - Expected: 409 Conflict (trimmed and normalized)

**Verification**:
- Verify duplicate check is case-insensitive
- Verify whitespace is trimmed before comparison
- Verify database UNIQUE constraint as fallback

---

### Step 10: Test Error Handling
**Test Cases**:

1. **Database Connection Error**:
   - Simulate database unavailability
   - Expected: 500 Internal Server Error

2. **RLS Policy Violation**:
   - Attempt to bypass admin check (if possible)
   - Expected: Database error caught and returned as 500

3. **Malformed Request**:
   - Send request with invalid Content-Type
   - Expected: 400 Bad Request

**Verification**:
- Verify all errors return proper ErrorResponse format
- Verify error details don't leak sensitive information
- Verify errors are logged server-side

---

### Step 11: Verify Database Constraints
**Database Checks**:

1. **UNIQUE Constraint**:
   - Verify `name` column has UNIQUE constraint
   - Test race condition (concurrent inserts)

2. **NOT NULL Constraint**:
   - Verify `name` cannot be NULL
   - Verify `is_active` has default value

3. **RLS Policy**:
   - Verify `tags_insert_authenticated` policy exists
   - Verify policy checks admin role

**SQL Verification**:
```sql
-- Check constraints
SELECT constraint_name, constraint_type 
FROM information_schema.table_constraints 
WHERE table_name = 'tags';

-- Check RLS policies
SELECT * FROM pg_policies WHERE tablename = 'tags';
```

---

### Step 12: Integration Testing
**End-to-End Test Scenarios**:

1. **Happy Path**:
   - Admin logs in
   - Admin creates new tag
   - Tag appears in GET /api/tags response
   - Tag can be used in flashcard creation

2. **Error Path**:
   - Non-admin attempts to create tag (403)
   - Admin attempts to create duplicate tag (409)
   - Admin creates tag with invalid data (400)

3. **Edge Cases**:
   - Create tag with minimum length name (1 char)
   - Create tag with maximum length name (50 chars)
   - Create inactive tag (is_active: false)
   - Create tag with special characters in name

**Verification**:
- All scenarios complete successfully
- Database state is correct after each operation
- No orphaned data or inconsistencies

---

### Step 13: Performance Testing
**Performance Checks**:

1. **Response Time**:
   - Measure average response time
   - Target: < 250ms for successful creation

2. **Concurrent Requests**:
   - Send multiple tag creation requests simultaneously
   - Verify no race conditions or duplicate tags

3. **Database Query Performance**:
   - Check query execution time in database logs
   - Verify indexes are used for duplicate check

**Verification Commands**:
```bash
# Measure response time
time curl -X POST http://localhost:3000/api/tags \
  -H "Content-Type: application/json" \
  -H "Cookie: sb-access-token=..." \
  -d '{"name":"test-tag"}'
```

---

### Step 14: Security Audit
**Security Checks**:

1. **Authentication Bypass**:
   - Attempt to access without session
   - Verify 401 response

2. **Authorization Bypass**:
   - Attempt to access as non-admin
   - Verify 403 response

3. **SQL Injection**:
   - Send malicious input in name field
   - Verify parameterized queries prevent injection

4. **XSS Prevention**:
   - Send HTML/JavaScript in name field
   - Verify proper escaping in responses

5. **CSRF Protection**:
   - Verify Supabase session provides CSRF protection
   - Check for proper cookie settings (HttpOnly, Secure, SameSite)

**Test Inputs**:
```json
{"name": "'; DROP TABLE tags; --"}
{"name": "<script>alert('xss')</script>"}
{"name": "../../etc/passwd"}
```

**Verification**:
- All malicious inputs are rejected or sanitized
- No security vulnerabilities detected

---

### Step 15: Documentation and Code Review
**Documentation Tasks**:

1. **Code Comments**:
   - Verify all functions have JSDoc comments
   - Document error handling behavior
   - Document validation rules

2. **API Documentation**:
   - Update API documentation with new endpoint
   - Include request/response examples
   - Document error codes

3. **Implementation Plan**:
   - Mark implementation plan as complete
   - Document any deviations from plan

**Code Review Checklist**:
- [ ] Code follows project conventions
- [ ] All error cases are handled
- [ ] Validation is comprehensive
- [ ] Security checks are in place
- [ ] Performance is acceptable
- [ ] Tests pass successfully
- [ ] Documentation is complete

---

## Implementation Checklist

- [ ] Step 1: Create validation schema
- [ ] Step 2: Create custom error class
- [ ] Step 3: Implement service method
- [ ] Step 4: Create API endpoint handler
- [ ] Step 5: Update endpoint configuration
- [ ] Step 6: Verify middleware integration
- [ ] Step 7: Test authentication flow
- [ ] Step 8: Test validation
- [ ] Step 9: Test duplicate handling
- [ ] Step 10: Test error handling
- [ ] Step 11: Verify database constraints
- [ ] Step 12: Integration testing
- [ ] Step 13: Performance testing
- [ ] Step 14: Security audit
- [ ] Step 15: Documentation and code review

---

## Notes

- This endpoint is admin-only and expected to have very low traffic
- Tag names are normalized to lowercase for consistency
- Duplicate checking is case-insensitive to prevent confusion
- Database UNIQUE constraint provides final safeguard against duplicates
- RLS policies enforce admin role at database level (defense-in-depth)
- No pagination needed (single resource creation)
- Consider adding audit logging for admin operations in future
- Consider adding tag usage statistics in future (how many flashcards use each tag)
