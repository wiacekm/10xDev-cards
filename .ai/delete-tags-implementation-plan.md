# API Endpoint Implementation Plan: DELETE /api/tags/:id

## 1. Endpoint Overview

This endpoint implements a hard delete operation for tags in the system. When invoked, it permanently removes a tag from the database. Due to the CASCADE constraint on the `card_tags` junction table, all associations between flashcards and the deleted tag are automatically removed, ensuring referential integrity.

The endpoint enforces strict authentication and authorization requirements - only users with admin role can delete tags. This restriction protects system integrity since tags are global resources shared across all users' flashcards.

**Key Characteristics:**
- Hard delete (permanent removal from database)
- Admin-only operation
- Automatic cleanup of card_tags associations via CASCADE
- Idempotent operation (deleting a non-existent tag returns 404, not an error)

## 2. Request Details

- **HTTP Method**: DELETE
- **URL Structure**: `/api/tags/:id`
- **Authentication**: Required (Supabase session)
- **Authorization**: Admin role required

### Path Parameters

**Required:**
- `id` (string, UUID v4 format): The unique identifier of the tag to delete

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
  "message": "Tag deleted successfully"
}
```

**Content-Type**: `application/json`

**Headers:**
- `Cache-Control: no-cache` (mutation response should not be cached)

### Error Responses

#### 400 Bad Request - Invalid UUID Format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid tag ID format",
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

#### 403 Forbidden - Not an Admin

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Admin role required"
  },
  "timestamp": "2026-01-28T12:00:00Z"
}
```

#### 404 Not Found - Tag Not Found

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Tag not found"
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

## 4. Data Types Used

### Path Parameter Validation Schema

```typescript
// src/lib/validation/tags.validation.ts
export const DeleteTagParamsSchema = z.object({
  id: z.string().uuid("Invalid tag ID format"),
});

export type DeleteTagParams = z.infer<typeof DeleteTagParamsSchema>;
```

### Response Types

- `SuccessResponse` from `@/types`:
  ```typescript
  interface SuccessResponse {
    success: true;
    message: string;
  }
  ```

- `ErrorResponse` from `@/types`:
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

### Service Function Signature

```typescript
// src/lib/services/tags.service.ts
export async function deleteTag(
  supabase: SupabaseClient,
  tagId: string
): Promise<void>;
```

## 5. Data Flow

### Request Flow

1. **Client Request**: Client sends DELETE request to `/api/tags/:id` with tag UUID in path
2. **Path Parameter Extraction**: Astro extracts `id` from `context.params`
3. **Path Parameter Validation**: Zod schema validates UUID format
4. **Authentication Check**: Supabase client verifies user session from cookies
5. **Authorization Check**: Service checks if user has admin role via `profiles` table
6. **Tag Existence Check**: Service queries `tags` table to verify tag exists
7. **Deletion Operation**: Service executes DELETE on `tags` table
8. **CASCADE Cleanup**: Database automatically removes all rows from `card_tags` where `tag_id` matches
9. **Success Response**: Returns 200 OK with success message

### Database Operations

1. **Check Admin Role**:
   ```sql
   SELECT role FROM profiles WHERE id = auth.uid();
   ```

2. **Verify Tag Exists**:
   ```sql
   SELECT id FROM tags WHERE id = :tagId;
   ```

3. **Delete Tag** (with CASCADE):
   ```sql
   DELETE FROM tags WHERE id = :tagId;
   ```
   - Automatically triggers CASCADE deletion in `card_tags` table
   - Foreign key constraint: `card_tags.tag_id` → `tags.id` with `ON DELETE CASCADE`

### Response Flow

1. **Success Path**: Returns 200 OK with `SuccessResponse`
2. **Error Path**: Returns appropriate HTTP status code with `ErrorResponse` containing error details

## 6. Security Considerations

### Authentication

- **Requirement**: User must be authenticated via Supabase Auth
- **Implementation**: Extract user from `supabase.auth.getUser()` in middleware or endpoint handler
- **Failure**: Returns 401 Unauthorized if no valid session exists

### Authorization

- **Requirement**: User must have `role = 'admin'` in `profiles` table
- **Implementation**: Query `profiles` table to verify admin role before allowing deletion
- **Failure**: Returns 403 Forbidden if user is not an admin
- **Rationale**: Tags are global resources affecting all users' flashcards, so deletion must be restricted to administrators

