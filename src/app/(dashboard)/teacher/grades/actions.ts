"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, grades, profiles, studentEnrollments } from "@/db/schema";
import { authorizeCourseStaff } from "@/lib/auth/guards";
import { isUuid } from "@/lib/ids";
import { displayName } from "@/lib/format";
import { parseGradeLabel, parseScore } from "@/lib/grade-input";
import type { ActionState } from "@/lib/actions/state";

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

  const named = parseGradeLabel(formData.get("label"));
  if ("error" in named) return named;
  const { label } = named;
  if (!label) return { error: "Say what the grade is for." };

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
    label,
    score,
  });

  revalidatePath("/teacher");
  revalidatePath("/student");
  revalidatePath("/teacher/grades");
  revalidatePath("/student/grades");
  revalidatePath(`/admin/courses/${courseId}`);
  return {
    success: `Saved ${score} for ${displayName(enrolled)}: ${label}, ${enrolled.code}.`,
  };
}
