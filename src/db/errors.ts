/**
 * Postgres error helpers. Drizzle wraps driver errors (DrizzleQueryError), so
 * the SQLSTATE code may sit on the error itself or on its `cause`.
 */
function pgCode(err: unknown): string | undefined {
  for (let e = err as { code?: unknown; cause?: unknown } | undefined; e; e = e.cause as typeof e) {
    if (typeof e.code === "string" && /^[0-9A-Z]{5}$/.test(e.code)) return e.code;
  }
  return undefined;
}

/** 23505 — a UNIQUE / PRIMARY KEY constraint rejected the write. */
export function isUniqueViolation(err: unknown): boolean {
  return pgCode(err) === "23505";
}

/** A readable message for an unexpected database error. */
export function dbErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Database error.";
}
