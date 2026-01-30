/**
 * GET /api/auth/session
 *
 * Returns current session status. No authentication required; returns
 * authenticated: false when no valid session cookie is present.
 * Used by client-side useSession() and for protected-route checks.
 */

import type { APIRoute } from "astro";

import { createSupabaseServerInstance } from "../../../db/supabase.client.ts";
import type {
  SessionResponseDTO,
  SessionUserDTO,
  UserRole,
} from "../../../types.ts";

const JSON_HEADERS = { "Content-Type": "application/json" };

export const GET: APIRoute = async ({ request, cookies }) => {
  const supabase = createSupabaseServerInstance({
    cookies,
    headers: request.headers,
  });

  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    const body: SessionResponseDTO = {
      authenticated: false,
      user: undefined,
    };
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: JSON_HEADERS,
    });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = (profile?.role ?? "user") as UserRole;
  const sessionUser: SessionUserDTO = {
    id: user.id,
    email: user.email ?? "",
    role,
  };

  const body: SessionResponseDTO = {
    authenticated: true,
    user: sessionUser,
  };

  return new Response(JSON.stringify(body), {
    status: 200,
    headers: JSON_HEADERS,
  });
};
