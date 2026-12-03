/**
 * Applies pending database migrations before a production build on Vercel, so
 * new code never goes live against an old database. Run by `vercel-build`.
 *
 * If a migration fails nothing is applied, the build stops, and the version
 * that is already live stays up. Previews are skipped: they would change the
 * live database before the code that needs it is merged.
 *
 * Locally, use `npm run db:migrate`.
 */
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const target = process.env.VERCEL_ENV;
if (target !== "production") {
  console.log(`[migrate] Skipped: not a production deploy (${target ?? "local"}).`);
  process.exit(0);
}

// The direct URL when there is one, as in drizzle.config.ts.
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("[migrate] DATABASE_URL is not set for Production in Vercel.");
  process.exit(1);
}

// Silences "already exists, skipping" notices from the migrations table.
const sql = postgres(url, { max: 1, onnotice: () => {} });
try {
  await migrate(drizzle(sql), { migrationsFolder: "drizzle" });
  console.log("[migrate] The database is up to date.");
} catch (error) {
  console.error("[migrate] Failed, so this deploy stops here.");
  console.error(error);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
