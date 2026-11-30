import "server-only";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Server-only database client (Neon Postgres via postgres-js).
 *
 * Use the POOLED connection string from Neon (host contains `-pooler`).
 * `prepare: false` is required behind Neon's PgBouncer pooler.
 *
 * The client is cached on `globalThis` so Next.js dev hot-reloads don't open a
 * new pool on every edit.
 */
const globalForDb = globalThis as unknown as {
  pgClient?: ReturnType<typeof postgres>;
};

function createPgClient() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "Missing DATABASE_URL. Copy the pooled connection string from Neon into .env.local.",
    );
  }
  return postgres(url, { prepare: false, max: 5 });
}

const client = globalForDb.pgClient ?? createPgClient();
if (process.env.NODE_ENV !== "production") globalForDb.pgClient = client;

export const db = drizzle(client, { schema });
export { schema };
