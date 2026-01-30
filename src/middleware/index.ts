/**
 * Auth middleware: per-request Supabase session, locals.user, redirect unprotected routes.
 * Public paths: /, /login, /register, /auth/*, /api/auth/*.
 */

import { defineMiddleware } from "astro:middleware";

import { createSupabaseServerInstance } from "../db/supabase.client.ts";

function isPublicPath(pathname: string): boolean {
  if (pathname === "/" || pathname === "/login" || pathname === "/register") return true;
  if (pathname.startsWith("/auth/")) return true;
  if (pathname.startsWith("/api/auth/")) return true;
  return false;
}

function isAdminPath(pathname: string): boolean {
  return pathname.startsWith("/admin") || pathname.startsWith("/api/admin");
}

export const onRequest = defineMiddleware(
  async ({ locals, cookies, url, request, redirect }, next) => {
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

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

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
  }
);
