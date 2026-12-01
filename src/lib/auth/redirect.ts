/**
 * Returns `value` if it is a safe same-origin path to send a user to after
 * sign-in, otherwise null.
 *
 * Rejects absolute URLs, protocol-relative "//evil.com", and "/\evil.com"
 * (which browsers normalise to "//evil.com") — the classic open-redirect
 * tricks. Also refuses to bounce back into the sign-in flow itself.
 */
export function safeRedirectPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return null;
  }
  if (value.startsWith("/login") || value.startsWith("/auth/") || value.startsWith("/api/")) {
    return null;
  }
  return value;
}
