/**
 * DELETE /api/tags/:id
 *
 * Deletes a tag from the system (admin only).
 * Deleting a tag permanently removes it and all card_tags associations (CASCADE).
 *
 * Requires authentication (middleware). Admin only.
 *
 * @returns 200 - Success with success message
 * @returns 400 - Invalid tag ID format
 * @returns 401 - Authentication required
 * @returns 403 - Admin role required
 * @returns 404 - Tag not found
 * @returns 500 - Internal server error
 */

import type { APIRoute } from "astro";
import { z } from "zod";
import { DeleteTagParamsSchema } from "@/lib/validation/tags.validation";
import { isUserAdmin, deleteTag } from "@/lib/services/tags.service";
import { TagNotFoundError } from "@/lib/errors";
import type { ErrorResponse, SuccessResponse } from "@/types";

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Creates a standardized error response object.
 */
function createErrorResponse(code: string, message: string, details?: Record<string, unknown>): ErrorResponse {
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

export const DELETE: APIRoute = async (context) => {
  try {
    // Get supabase client from context.locals
    const supabase = context.locals.supabase;

    // ========================================================================
    // Step 1: Validate Path Parameters
    // ========================================================================
    const parseResult = DeleteTagParamsSchema.safeParse(context.params);

    if (!parseResult.success) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Invalid tag ID format", {
          id: parseResult.error.flatten().fieldErrors.id?.[0] ?? "Expected valid UUID format",
        }),
        400,
        { "Cache-Control": "no-cache" }
      );
    }

    const { id: tagId } = parseResult.data;

    // ========================================================================
    // Step 2: Authentication Check
    // ========================================================================
    const user = context.locals.user;
    if (!user) {
      return jsonResponse(
        createErrorResponse("UNAUTHORIZED", "Authentication required"),
        401,
        { "Cache-Control": "no-cache" }
      );
    }

    // ========================================================================
    // Step 3: Authorization Check (Admin Only)
    // ========================================================================
    const isAdmin = await isUserAdmin(supabase, user.id);
    if (!isAdmin) {
      return jsonResponse(
        createErrorResponse("FORBIDDEN", "Admin role required"),
        403,
        { "Cache-Control": "no-cache" }
      );
    }

    // ========================================================================
    // Step 4: Delete Tag via Service
    // ========================================================================
    await deleteTag(supabase, tagId);

    // ========================================================================
    // Step 5: Return Success Response
    // ========================================================================
    const responseBody: SuccessResponse = {
      success: true,
      message: "Tag deleted successfully",
    };

    return jsonResponse(responseBody, 200, { "Cache-Control": "no-cache" });
  } catch (error) {
    // ========================================================================
    // Error Handling
    // ========================================================================

    // Handle tag not found
    if (error instanceof TagNotFoundError) {
      return jsonResponse(createErrorResponse("NOT_FOUND", "Tag not found"), 404, { "Cache-Control": "no-cache" });
    }

    // Handle Zod validation errors (safety net)
    if (error instanceof z.ZodError) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Invalid tag ID format", {
          validation_errors: error.flatten().fieldErrors,
        }),
        400,
        { "Cache-Control": "no-cache" }
      );
    }

    // Log and return unexpected errors
    console.error("[DELETE /api/tags/:id] Unexpected error:", {
      error: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString(),
    });

    return jsonResponse(createErrorResponse("INTERNAL_ERROR", "An unexpected error occurred"), 500, {
      "Cache-Control": "no-cache",
    });
  }
};
