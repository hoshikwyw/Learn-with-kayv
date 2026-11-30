import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUserAndProfile } from "@/lib/auth/session";
import { ROLE_HOME } from "@/types/db";

/**
 * Post-sign-in router. Better Auth has already exchanged the Google code and
 * set the session cookie (at /api/auth/callback/google) before sending the
 * browser here — this only decides where to go next.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const next = searchParams.get("redirect");

  const { user, profile } = await getCurrentUserAndProfile();
  if (!user) {
    return NextResponse.redirect(`${origin}/login?error=no_session`);
  }
  if (!profile) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(
        "No profile found. Ask an admin to create your account.",
      )}`,
    );
  }

  // Same-origin paths only — never "//evil.com".
  if (next && next.startsWith("/") && !next.startsWith("//")) {
    return NextResponse.redirect(`${origin}${next}?toast=signed_in`);
  }

  return NextResponse.redirect(
    `${origin}${ROLE_HOME[profile.role]}?toast=signed_in`,
  );
}
