import { createClient, type SupabaseClient as SupabaseClientBase } from "@supabase/supabase-js";

import type { Database } from "../db/database.types.ts";

const supabaseUrl = import.meta.env.SUPABASE_URL;
const supabaseAnonKey = import.meta.env.SUPABASE_KEY;

/**
 * Default user ID for development/testing purposes.
 * This will be replaced with proper authentication later.
 * Created via Supabase Admin API: test@example.com
 */
export const DEFAULT_USER_ID = import.meta.env.DEFAULT_USER_ID;

/**
 * Typed Supabase client for the application.
 */
export type SupabaseClient = SupabaseClientBase<Database>;

export const supabaseClient = createClient<Database>(supabaseUrl, supabaseAnonKey);
