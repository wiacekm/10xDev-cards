/**
 * POST /api/auth/register
 *
 * Rejestracja email/hasło. Supabase wysyła email z linkiem potwierdzającym.
 * Opcjonalnie tworzy wpis w profiles (jeśli nie ma triggera).
 */

import type { APIRoute } from "astro";
import { createSupabaseServerInstance } from "../../../db/supabase.client.ts";
import { registerBodySchema } from "../../../lib/validation/auth.validation.ts";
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
    const { email, password } = registerBodySchema.parse(raw);

    const supabase = createSupabaseServerInstance({
      cookies,
      headers: request.headers,
    });

    const origin = new URL(request.url).origin;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${origin}/auth/callback` },
    });

    if (error) {
      if (error.message.includes("User already registered")) {
        return errorResponse("USER_ALREADY_EXISTS", "User with this email already exists", 409);
      }
      return errorResponse("REGISTRATION_FAILED", error.message, 400);
    }

    if (data.user) {
      const { error: insertError } = await supabase.from("profiles").insert({
        id: data.user.id,
        role: "user",
        preferences: { language: "pl" },
      });
      if (insertError && insertError.code !== "23505") {
        // 23505 = unique violation (profile might already exist from trigger)
      }
    }

    return new Response(
      JSON.stringify({
        user: {
          id: data.user?.id,
          email: data.user?.email ?? "",
          email_confirmed: data.user?.email_confirmed_at != null,
        },
        message: "Registration successful. Please check your email to confirm your account.",
      }),
      { status: 201, headers: JSON_HEADERS }
    );
  } catch (err) {
    if (err instanceof ZodError) {
      return errorResponse(
        "VALIDATION_ERROR",
        err.errors[0]?.message ?? "Validation failed",
        422
      );
    }
    return errorResponse("SERVER_ERROR", "Failed to register", 500);
  }
};
