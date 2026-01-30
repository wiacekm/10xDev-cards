/**
 * GET /api/auth/oauth/google
 *
 * Rozpoczyna flow Google OAuth po stronie serwera (bez Supabase w przeglądarce).
 * Przekierowuje na URL autoryzacji Supabase.
 */

import type { APIRoute } from "astro";
import { createSupabaseServerInstance } from "../../../../db/supabase.client.ts";

export const GET: APIRoute = async ({ request, cookies, redirect }) => {
  const supabase = createSupabaseServerInstance({
    cookies,
    headers: request.headers,
  });

  const origin = new URL(request.url).origin;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    return redirect(`/login?error=${encodeURIComponent(error.message)}`);
  }
  if (data?.url) {
    return redirect(data.url);
  }
  return redirect("/login?error=oauth_failed");
};
