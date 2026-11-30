import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { auth } from "./auth";
import type { Profile } from "@/types/db";

/** The signed-in person, as far as code outside the auth layer needs to know. */
export type SessionUser = { id: string; email: string };

/**
 * Fetches the current user + profile, deduped across server components in a
 * single render pass via React `cache()`. Request-scoped; each new request
 * refetches.
 *
 * The profile is read fresh from the database (not from the session cookie
 * cache), so role and `blocked` changes take effect immediately here.
 */
export const getCurrentUserAndProfile = cache(
  async (): Promise<{ user: SessionUser | null; profile: Profile | null }> => {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { user: null, profile: null };

    const [profile] = await db
      .select({
        id: profiles.id,
        email: profiles.email,
        full_name: profiles.full_name,
        avatar_url: profiles.avatar_url,
        role: profiles.role,
        blocked: profiles.blocked,
        created_at: profiles.created_at,
        updated_at: profiles.updated_at,
      })
      .from(profiles)
      .where(eq(profiles.id, session.user.id))
      .limit(1);

    return {
      user: { id: session.user.id, email: session.user.email },
      profile: profile ?? null,
    };
  },
);
