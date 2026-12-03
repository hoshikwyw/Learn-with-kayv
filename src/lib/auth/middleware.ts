import { NextResponse, type NextRequest } from "next/server";
import { auth } from "./auth";
import { toProfile } from "./session";
import { ROLE_HOME, type Role } from "@/types/db";

/**
 * Route gating — convenience, not security (see `src/lib/auth/guards.ts`).
 *
 * Runs only on paths that need a decision (protected areas + the login page),
 * so public pages cost nothing. The session is read from Postgres each time,
 * so a role change or a block applies on the very next navigation.
 */

const LOGIN_PATH = "/login";
const ROLE_PREFIXES: Record<Role, string> = {
  admin: "/admin",
  teacher: "/teacher",
  student: "/student",
};
const SHARED_AUTH_PATHS = ["/profile"];

function isRoleArea(pathname: string) {
  return Object.values(ROLE_PREFIXES).some((p) => pathname.startsWith(p));
}

function requiresAuth(pathname: string) {
  return (
    isRoleArea(pathname) ||
    SHARED_AUTH_PATHS.some((p) => pathname.startsWith(p))
  );
}

function redirectTo(request: NextRequest, pathname: string, params?: Record<string, string>) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  for (const [k, v] of Object.entries(params ?? {})) url.searchParams.set(k, v);
  return NextResponse.redirect(url);
}

export async function updateSession(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isLogin = pathname === LOGIN_PATH;

  // Public pages don't need the session at all.
  if (!requiresAuth(pathname) && !isLogin) return NextResponse.next();

  let session;
  try {
    session = await auth.api.getSession({ headers: request.headers });
  } catch (error) {
    // The database is unreachable. Nobody gets in unchecked: show a message
    // at this address instead of the page.
    console.error("[middleware] Could not read the session:", error);
    const url = request.nextUrl.clone();
    url.pathname = "/unavailable";
    url.search = "";
    return NextResponse.rewrite(url, { status: 503 });
  }
  const profile = session ? toProfile(session.user) : null;

  // Blocked accounts are treated as signed out — and told why. (Their
  // sessions are deleted at block time; this covers a block applied by hand.)
  if (profile?.blocked) {
    return isLogin
      ? NextResponse.next()
      : redirectTo(request, LOGIN_PATH, { error: "account_blocked" });
  }

  if (!profile) {
    // Signed out on a protected page → /login, remembering where they were.
    return requiresAuth(pathname)
      ? redirectTo(request, LOGIN_PATH, { redirect: pathname + search })
      : NextResponse.next();
  }

  const home = ROLE_HOME[profile.role];

  // Signed in → never show the login page.
  if (isLogin) return redirectTo(request, home);

  // RBAC: each role stays inside its own prefix.
  if (isRoleArea(pathname) && !pathname.startsWith(ROLE_PREFIXES[profile.role])) {
    return redirectTo(request, home);
  }

  return NextResponse.next();
}
