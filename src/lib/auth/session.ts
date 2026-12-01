import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { auth } from "./auth";
import type { Profile, Role } from "@/types/db";

/** The signed-in person, as far as code outside the auth layer needs to know. */
export type SessionUser = { id: string; email: string };

const ROLES: readonly Role[] = ["admin", "teacher", "student"];

/**
 * Better Auth's user IS the `profiles` row (see auth.ts), so the session
 * lookup already returns every profile column — no second query needed.
 */
type AuthUser = {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
  role?: string | null;
  blocked?: boolean | null;
  createdAt: Date;
  updatedAt: Date;
};

export function toProfile(user: AuthUser): Profile {
  return {
    id: user.id,
    email: user.email,
    full_name: user.name ?? null,
    avatar_url: user.image ?? null,
    role: ROLES.includes(user.role as Role) ? (user.role as Role) : "student",
    blocked: Boolean(user.blocked),
    created_at: user.createdAt,
    updated_at: user.updatedAt,
  };
}

/**
 * The current user + profile, deduped across server components in one render
 * pass via React `cache()`. One database round-trip per request: Better Auth
 * reads the session and its user row together, and there is no cookie cache,
 * so role and `blocked` are always current.
 */
export const getCurrentUserAndProfile = cache(
  async (): Promise<{ user: SessionUser | null; profile: Profile | null }> => {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { user: null, profile: null };

    return {
      user: { id: session.user.id, email: session.user.email },
      profile: toProfile(session.user),
    };
  },
);
