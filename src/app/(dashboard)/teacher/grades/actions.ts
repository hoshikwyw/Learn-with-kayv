"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, grades, profiles, studentEnrollments } from "@/db/schema";
import { authorize, authorizeCourseStaff } from "@/lib/auth/guards";
import { isUuid } from "@/lib/ids";
import { displayName } from "@/lib/format";
import { parseScore } from "@/lib/score";
import type { ActionState } from "@/lib/actions/state";

function revalidateGrades() {
  revalidatePath("/teacher");
  revalidatePath("/student");
  revalidatePath("/teacher/grades");
  revalidatePath("/student/grades");
}

export async function addGradeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const courseId = String(formData.get("course_id") ?? "");
  const studentId = String(formData.get("student_id") ?? "");

  if (!isUuid(courseId)) return { error: "Pick a course." };
  if (!isUuid(studentId)) return { error: "Pick a student." };

  // Admin, or a teacher assigned to this course (the old RLS insert rule).
  const auth = await authorizeCourseStaff(courseId);
  if (!auth.ok) return { error: auth.error };

  const parsed = parseScore(formData.get("score"));
  if ("error" in parsed) return parsed;
  const { score } = parsed;

  // Only students approved into THIS course can be graded in it.
  const [enrolled] = await db
    .select({
      full_name: profiles.full_name,
      email: profiles.email,
      code: courses.code,
    })
    .from(studentEnrollments)
    .innerJoin(profiles, eq(profiles.id, studentEnrollments.student_id))
    .innerJoin(courses, eq(courses.id, studentEnrollments.course_id))
    .where(
      and(
        eq(studentEnrollments.course_id, courseId),
        eq(studentEnrollments.student_id, studentId),
        eq(studentEnrollments.status, "approved"),
      ),
    )
    .limit(1);
  if (!enrolled) {
    return { error: "That student isn't enrolled in this course." };
  }

  await db.insert(grades).values({
    student_id: studentId,
    course_id: courseId,
    teacher_id: auth.user.id,
    score,
  });

  revalidateGrades();
  return {
    success: `Saved ${score} for ${displayName(enrolled)} in ${enrolled.code}.`,
  };
}

/**
 * Checks that the caller may change grade `id`: they entered it, and are still
 * assigned to its course. The same error for a missing grade and for someone
 * else's, so ids can't be probed.
 */
async function authorizeOwnGrade(id: string) {
  const auth = await authorize("admin", "teacher");
  if (!auth.ok) return auth;

  const notYours = { ok: false as const, error: "You can only change grades you entered." };
  if (!isUuid(id)) return notYours;
  const [grade] = await db
    .select({ course_id: grades.course_id })
    .from(grades)
    .where(and(eq(grades.id, id), eq(grades.teacher_id, auth.user.id)))
    .limit(1);
  return grade ? authorizeCourseStaff(grade.course_id) : notYours;
}

export async function updateGradeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const auth = await authorizeOwnGrade(id);
  if (!auth.ok) return { error: auth.error };

  const parsed = parseScore(formData.get("score"));
  if ("error" in parsed) return parsed;

  const updated = await db
    .update(grades)
    .set({ score: parsed.score })
    .where(and(eq(grades.id, id), eq(grades.teacher_id, auth.user.id)))
    .returning({ id: grades.id });
  if (updated.length === 0) return { error: "That grade no longer exists." };

  revalidateGrades();
  return { success: `Changed to ${parsed.score}.` };
}

export async function deleteGradeAction(id: string): Promise<ActionState> {
  const auth = await authorizeOwnGrade(id);
  if (!auth.ok) return { error: auth.error };

  await db
    .delete(grades)
    .where(and(eq(grades.id, id), eq(grades.teacher_id, auth.user.id)));

  revalidateGrades();
  return { success: "Grade deleted." };
}
