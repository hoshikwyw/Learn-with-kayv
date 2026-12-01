import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts, profiles, sessions, verifications } from "@/db/schema";
import { siteConfig } from "@/config/site";

/**
 * Better Auth — Google sign-in, sessions in our own Postgres.
 *
 * `profiles` IS the user table: Better Auth's core fields are mapped onto the
 * existing columns, so there is one row per person and no sync to keep.
 *
 *   Better Auth   →  profiles
 *   name          →  full_name
 *   image         →  avatar_url
 *   emailVerified →  email_verified
 *
 * Anyone with a Google account may sign up; they land as `student` (the column
 * default) — the same behaviour the old Supabase signup trigger had. Admins
 * pre-create teachers/admins with `email_verified = true`, and the first Google
 * sign-in with that email links to the existing row.
 */
export const auth = betterAuth({
  appName: siteConfig.name,
  baseURL: process.env.BETTER_AUTH_URL || siteConfig.url,
  secret: process.env.BETTER_AUTH_SECRET,

  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { profiles, sessions, accounts, verifications },
  }),

  advanced: {
    database: { generateId: "uuid" },
  },

  user: {
    modelName: "profiles",
    fields: {
      name: "full_name",
      image: "avatar_url",
      emailVerified: "email_verified",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    additionalFields: {
      // `input: false` — never settable from a sign-up/update request body.
      role: { type: "string", required: false, defaultValue: "student", input: false },
      blocked: { type: "boolean", required: false, defaultValue: false, input: false },
    },
  },

  session: {
    modelName: "sessions",
    fields: {
      userId: "user_id",
      expiresAt: "expires_at",
      ipAddress: "ip_address",
      userAgent: "user_agent",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    // No cookie cache, on purpose: every getSession() reads the session + user
    // row from Postgres. That one indexed lookup buys correctness — a role
    // change or a block applies on the very next request, with no "sign out
    // and back in", and a blocked user's deleted sessions stop working at once.
  },

  account: {
    modelName: "accounts",
    fields: {
      userId: "user_id",
      accountId: "account_id",
      providerId: "provider_id",
      accessToken: "access_token",
      refreshToken: "refresh_token",
      idToken: "id_token",
      accessTokenExpiresAt: "access_token_expires_at",
      refreshTokenExpiresAt: "refresh_token_expires_at",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    accountLinking: { enabled: true, trustedProviders: ["google"] },
  },

  verification: {
    modelName: "verifications",
    fields: {
      expiresAt: "expires_at",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },

  databaseHooks: {
    session: {
      create: {
        // Blocked accounts cannot start a new session. Existing sessions are
        // deleted at block time (admin/users/actions.ts).
        before: async (session) => {
          const [row] = await db
            .select({ blocked: profiles.blocked })
            .from(profiles)
            .where(eq(profiles.id, session.userId))
            .limit(1);
          if (row?.blocked) return false;
        },
      },
    },
  },

  // Must be last: lets Server Actions set auth cookies.
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
