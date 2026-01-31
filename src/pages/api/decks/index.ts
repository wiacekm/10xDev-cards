/**
 * API Routes for /api/decks
 *
 * GET /api/decks
 *   Lists decks with optional filtering by archived status.
 *   Requires authentication (middleware). Uses locals.user.id.
 *   NOTE: Currently only manual decks are supported. Dynamic decks will be added later.
 *
 *   @returns 200 - DecksListResponseDTO
 *   @returns 400 - Invalid query parameters
 *   @returns 500 - Internal server error
 *
 * POST /api/decks
 *   Creates a new manual deck.
 *   Requires authentication (middleware). Uses locals.user.id for RLS.
 *   NOTE: Dynamic decks are not yet supported.
 *
 *   @returns 201 - Created with DeckDetailDTO
 *   @returns 400 - Invalid request body
 *   @returns 500 - Internal server error
 */

import type { APIRoute } from "astro";
import { z } from "zod";
import type { DecksListResponseDTO, DeckDetailDTO, DeckListItemDTO, ErrorResponse } from "@/types";
import { logError } from "@/lib/log-error";

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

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
// VALIDATION SCHEMAS
// ============================================================================

const GetDecksQuerySchema = z.object({
  include_archived: z
    .enum(["true", "false"])
    .optional()
    .default("false")
    .transform((val) => val === "true"),
  // Note: type filter is accepted but dynamic decks are not yet supported
  type: z.enum(["manual", "dynamic"]).optional(),
});

const CreateDeckSchema = z.object({
  name: z.string().min(1, "Nazwa jest wymagana").max(100, "Nazwa może mieć maksymalnie 100 znaków"),
  description: z.string().max(500, "Opis może mieć maksymalnie 500 znaków").optional(),
  type: z.enum(["manual", "dynamic"]).default("manual"),
  // Dynamic deck filter - stored but not functional yet
  filter: z
    .object({
      tag_ids: z.array(z.string().uuid()).min(1),
    })
    .optional(),
});

// ============================================================================
// API ROUTE HANDLERS
// ============================================================================

export const prerender = false;

// ============================================================================
// GET /api/decks - List decks
// ============================================================================

export const GET: APIRoute = async (context) => {
  try {
    const user = context.locals.user;
    if (!user) {
      return jsonResponse(createErrorResponse("UNAUTHORIZED", "Authentication required"), 401);
    }
    const supabase = context.locals.supabase;
    const userId = user.id;

    // Parse query parameters
    const queryParams = Object.fromEntries(context.url.searchParams);
    const parseResult = GetDecksQuerySchema.safeParse(queryParams);

    if (!parseResult.success) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Invalid query parameters", {
          validation_errors: parseResult.error.flatten(),
        }),
        400
      );
    }

    const { include_archived, type } = parseResult.data;

    // Build query - currently only manual decks are supported
    let query = supabase
      .from("decks")
      .select(
        `
        id,
        name,
        description,
        is_archived,
        created_at,
        updated_at
      `
      )
      .eq("user_id", userId);

    if (!include_archived) {
      query = query.eq("is_archived", false);
    }

    // Execute query
    const { data: decks, error } = await query.order("created_at", {
      ascending: false,
    });

    if (error) {
      console.error("[GET /api/decks] Database error:", error);
      return jsonResponse(createErrorResponse("DATABASE_ERROR", "Failed to fetch decks"), 500);
    }

    // Transform data to DTOs and get card counts
    const deckDTOs: DeckListItemDTO[] = await Promise.all(
      (decks || []).map(async (deck) => {
        // Count cards from card_decks junction table
        const { count: cardCount } = await supabase
          .from("card_decks")
          .select("*", { count: "exact", head: true })
          .eq("deck_id", deck.id);

        return {
          id: deck.id,
          name: deck.name,
          description: deck.description,
          type: "manual" as const, // All decks are manual for now
          card_count: cardCount || 0,
          is_archived: deck.is_archived,
          created_at: deck.created_at,
          updated_at: deck.updated_at,
        };
      })
    );

    // Apply type filter (currently only 'manual' will return results)
    const filteredDecks = type === "dynamic" ? [] : deckDTOs;

    const response: DecksListResponseDTO = {
      decks: filteredDecks,
    };

    return jsonResponse(response, 200);
  } catch (error) {
    logError("[GET /api/decks] Unexpected error", error);
    return jsonResponse(createErrorResponse("INTERNAL_ERROR", "An unexpected error occurred"), 500);
  }
};

// ============================================================================
// POST /api/decks - Create deck
// ============================================================================

export const POST: APIRoute = async (context) => {
  try {
    const user = context.locals.user;
    if (!user) {
      return jsonResponse(createErrorResponse("UNAUTHORIZED", "Authentication required"), 401);
    }
    const supabase = context.locals.supabase;
    const userId = user.id;

    // Parse request body
    let body: unknown;
    try {
      body = await context.request.json();
    } catch {
      return jsonResponse(createErrorResponse("INVALID_JSON", "Invalid JSON in request body"), 400);
    }

    // Validate request body
    const parseResult = CreateDeckSchema.safeParse(body);

    if (!parseResult.success) {
      return jsonResponse(
        createErrorResponse("VALIDATION_ERROR", "Invalid request data", {
          validation_errors: parseResult.error.flatten().fieldErrors,
        }),
        400
      );
    }

    const command = parseResult.data;

    // Note: Dynamic decks are accepted but stored as manual for now
    // The filter data is ignored until the database schema is updated
    if (command.type === "dynamic") {
      console.warn("[POST /api/decks] Dynamic decks not yet supported, creating as manual");
    }

    // Create deck
    const deckData = {
      user_id: userId,
      name: command.name,
      description: command.description || null,
      is_archived: false,
    };

    const { data: deck, error: insertError } = await supabase.from("decks").insert(deckData).select().single();

    if (insertError) {
      console.error("[POST /api/decks] Insert error:", insertError);
      return jsonResponse(createErrorResponse("DATABASE_ERROR", "Failed to create deck"), 500);
    }

    const response: DeckDetailDTO = {
      id: deck.id,
      name: deck.name,
      description: deck.description,
      type: "manual", // Always manual for now
      card_count: 0,
      due_count: 0,
      is_archived: deck.is_archived,
      created_at: deck.created_at,
      updated_at: deck.updated_at,
    };

    return jsonResponse(response, 201);
  } catch (error) {
    logError("[POST /api/decks] Unexpected error", error);
    return jsonResponse(createErrorResponse("INTERNAL_ERROR", "An unexpected error occurred"), 500);
  }
};
