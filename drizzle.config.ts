import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });

/**
 * drizzle-kit reads the schema and writes SQL migrations to `drizzle/`.
 *
 *   npm run db:generate   — diff the schema, write a new migration
 *   npm run db:migrate    — apply pending migrations to DATABASE_URL
 *   npm run db:studio     — browse the data
 *
 * Migrations run over the DIRECT (non-pooled) URL when one is set, because
 * DDL inside PgBouncer transaction mode is unreliable.
 */
export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL!,
  },
  strict: true,
  verbose: true,
});
