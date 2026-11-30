import { NextResponse, type NextRequest } from "next/server";
import { auth } from "./auth";
import type { Role } from "@/types/db";
import { ROLE_HOME } from "@/types/db";

/**
 * Route gating — convenience, not security (see `src/lib/auth/guards.ts`).
 *
 * Reads the session through Better Auth's signed cookie cache, which carries
 * `role`, so most navigations cost no database round-trip.
 */

const AUTH_PATHS = ["/login", "/auth/callback"];
const ROLE_PREFIXES: Record<Role, string> = {
  admin: "/admin",
  teacher: "/teacher",
  student: "/student",
};
const SHARED_AUTH_PATHS = ["/profile"];

function isProtected(pathname: string) {
  return (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/teacher") ||
    pathname.startsWith("/student")
  );
}

function requiresAuth(pathname: string) {
  return (
    isProtected(pathname) ||
    SHARED_AUTH_PATHS.some((p) => pathname.startsWith(p))
  );
}

export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthRoute = AUTH_PATHS.some((p) => pathname.startsWith(p));

  // Public pages that are not the login page don't need the session at all.
  if (!requiresAuth(pathname) && !isAuthRoute) return NextResponse.next();

  const session = await auth.api.getSession({ headers: request.headers });
  const user = session?.user;

  // Unauthenticated users hitting a protected route → /login
  if (!user && requiresAuth(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  if (user) {
    const role = ((user as { role?: Role }).role ?? "student") as Role;
    const home = ROLE_HOME[role];

    // Redirect logged-in users away from the login page
    if (isAuthRoute && pathname !== "/auth/callback") {
      const url = request.nextUrl.clone();
      url.pathname = home;
      url.search = "";
      return NextResponse.redirect(url);
    }

    // RBAC: only allow users to access their own role's prefix
    if (isProtected(pathname) && !pathname.startsWith(ROLE_PREFIXES[role])) {
      const url = request.nextUrl.clone();
      url.pathname = home;
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}
