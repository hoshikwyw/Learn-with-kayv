"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { grades } from "@/db/schema";
import { authorize, authorizeCourseStaff } from "@/lib/auth/guards";
import { isUuid } from "@/lib/ids";
import { parseGradeLabel, parseScore } from "@/lib/grade-input";
import type { ActionState } from "@/lib/actions/state";

/**
 * Correcting grades, shared by the teacher's Grades page and the admin's
 * course page. Adding one is in teacher/grades/actions.ts.
 */

function revalidateGrades(courseId: string) {
  revalidatePath("/teacher");
  revalidatePath("/student");
  revalidatePath("/teacher/grades");
  revalidatePath("/student/grades");
  revalidatePath(`/admin/courses/${courseId}`);
}

/**
 * Checks that the caller may change grade `id`. An admin may change any. A
 * teacher must have entered it and still be assigned to its course; they get
 * the same error for a missing grade as for someone else's, so ids can't be
 * probed.
 */
async function authorizeGradeChange(
  id: string,
): Promise<{ ok: true; courseId: string } | { ok: false; error: string }> {
  const auth = await authorize("admin", "teacher");
  if (!auth.ok) return auth;
  const isAdmin = auth.profile.role === "admin";

  const [grade] = isUuid(id)
    ? await db
        .select({ course_id: grades.course_id })
        .from(grades)
        .where(
          and(
            eq(grades.id, id),
            isAdmin ? undefined : eq(grades.teacher_id, auth.user.id),
          ),
        )
        .limit(1)
    : [];
  if (!grade) {
    return {
      ok: false,
      error: isAdmin
        ? "That grade no longer exists."
        : "You can only change grades you entered.",
    };
  }

  const staff = await authorizeCourseStaff(grade.course_id);
  return staff.ok ? { ok: true, courseId: grade.course_id } : staff;
}

export async function updateGradeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const auth = await authorizeGradeChange(id);
  if (!auth.ok) return { error: auth.error };

  const named = parseGradeLabel(formData.get("label"));
  if ("error" in named) return named;

  const parsed = parseScore(formData.get("score"));
  if ("error" in parsed) return parsed;

  // Who entered it and when stay as they were: this is a correction.
  const updated = await db
    .update(grades)
    // Empty is fine here: older grades have no name, and may not need one.
    .set({ score: parsed.score, label: named.label || null })
    .where(eq(grades.id, id))
    .returning({ id: grades.id });
  if (updated.length === 0) return { error: "That grade no longer exists." };

  revalidateGrades(auth.courseId);
  return { success: "Grade saved." };
}

export async function deleteGradeAction(id: string): Promise<ActionState> {
  const auth = await authorizeGradeChange(id);
  if (!auth.ok) return { error: auth.error };

  await db.delete(grades).where(eq(grades.id, id));

  revalidateGrades(auth.courseId);
  return { success: "Grade deleted." };
}
