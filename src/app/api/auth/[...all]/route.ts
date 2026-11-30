import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth/auth";

// Better Auth's endpoints: /api/auth/sign-in/social, /api/auth/callback/google, …
// Register  {SITE_URL}/api/auth/callback/google  as the redirect URI in Google Cloud.
export const { GET, POST } = toNextJsHandler(auth);
