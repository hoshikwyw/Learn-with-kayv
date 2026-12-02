"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { studentEnrollments } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import type { EnrollmentStatus } from "@/types/db";

async function setStatus(
  studentId: string,
  courseId: string,
  status: EnrollmentStatus,
) {
  await requireAdmin();
  await db
    .update(studentEnrollments)
    .set({ status })
    .where(
      and(
        eq(studentEnrollments.student_id, studentId),
        eq(studentEnrollments.course_id, courseId),
      ),
    );
  revalidatePath("/admin");
  revalidatePath("/teacher");
  revalidatePath("/student");
  revalidatePath("/admin/enrollments");
  revalidatePath(`/admin/courses/${courseId}`);
  revalidatePath(`/teacher/courses/${courseId}`);
}

export async function approveEnrollmentAction(
  studentId: string,
  courseId: string,
) {
  await setStatus(studentId, courseId, "approved");
}

export async function declineEnrollmentAction(
  studentId: string,
  courseId: string,
) {
  await setStatus(studentId, courseId, "declined");
}