### Input Validation

- **Path Parameter**: UUID v4 format validation using Zod schema
- **Failure**: Returns 400 Bad Request if UUID format is invalid
- **Protection**: Prevents SQL injection and malformed requests

### Row Level Security (RLS)

- **Policy**: `tags_delete_authenticated` policy enforces admin-only deletion at database level
- **Protection**: Provides defense-in-depth security even if application logic is bypassed
- **Policy Definition**:
  ```sql
  CREATE POLICY "tags_delete_authenticated" ON tags
    FOR DELETE TO authenticated
    USING (
      EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
    );
  ```

### Data Integrity

- **CASCADE Deletion**: Foreign key constraint ensures `card_tags` associations are automatically cleaned up
- **No Orphaned Records**: Database-level CASCADE prevents orphaned `card_tags` entries
- **Referential Integrity**: Maintains database consistency automatically

### Error Information Disclosure

- **404 Response**: Returns generic "Tag not found" message to prevent information disclosure
- **Rationale**: Distinguishing between "tag doesn't exist" and "tag exists but you can't access it" could leak information about tag existence

## 7. Error Handling

### Validation Errors (400)

**Scenario**: Invalid UUID format in path parameter

**Detection**: Zod schema validation fails

**Response**: 400 Bad Request with validation error details

**Implementation**:
```typescript
const validationResult = DeleteTagParamsSchema.safeParse(context.params);
if (!validationResult.success) {
  return jsonResponse(
    createErrorResponse("VALIDATION_ERROR", "Invalid tag ID format", {
      id: validationResult.error.flatten().fieldErrors.id?.[0] ?? "Expected valid UUID format",
    }),
    400
  );
}
```

### Authentication Errors (401)

**Scenario**: User is not authenticated

**Detection**: `supabase.auth.getUser()` returns error or null user

**Response**: 401 Unauthorized

**Implementation**:
```typescript
const { data: { user }, error: authError } = await supabase.auth.getUser();
if (authError || !user) {
  return jsonResponse(
    createErrorResponse("UNAUTHORIZED", "Authentication required"),
    401
  );
}
```

### Authorization Errors (403)

**Scenario**: User is authenticated but not an admin

**Detection**: `isUserAdmin()` returns false

**Response**: 403 Forbidden

**Implementation**:
```typescript
const isAdmin = await isUserAdmin(supabase, user.id);
if (!isAdmin) {
  return jsonResponse(
    createErrorResponse("FORBIDDEN", "Admin role required"),
    403
  );
}
```

### Not Found Errors (404)

**Scenario**: Tag does not exist in database

**Detection**: DELETE operation affects 0 rows, or explicit existence check returns no results

**Response**: 404 Not Found

**Implementation**:
```typescript
// Option 1: Check existence before deletion
const { data: tag, error: checkError } = await supabase
  .from("tags")
  .select("id")
  .eq("id", tagId)
  .maybeSingle();

if (checkError) {
  throw new Error(`Failed to check tag existence: ${checkError.message}`);
}

if (!tag) {
  throw new TagNotFoundError(tagId);
}

// Option 2: Check deletion result
const { data, error } = await supabase
  .from("tags")
  .delete()
  .eq("id", tagId)
  .select();

if (error) {
  throw new Error(`Failed to delete tag: ${error.message}`);
}

if (!data || data.length === 0) {
  throw new TagNotFoundError(tagId);
}
```

**Note**: Option 1 is preferred as it provides clearer error handling and prevents unnecessary database operations.

### Database Errors (500)

**Scenario**: Database connection failure, constraint violation, or unexpected database error

**Detection**: Supabase client returns error

**Response**: 500 Internal Server Error

**Implementation**:
```typescript
try {
  await deleteTag(supabase, tagId);
} catch (error) {
  console.error("[DELETE /api/tags/:id] Database error:", {
    tagId,
    userId: user.id,
    error: error instanceof Error ? error.message : "Unknown error",
    stack: error instanceof Error ? error.stack : undefined,
    timestamp: new Date().toISOString(),
  });

  return jsonResponse(
    createErrorResponse("INTERNAL_ERROR", "An unexpected error occurred"),
    500
  );
}
```

### Custom Error Class

**New Error Class**: `TagNotFoundError` in `src/lib/errors.ts`

