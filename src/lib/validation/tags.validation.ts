/**
 * Validation schemas for Tags API endpoints
 *
 * Defines Zod schemas for validating query parameters
 * used in the GET /api/tags endpoint.
 */

import { z } from "zod";

/**
 * Schema for GET /api/tags query parameters.
 *
 * Validates and transforms the include_inactive parameter:
 * - Accepts 'true' or 'false' as string values (URL query params are strings)
 * - Transforms to boolean for use in business logic
 * - Defaults to 'false' if not provided
 */
export const GetTagsQuerySchema = z.object({
  include_inactive: z
    .enum(["true", "false"])
    .optional()
    .default("false")
    .transform((val) => val === "true"),
});

/**
 * Inferred type for GET /api/tags query parameters after validation.
 * Used throughout the application for type-safe query handling.
 */
export type GetTagsQuery = z.infer<typeof GetTagsQuerySchema>;

// ============================================================================
// POST /api/tags - Create Tag
// ============================================================================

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
