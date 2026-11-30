import "server-only";

import type { SessionUser } from "@/lib/auth/session";
import { getCurrentUserAndProfile } from "@/lib/auth/session";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { courseTeachers } from "@/db/schema";
import type { Profile, Role } from "@/types/db";

/**
 * Authorization helpers for Server Actions.
 *
 * Access is enforced at two layers:
 *
 *   1. `src/middleware.ts` — keeps a role out of another role's route prefix.
 *      Convenience only: it never sees Server Action calls.
 *   2. These guards    — the real boundary. The database is reachable only
 *                        from the server and has no row-level security, so
 *                        every Server Action states its own requirement here
 *                        (plus any ownership check, e.g. "teacher is assigned
 *                        to this course"). Server Actions are POST endpoints:
 *                        being declared under /admin does NOT stop someone
 *                        from invoking them directly.
 *
 * Two flavours, because the codebase has two kinds of action:
 *
 *   requireRole() throws  — for actions called from a transition, where an
 *                           exception surfaces as an error boundary.
 *   authorize()   returns — for `useActionState` actions, which must hand a
 *                           readable `{ error }` back to the form.
 */

export type AuthedSession = { user: SessionUser; profile: Profile };

export type AuthorizeResult =
  | ({ ok: true } & AuthedSession)
  | { ok: false; error: string };

/**
 * Resolves the caller and checks their role. Never throws — the caller decides
 * what to do with a failure.
 *
 * Pass no roles to require only that someone is signed in.
 */
export async function authorize(
  ...allowed: Role[]
): Promise<AuthorizeResult> {
  const { user, profile } = await getCurrentUserAndProfile();

  if (!user) return { ok: false, error: "You are not signed in." };
  if (!profile) {
    return {
      ok: false,
      error: "No profile found for your account. Ask an admin to add you.",
    };
  }
  if (profile.blocked) {
    return { ok: false, error: "This account has been blocked." };
  }
  if (allowed.length > 0 && !allowed.includes(profile.role)) {
    return { ok: false, error: "You are not allowed to do that." };
  }

  return { ok: true, user, profile };
}

/** `authorize()`, but throws instead of returning a result. */
export async function requireRole(...allowed: Role[]): Promise<AuthedSession> {
  const result = await authorize(...allowed);
  if (!result.ok) throw new Error(result.error);
  return { user: result.user, profile: result.profile };
}

/** Signed in, any role. */
export async function requireUser(): Promise<AuthedSession> {
  return requireRole();
}

/** Admins only. Use for anything that reaches for the service-role client. */
export async function requireAdmin(): Promise<AuthedSession> {
  return requireRole("admin");
}

/** Admins and teachers — course content, grades, lessons. */
export async function requireStaff(): Promise<AuthedSession> {
  return requireRole("admin", "teacher");
}

/**
 * Admin, or a teacher assigned to `courseId` (main or assistant). This is the
 * rule the old `lessons assigned teacher write` RLS policy enforced.
 */
export async function authorizeCourseStaff(
  courseId: string,
): Promise<AuthorizeResult> {
  const result = await authorize("admin", "teacher");
  if (!result.ok || result.profile.role === "admin") return result;

  const [assigned] = await db
    .select({ one: sql`1` })
    .from(courseTeachers)
    .where(
      and(
        eq(courseTeachers.course_id, courseId),
        eq(courseTeachers.teacher_id, result.user.id),
      ),
    )
    .limit(1);

  return assigned
    ? result
    : { ok: false, error: "You are not assigned to this course." };
}

/** `authorizeCourseStaff()`, but throws instead of returning a result. */
export async function requireCourseStaff(
  courseId: string,
): Promise<AuthedSession> {
  const result = await authorizeCourseStaff(courseId);
  if (!result.ok) throw new Error(result.error);
  return { user: result.user, profile: result.profile };
}
