/**
 * POST /api/auth/logout – JSON response.
 * GET /api/auth/logout – sign out and redirect to / (for sidebar link).
 */

import type { APIRoute } from "astro";
import type { AstroCookies } from "astro";

import { createSupabaseServerInstance } from "../../../db/supabase.client.ts";
import type { ErrorResponse, LogoutResponseDTO } from "../../../types.ts";

const JSON_HEADERS = { "Content-Type": "application/json" };

function errorResponse(code: string, message: string, status: number): Response {
  const body: ErrorResponse = {
    error: { code, message },
    timestamp: new Date().toISOString(),
  };
  return new Response(JSON.stringify(body), {
    status,
    headers: JSON_HEADERS,
  });
}

async function performLogout(context: { request: Request; cookies: AstroCookies }) {
  const supabase = createSupabaseServerInstance({
    cookies: context.cookies,
    headers: context.request.headers,
  });
  await supabase.auth.signOut();
}

export const GET: APIRoute = async ({ request, cookies, redirect }) => {
  await performLogout({ request, cookies });
  return redirect("/");
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const supabase = createSupabaseServerInstance({
    cookies,
    headers: request.headers,
  });

  const {
    data: { user },
    error: getUserError,
  } = await supabase.auth.getUser();

  if (getUserError || !user) {
    return errorResponse("UNAUTHORIZED", "Not authenticated", 401);
  }

  const { error } = await supabase.auth.signOut();

  if (error) {
    return errorResponse("LOGOUT_FAILED", error.message, 400);
  }

  const body: LogoutResponseDTO = {
    success: true,
    message: "Logged out successfully",
  };

  return new Response(JSON.stringify(body), {
    status: 200,
    headers: JSON_HEADERS,
  });
};
