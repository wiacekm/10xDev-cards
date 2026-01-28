/**
 * TagsService
 *
 * Service for handling tag-related database operations.
 * Provides methods for fetching tags with optional inactive tag inclusion.
 *
 * Key features:
 * - Fetch active tags (default behavior)
 * - Fetch all tags including inactive (admin only)
 * - Consistent data transformation to DTOs
 */

import type { SupabaseClient } from "@/db/supabase.client";
import type { TagDTO, CreateTagCommand } from "@/types";
import { TagNameExistsError, TagNotFoundError } from "@/lib/errors";

/**
 * Fetches tags from the database.
 *
 * @param supabase - The Supabase client instance from context.locals
 * @param includeInactive - If true, includes inactive tags (admin only)
 * @returns Promise with array of TagDTO objects
 * @throws Error if database query fails
 */
export async function getTags(supabase: SupabaseClient, includeInactive = false): Promise<TagDTO[]> {
  // Build query - select all fields needed for TagDTO
  let query = supabase.from("tags").select("id, name, is_active, created_at");

  // Filter to active tags only unless admin requests all
  if (!includeInactive) {
    query = query.eq("is_active", true);
  }

  // Order alphabetically by name for consistent response
  query = query.order("name", { ascending: true });

  // Execute query
  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch tags: ${error.message}`);
  }

  // Transform database rows to DTOs
  // Ensure timestamps are in ISO 8601 format
  const tags: TagDTO[] = (data || []).map((row) => ({
    id: row.id,
    name: row.name,
    is_active: row.is_active,
    created_at: row.created_at,
  }));

  return tags;
}

/**
 * Checks if a user has admin role.
 *
 * @param supabase - The Supabase client instance from context.locals
 * @param userId - The user ID to check
 * @returns Promise with boolean indicating if user is admin
 */
export async function isUserAdmin(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const { data: profile, error } = await supabase.from("profiles").select("role").eq("id", userId).single();

  if (error || !profile) {
    return false;
  }

  return profile.role === "admin";
}

/**
 * Creates a new tag in the database.
 *
 * @param supabase - The Supabase client instance from context.locals
 * @param command - The tag creation command with name and optional is_active
 * @returns Promise with the created TagDTO
 * @throws TagNameExistsError if tag name already exists (case-insensitive)
 * @throws Error if database operation fails
 */
export async function createTag(supabase: SupabaseClient, command: CreateTagCommand): Promise<TagDTO> {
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

/**
 * Deletes a tag from the database (admin only).
 *
 * This operation performs a hard delete - the tag is permanently removed.
 * Due to CASCADE constraint on card_tags, all flashcard-tag associations
 * are automatically removed by the database.
 *
 * @param supabase - The Supabase client instance from context.locals
 * @param tagId - The UUID of the tag to delete
 * @returns Promise that resolves when tag is deleted
 * @throws TagNotFoundError if tag does not exist
 * @throws Error if database operation fails
 */
export async function deleteTag(supabase: SupabaseClient, tagId: string): Promise<void> {
  // Check if tag exists before deletion
  const { data: tag, error: checkError } = await supabase.from("tags").select("id").eq("id", tagId).maybeSingle();

  if (checkError) {
    throw new Error(`Failed to check tag existence: ${checkError.message}`);
  }

  if (!tag) {
    throw new TagNotFoundError(tagId);
  }

  // Delete the tag (CASCADE will handle card_tags cleanup)
  const { error: deleteError } = await supabase.from("tags").delete().eq("id", tagId);

  if (deleteError) {
    throw new Error(`Failed to delete tag: ${deleteError.message}`);
  }
}
