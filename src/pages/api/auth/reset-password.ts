/**
 * POST /api/auth/reset-password
 *
 * Wysyła email z linkiem do resetu hasła (Supabase). Zawsze zwraca 200 przy poprawnym formacie email (security).
 */

import type { APIRoute } from "astro";
import { createSupabaseServerInstance } from "../../../db/supabase.client.ts";
import { resetPasswordBodySchema } from "../../../lib/validation/auth.validation.ts";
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
    const { email } = resetPasswordBodySchema.parse(raw);

    const supabase = createSupabaseServerInstance({
      cookies,
      headers: request.headers,
    });

    const origin = new URL(request.url).origin;
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/auth/update-password`,
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: "Password reset email sent",
      }),
      { status: 200, headers: JSON_HEADERS }
    );
  } catch (err) {
    if (err instanceof ZodError) {
      return errorResponse(
        "INVALID_EMAIL",
        err.errors[0]?.message ?? "Invalid email format",
        400
      );
    }
    return errorResponse("SERVER_ERROR", "Failed to send reset email", 500);
  }
};
