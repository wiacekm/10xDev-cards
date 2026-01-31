/**
 * Auth middleware: per-request Supabase session, locals.user, redirect unprotected routes.
 * Public paths: /, /login, /register, /auth/*, /api/auth/*.
 */

import { defineMiddleware } from "astro:middleware";

import { createSupabaseServerInstance } from "../db/supabase.client.ts";
import { logError } from "@/lib/log-error";

function isPublicPath(pathname: string): boolean {
  if (pathname === "/" || pathname === "/login" || pathname === "/register") return true;
  if (pathname.startsWith("/auth/")) return true;
  if (pathname.startsWith("/api/auth/")) return true;
  return false;
}

function isAdminPath(pathname: string): boolean {
  return pathname.startsWith("/admin") || pathname.startsWith("/api/admin");
}

export const onRequest = defineMiddleware(async ({ locals, cookies, url, request, redirect }, next) => {
  const pathname = url.pathname;

  if (isPublicPath(pathname)) {
    return next();
  }

  const supabase = createSupabaseServerInstance({
    cookies,
    headers: request.headers,
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    const loginUrl = `/login?redirect=${encodeURIComponent(pathname)}`;
    return redirect(loginUrl);
  }

  let profile = (await supabase.from("profiles").select("role").eq("id", user.id).single()).data;

  // Ensure profile exists: flashcards.user_id references profiles(id). If user was created
  // outside app (e.g. dashboard, OAuth callback), profile may be missing.
  if (!profile) {
    const { error: insertError } = await supabase.from("profiles").insert({
      id: user.id,
      role: "user",
      preferences: {},
    });
    if (insertError?.code === "23505") {
      profile = (await supabase.from("profiles").select("role").eq("id", user.id).single()).data;
    } else if (insertError) {
      logError("Middleware: failed to ensure profile exists", insertError);
      const loginUrl = `/login?redirect=${encodeURIComponent(pathname)}`;
      return redirect(loginUrl);
    } else {
      profile = { role: "user" as const };
    }
  }

  const role = (profile?.role ?? "user") as "user" | "admin";

  if (isAdminPath(pathname) && role !== "admin") {
    return new Response("Forbidden", { status: 403 });
  }

  locals.supabase = supabase;
  locals.user = {
    id: user.id,
    email: user.email ?? "",
    role,
  };

  return next();
});