```typescript
export class TagNotFoundError extends Error {
  tagId: string;

  constructor(tagId: string) {
    super("Tag not found");
    this.name = "TagNotFoundError";
    this.tagId = tagId;
  }
}
```

## 8. Performance Considerations

### Database Queries

1. **Admin Role Check**: Single indexed query on `profiles` table by `id` (primary key)
   - **Performance**: O(1) lookup via primary key index
   - **Optimization**: Already optimal, no changes needed

2. **Tag Existence Check**: Single query on `tags` table by `id` (primary key)
   - **Performance**: O(1) lookup via primary key index
   - **Optimization**: Already optimal, no changes needed

3. **Tag Deletion**: Single DELETE operation on `tags` table
   - **Performance**: O(1) deletion via primary key index
   - **CASCADE Impact**: Database automatically handles `card_tags` cleanup efficiently
   - **Optimization**: Database handles CASCADE deletion efficiently via foreign key indexes

### CASCADE Deletion Performance

- **Impact**: Deleting a tag may remove many `card_tags` associations
- **Mitigation**: Database foreign key indexes optimize CASCADE operations
- **Consideration**: For tags with thousands of associations, deletion may take longer
- **Monitoring**: Consider logging deletion time for tags with high association counts

### Caching Considerations

- **Response Caching**: DELETE responses should never be cached
- **Header**: Include `Cache-Control: no-cache` in response headers
- **Rationale**: Mutation operations should not be cached to prevent stale data

### Idempotency

- **Behavior**: Deleting a non-existent tag returns 404, not an error
- **Benefit**: Allows safe retry of DELETE requests without side effects
- **Implementation**: Check existence before deletion or handle zero-row deletion gracefully

## 9. Implementation Steps

### Step 1: Create Validation Schema

**File**: `src/lib/validation/tags.validation.ts`

**Action**: Add path parameter validation schema for DELETE endpoint

**Code**:
```typescript
// ============================================================================
// DELETE /api/tags/:id - Delete Tag
// ============================================================================

/**
 * Schema for DELETE /api/tags/:id path parameters.
 *
 * Validates the tag ID path parameter:
 * - id: required, valid UUID v4 format
 */
export const DeleteTagParamsSchema = z.object({
  id: z.string().uuid("Invalid tag ID format"),
});

/**
 * Inferred type for DELETE /api/tags/:id path parameters.
 */
export type DeleteTagParams = z.infer<typeof DeleteTagParamsSchema>;
```

### Step 2: Create Custom Error Class

**File**: `src/lib/errors.ts`

**Action**: Add `TagNotFoundError` class for tag not found scenarios

**Code**:
```typescript
/**
 * Error thrown when a tag is not found.
 * Returns HTTP 404 to prevent information disclosure about tag existence.
 */
export class TagNotFoundError extends Error {
  tagId: string;

  constructor(tagId: string) {
    super("Tag not found");
    this.name = "TagNotFoundError";
    this.tagId = tagId;
  }
}
```

### Step 3: Implement Service Function

**File**: `src/lib/services/tags.service.ts`

**Action**: Add `deleteTag` function to handle tag deletion logic

**Code**:
```typescript
import { TagNotFoundError } from "@/lib/errors";

/**
 * Deletes a tag from the database (admin only).
 *
 * @param supabase - The Supabase client instance from context.locals
 * @param tagId - The UUID of the tag to delete
 * @returns Promise that resolves when tag is deleted
 * @throws TagNotFoundError if tag does not exist
 * @throws Error if database operation fails
 */
export async function deleteTag(supabase: SupabaseClient, tagId: string): Promise<void> {
  // Check if tag exists before deletion
  const { data: tag, error: checkError } = await supabase
    .from("tags")
    .select("id")
    .eq("id", tagId)
    .maybeSingle();

  if (checkError) {
    throw new Error(`Failed to check tag existence: ${checkError.message}`);
  }

  if (!tag) {
    throw new TagNotFoundError(tagId);
  }

  // Delete the tag (CASCADE will handle card_tags cleanup)
  const { error: deleteError } = await supabase
    .from("tags")
    .delete()
    .eq("id", tagId);

  if (deleteError) {
    throw new Error(`Failed to delete tag: ${deleteError.message}`);
  }
}
```

### Step 4: Create API Endpoint File

**File**: `src/pages/api/tags/[id].ts`

**Action**: Create new endpoint file for DELETE operation on individual tags

