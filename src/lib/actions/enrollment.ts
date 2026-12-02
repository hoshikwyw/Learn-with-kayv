"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { studentEnrollments } from "@/db/schema";
import { requireRole } from "@/lib/auth/guards";

/**
 * Enrollment actions, shared by the public course pages and the student
 * dashboard. Both used to carry their own near-identical copy, which had
 * drifted: the student copy revalidated only its own route, so enrolling from
 * /student/courses left the public pages showing stale state.
 */

/** Every route whose content depends on a student's enrollment rows. */
function revalidateEnrollmentViews(courseId: string) {
  revalidatePath("/courses");
  revalidatePath(`/courses/${courseId}`);
  revalidatePath("/student");
  revalidatePath("/student/courses");
  // A new request shows up in the admin approval queue straight away.
  revalidatePath("/admin");
  revalidatePath("/admin/enrollments");
}

export async function enrollAction(courseId: string) {
  // Students only, and only for themselves: `student_id` is never taken
  // from the caller.
  const { user } = await requireRole("student");

  await db.transaction(async (tx) => {
    // Clear a previous rejection so the student can ask again.
    await tx
      .delete(studentEnrollments)
      .where(
        and(
          eq(studentEnrollments.student_id, user.id),
          eq(studentEnrollments.course_id, courseId),
          eq(studentEnrollments.status, "declined"),
        ),
      );

    await tx
      .insert(studentEnrollments)
      .values({ student_id: user.id, course_id: courseId });
  });

  revalidateEnrollmentViews(courseId);
}

export async function unenrollAction(courseId: string) {
  const { user } = await requireRole("student");

  await db
    .delete(studentEnrollments)
    .where(
      and(
        eq(studentEnrollments.student_id, user.id),
        eq(studentEnrollments.course_id, courseId),
      ),
    );

  revalidateEnrollmentViews(courseId);
}
