import type { AstroCookies } from "astro";
import { createClient, type SupabaseClient as SupabaseClientBase } from "@supabase/supabase-js";
import { createServerClient, type CookieOptionsWithName } from "@supabase/ssr";

import type { Database } from "./database.types.ts";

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

/**
 * Cookie options for SSR auth. Used by createSupabaseServerInstance.
 * secure: false w development (localhost jest http), żeby przeglądarka zapisywała ciasteczka sesji.
 */
export const cookieOptions: CookieOptionsWithName = {
  path: "/",
  secure: import.meta.env.PROD,
  httpOnly: true,
  sameSite: "lax",
};

/**
 * Parses Cookie header string into array of { name, value } for getAll().
 * Required because AstroCookies does not expose getAll(); we read from request headers.
 */
function parseCookieHeader(cookieHeader: string): { name: string; value: string }[] {
  if (!cookieHeader.trim()) return [];
  return cookieHeader.split(";").map((cookie) => {
    const [name, ...rest] = cookie.trim().split("=");
    return { name: name ?? "", value: rest.join("=").trim() };
  });
}

/**
 * Creates a Supabase client for server-side use with cookie-based session.
 * Use in API routes and server-rendered pages that need to read/write auth session.
 * IMPORTANT: Use only getAll/setAll for cookies (per @supabase/ssr and project rules).
 *
 * @param context - Request cookies (AstroCookies) and headers (for Cookie header)
 * @returns Supabase client bound to the request's session cookies
 */
export function createSupabaseServerInstance(context: {
  headers: Headers;
  cookies: AstroCookies;
}): SupabaseClient {
  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookieOptions,
    cookies: {
      getAll() {
        return parseCookieHeader(context.headers.get("Cookie") ?? "");
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) =>
          context.cookies.set(name, value, options ?? {}),
        );
      },
    },
  });
}
