import "server-only";

import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Server-only database client (Neon Postgres via postgres-js).
 *
 * Use the POOLED connection string from Neon (host contains `-pooler`).
 * `prepare: false` is required behind Neon's PgBouncer pooler.
 *
 * Created LAZILY, on first use. `next build` imports every route module to
 * collect page data; connecting (or demanding DATABASE_URL) at import time
 * made the build fail on any machine without database credentials. Now a
 * missing DATABASE_URL only errors when a query actually runs.
 *
 * Cached on `globalThis` so Next.js dev hot-reloads don't open a new pool on
 * every edit.
 */
type Db = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { db?: Db };

function getDb(): Db {
  if (globalForDb.db) return globalForDb.db;

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "Missing DATABASE_URL. Locally: copy the pooled connection string from Neon into .env.local. On Vercel: add it under Settings → Environment Variables, then redeploy.",
    );
  }
  const instance = drizzle(postgres(url, { prepare: false, max: 5 }), {
    schema,
  });
  globalForDb.db = instance;
  return instance;
}

/** The Drizzle client. Forwards to the real one, created on first access. */
export const db: Db = new Proxy({} as Db, {
  get(_target, prop) {
    const real = getDb();
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
  has(_target, prop) {
    return Reflect.has(getDb(), prop);
  },
});

export { schema };
