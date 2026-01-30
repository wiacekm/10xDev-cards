/**
 * POST /api/auth/login
 *
 * Logowanie email/hasło. Ustawia sesję w httpOnly cookies przez Supabase server client.
 */

import type { APIRoute } from "astro";
import { createSupabaseServerInstance } from "../../../db/supabase.client.ts";
import { loginBodySchema } from "../../../lib/validation/auth.validation.ts";
import type { ErrorResponse } from "../../../types.ts";
import { ZodError } from "zod";

const JSON_HEADERS = { "Content-Type": "application/json" };

function errorResponse(code: string, message: string, status: number): Response {
  const body: ErrorResponse = {
    error: { code, message },
    timestamp: new Date().toISOString(),
  };
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const raw = await request.json();
    const { email, password } = loginBodySchema.parse(raw);

    const supabase = createSupabaseServerInstance({
      cookies,
      headers: request.headers,
    });

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      if (error.message.includes("Invalid login credentials")) {
        return errorResponse("INVALID_CREDENTIALS", "Invalid email or password", 400);
      }
      if (error.message.includes("Email not confirmed")) {
        return errorResponse("EMAIL_NOT_CONFIRMED", "Please confirm your email before logging in", 401);
      }
      return errorResponse("LOGIN_FAILED", error.message, 400);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();

    const role = (profile?.role ?? "user") as "user" | "admin";

    return new Response(
      JSON.stringify({
        user: {
          id: data.user.id,
          email: data.user.email ?? "",
          role,
        },
      }),
      { status: 200, headers: JSON_HEADERS }
    );
  } catch (err) {
    if (err instanceof ZodError) {
      return errorResponse(
        "VALIDATION_ERROR",
        err.errors[0]?.message ?? "Validation failed",
        422
      );
    }
    return errorResponse("SERVER_ERROR", "Failed to login", 500);
  }
};
