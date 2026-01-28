/**
 * GET /api/tags
 *
 * Retrieves a list of tags available in the system.
 * By default returns only active tags visible to all authenticated users.
 * Administrators can request to include inactive tags by setting include_inactive=true.
 *
 * @returns 200 - Success with TagsListResponseDTO
 * @returns 400 - Invalid query parameters (Zod validation errors)
 * @returns 401 - Authentication required
 * @returns 403 - Admin access required (when requesting inactive tags)
 * @returns 500 - Internal server error
 */

import type { APIRoute } from "astro";
import { z } from "zod";
import { DEFAULT_USER_ID } from "@/db/supabase.client";
import { GetTagsQuerySchema, CreateTagSchema } from "@/lib/validation/tags.validation";
import { getTags, isUserAdmin, createTag } from "@/lib/services/tags.service";
import { TagNameExistsError } from "@/lib/errors";
import type { TagsListResponseDTO, ErrorResponse, TagDTO } from "@/types";

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Creates a standardized error response object.
 */
function createErrorResponse(
  code: string,
  message: string,
  details?: Record<string, unknown>
): ErrorResponse {
  return {
    error: {
      code,
      message,
      ...(details && { details }),
    },
    timestamp: new Date().toISOString(),
  };
}

/**
 * Creates a JSON response with proper headers.
 */
function jsonResponse(body: unknown, status: number, additionalHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...additionalHeaders,
    },
  });
}

// ============================================================================
// API ROUTE HANDLER
// ============================================================================

export const prerender = false;

export const GET: APIRoute = async (context) => {
  try {
    // Get supabase client from context.locals
    const supabase = context.locals.supabase;

    // ========================================================================
    // Step 1: Authentication Check
    // ========================================================================
    // NOTE: Using DEFAULT_USER_ID until authentication is fully implemented
    // TODO: Replace with proper authentication when ready:
    // const { data: { user }, error: authError } = await supabase.auth.getUser();
    // if (authError || !user) {
    //   return jsonResponse(
    //     createErrorResponse("UNAUTHORIZED", "Authentication required"),
    //     401
    //   );
    // }
    const userId = DEFAULT_USER_ID;

    // ========================================================================
    // Step 2: Query Parameter Validation
    // ========================================================================
    const queryParams = Object.fromEntries(context.url.searchParams);
    const parseResult = GetTagsQuerySchema.safeParse(queryParams);

    if (!parseResult.success) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Invalid query parameters", {
          validation_errors: parseResult.error.flatten(),
        }),
        400
      );
    }

    const { include_inactive: includeInactive } = parseResult.data;

    // ========================================================================
    // Step 3: Authorization Check (only if requesting inactive tags)
    // ========================================================================
    if (includeInactive) {
      const isAdmin = await isUserAdmin(supabase, userId);

      if (!isAdmin) {
        return jsonResponse(
          createErrorResponse("FORBIDDEN", "Admin access required to view inactive tags"),
          403
        );
      }
    }

    // ========================================================================
    // Step 4: Fetch Tags from Service
    // ========================================================================
    let tags: TagDTO[];

    try {
      tags = await getTags(supabase, includeInactive);
    } catch (error) {
      console.error("[GET /api/tags] Failed to fetch tags:", {
        error: error instanceof Error ? error.message : "Unknown error",
        userId,
        includeInactive,
        timestamp: new Date().toISOString(),
      });

      return jsonResponse(
        createErrorResponse("DATABASE_ERROR", "Failed to fetch tags"),
        500
      );
    }

    // ========================================================================
    // Step 5: Return Success Response
    // ========================================================================
    const responseBody: TagsListResponseDTO = {
      tags,
    };

    return jsonResponse(responseBody, 200, {
      "Cache-Control": "public, max-age=300",
    });
  } catch (error) {
    // ========================================================================
    // Global Error Handler
    // ========================================================================

    // Handle Zod validation errors (should be caught above, but safety net)
    if (error instanceof z.ZodError) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Invalid query parameters", {
          validation_errors: error.flatten(),
        }),
        400
      );
    }

    // Log unexpected errors
    console.error("[GET /api/tags] Unexpected error:", {
      error: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString(),
    });

    return jsonResponse(
      createErrorResponse("INTERNAL_ERROR", "An unexpected error occurred"),
      500
    );
  }
};

// ============================================================================
// POST /api/tags - Create Tag (Admin Only)
// ============================================================================

/**
 * POST /api/tags
 *
 * Creates a new tag in the system (admin only).
 * Tag names are normalized to lowercase and must be unique (case-insensitive).
 *
 * NOTE: Authentication is temporarily disabled. Uses DEFAULT_USER_ID.
 *
 * @returns 201 - Created with TagDTO
 * @returns 400 - Invalid input (Zod validation errors or invalid JSON)
 * @returns 403 - Admin access required
 * @returns 409 - Tag name already exists
 * @returns 500 - Internal server error
 */
export const POST: APIRoute = async (context) => {
  try {
    // Get supabase client from context.locals
    const supabase = context.locals.supabase;

    // NOTE: Using DEFAULT_USER_ID until authentication is fully implemented
    const userId = DEFAULT_USER_ID;

    // ========================================================================
    // Step 1: Authorization Check (Admin Only)
    // ========================================================================
    // NOTE: Admin check is temporarily disabled until authentication is implemented
    // TODO: Uncomment when auth is ready:
    // const isAdmin = await isUserAdmin(supabase, userId);
    // if (!isAdmin) {
    //   return jsonResponse(
    //     createErrorResponse("FORBIDDEN", "Admin role required"),
    //     403
    //   );
    // }
    void userId; // Suppress unused variable warning

    // ========================================================================
    // Step 2: Parse Request Body
    // ========================================================================
    let body: unknown;
    try {
      body = await context.request.json();
    } catch {
      return jsonResponse(
        createErrorResponse("INVALID_JSON", "Invalid JSON in request body"),
        400
      );
    }

    // ========================================================================
    // Step 3: Validate Request Body
    // ========================================================================
    const parseResult = CreateTagSchema.safeParse(body);

    if (!parseResult.success) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Invalid request data", {
          validation_errors: parseResult.error.flatten().fieldErrors,
        }),
        400
      );
    }

    const command = parseResult.data;

    // ========================================================================
    // Step 4: Create Tag via Service
    // ========================================================================
    const tag: TagDTO = await createTag(supabase, command);

    // ========================================================================
    // Step 5: Return Success Response (201 Created)
    // ========================================================================
    return jsonResponse(tag, 201);
  } catch (error) {
    // ========================================================================
    // Error Handling
    // ========================================================================

    // Handle duplicate tag name
    if (error instanceof TagNameExistsError) {
      return jsonResponse(
        createErrorResponse("TAG_NAME_EXISTS", "Tag with this name already exists", {
          name: error.tagName,
        }),
        409
      );
    }

    // Handle Zod validation errors (safety net)
    if (error instanceof z.ZodError) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Invalid request data", {
          validation_errors: error.flatten().fieldErrors,
        }),
        400
      );
    }

    // Log and return unexpected errors
    console.error("[POST /api/tags] Unexpected error:", {
      error: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString(),
    });

    return jsonResponse(
      createErrorResponse("INTERNAL_ERROR", "An unexpected error occurred"),
      500
    );
  }
};
