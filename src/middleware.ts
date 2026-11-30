import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/auth/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Node, not Edge: Better Auth reads the session through the Postgres driver.
  runtime: "nodejs",
  matcher: [
    /*
     * Run middleware on every route EXCEPT:
     * - Next.js internals (_next/static, _next/image)
     * - Favicon and static image files
     * - API routes (handle their own auth)
     */
    "/((?!_next/static|_next/image|favicon.ico|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
