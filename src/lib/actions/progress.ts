"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { lessonCompletions, lessons, studentEnrollments } from "@/db/schema";
import { authorize } from "@/lib/auth/guards";
import { isUuid } from "@/lib/ids";
import type { ActionState } from "@/lib/actions/state";

/** Mark a lesson done, or not done, for the signed-in student. */
export async function setLessonDoneAction(
  lessonId: string,
  done: boolean,
): Promise<ActionState> {
  // Students only, and only for themselves: `student_id` is never taken
  // from the caller.
  const auth = await authorize("student");
  if (!auth.ok) return { error: auth.error };
  if (!isUuid(lessonId)) return { error: "Lesson not found." };

  const [lesson] = await db
    .select({ course_id: lessons.course_id })
    .from(lessons)
    .innerJoin(
      studentEnrollments,
      and(
        eq(studentEnrollments.course_id, lessons.course_id),
        eq(studentEnrollments.student_id, auth.user.id),
        eq(studentEnrollments.status, "approved"),
      ),
    )
    .where(eq(lessons.id, lessonId))
    .limit(1);
  if (!lesson) return { error: "You are not enrolled in this course." };

  if (done) {
    await db
      .insert(lessonCompletions)
      .values({ student_id: auth.user.id, lesson_id: lessonId })
      // Already done (a second tab, a double click): keep the first date.
      .onConflictDoNothing();
  } else {
    await db
      .delete(lessonCompletions)
      .where(
        and(
          eq(lessonCompletions.student_id, auth.user.id),
          eq(lessonCompletions.lesson_id, lessonId),
        ),
      );
  }

  revalidatePath(`/teacher/courses/${lesson.course_id}`);
  revalidatePath(`/admin/courses/${lesson.course_id}`);
  revalidatePath("/student");
  revalidatePath(`/student/courses/${lesson.course_id}`, "layout");
  return { success: done ? "Marked as done." : "Marked as not done." };
}