**Code Structure**:
```typescript
/**
 * DELETE /api/tags/:id
 *
 * Deletes a tag from the system (admin only).
 * Deleting a tag removes all card_tags associations (CASCADE).
 *
 * NOTE: Authentication is temporarily disabled. Uses DEFAULT_USER_ID.
 *
 * @returns 200 - Success with success message
 * @returns 400 - Invalid tag ID format
 * @returns 401 - Authentication required
 * @returns 403 - Admin role required
 * @returns 404 - Tag not found
 * @returns 500 - Internal server error
 */

import type { APIRoute } from "astro";
import { DEFAULT_USER_ID } from "@/db/supabase.client";
import { DeleteTagParamsSchema } from "@/lib/validation/tags.validation";
import { isUserAdmin, deleteTag } from "@/lib/services/tags.service";
import { TagNotFoundError } from "@/lib/errors";
import type { ErrorResponse, SuccessResponse } from "@/types";

// Helper functions (createErrorResponse, jsonResponse) - same as in tags/index.ts

export const prerender = false;

export const DELETE: APIRoute = async (context) => {
  // Implementation follows the error handling patterns from DELETE /api/flashcards/:id
};
```

### Step 5: Implement Endpoint Handler Logic

**File**: `src/pages/api/tags/[id].ts`

**Action**: Implement DELETE handler with full error handling

**Implementation Flow**:
1. Validate path parameters using `DeleteTagParamsSchema`
2. Get Supabase client from `context.locals`
3. Authenticate user (temporarily use `DEFAULT_USER_ID`)
4. Check admin role using `isUserAdmin()`
5. Call `deleteTag()` service function
6. Return success response (200 OK)
7. Handle errors appropriately (TagNotFoundError → 404, etc.)

### Step 6: Add Helper Functions

**File**: `src/pages/api/tags/[id].ts`

**Action**: Add `createErrorResponse` and `jsonResponse` helper functions (can be extracted to shared utility if needed)

**Code**: Same pattern as in `src/pages/api/tags/index.ts` and `src/pages/api/flashcards/[id].ts`

### Step 7: Error Handling Implementation

**File**: `src/pages/api/tags/[id].ts`

**Action**: Implement comprehensive error handling in catch block

**Error Handling**:
- `TagNotFoundError` → 404 Not Found
- `z.ZodError` → 400 Bad Request (safety net)
- Other errors → 500 Internal Server Error with logging

### Step 8: Add Response Headers

**File**: `src/pages/api/tags/[id].ts`

**Action**: Ensure DELETE responses include `Cache-Control: no-cache` header

**Rationale**: Mutation operations should not be cached

### Step 9: Update Service Exports

**File**: `src/lib/services/tags.service.ts`

**Action**: Ensure `deleteTag` function is exported

**Verification**: Check that function is accessible from endpoint file

### Step 10: Code Review and Testing Preparation

**Actions**:
1. Review code follows project conventions (early returns, guard clauses)
2. Verify error handling covers all scenarios
3. Ensure TypeScript types are correct
4. Check that RLS policies are properly configured in database
5. Verify CASCADE deletion behavior in database schema
6. Prepare for manual testing with admin and non-admin users

## 10. Additional Notes

### Database CASCADE Behavior

The `card_tags` table has a foreign key constraint with `ON DELETE CASCADE`:

```sql
ALTER TABLE card_tags 
  ADD CONSTRAINT card_tags_tag_id_fkey 
  FOREIGN KEY (tag_id) 
  REFERENCES tags(id) 
  ON DELETE CASCADE;
```

This ensures that when a tag is deleted, all associated `card_tags` rows are automatically removed by the database, maintaining referential integrity without requiring application-level cleanup logic.

### Idempotency

The endpoint is idempotent - deleting a non-existent tag returns 404, not an error. This allows clients to safely retry DELETE operations without side effects.

### Authentication Status

Currently, authentication is temporarily disabled using `DEFAULT_USER_ID`. When authentication is fully implemented:

1. Uncomment authentication check in endpoint handler
2. Remove `DEFAULT_USER_ID` usage
3. Use `user.id` from `supabase.auth.getUser()`
4. Enable admin role check (currently commented out)

### Future Enhancements

Consider adding:
- Audit logging for tag deletions (who deleted what tag and when)
- Soft delete option (is_active flag) instead of hard delete
- Bulk delete endpoint for multiple tags
- Deletion confirmation endpoint (two-step deletion process)
