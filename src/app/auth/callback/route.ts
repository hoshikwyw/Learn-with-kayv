import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUserAndProfile } from "@/lib/auth/session";
import { safeRedirectPath } from "@/lib/auth/redirect";
import { ROLE_HOME } from "@/types/db";

/**
 * Post-sign-in router. Better Auth has already exchanged the Google code and
 * set the session cookie (at /api/auth/callback/google) before sending the
 * browser here — this only decides where to go next.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;

  const { profile } = await getCurrentUserAndProfile();
  if (!profile) {
    return NextResponse.redirect(new URL("/login?error=no_session", origin));
  }
  if (profile.blocked) {
    return NextResponse.redirect(new URL("/login?error=account_blocked", origin));
  }

  // The page they were headed to (middleware → /login?redirect=…), else home.
  // Middleware still applies role rules on arrival, so a stale or foreign
  // path just lands them on their own home.
  const target = new URL(
    safeRedirectPath(searchParams.get("redirect")) ?? ROLE_HOME[profile.role],
    origin,
  );
  target.searchParams.set("toast", "signed_in");
  return NextResponse.redirect(target);
}
