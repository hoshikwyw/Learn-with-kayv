import "server-only";

import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  courses,
  courseTeachers,
  lessons,
  profiles,
  studentEnrollments,
} from "@/db/schema";
import type { Lesson } from "@/components/lessons/lesson-row";
import type { EnrolledStudent } from "@/components/dashboard/enrolled-students";
import type { EnrollmentStatus } from "@/types/db";

/**
 * Course reads shared by the admin, teacher and public course pages.
 * No auth here: each page decides who may see what before calling these.
 */

/** A course's lessons in display order. */
export function getCourseLessons(courseId: string): Promise<Lesson[]> {
  return db
    .select({
      id: lessons.id,
      course_id: lessons.course_id,
      title: lessons.title,
      body: lessons.body,
      video_url: lessons.video_url,
      display_order: lessons.display_order,
    })
    .from(lessons)
    .where(eq(lessons.course_id, courseId))
    .orderBy(asc(lessons.display_order), asc(lessons.created_at));
}

/** Students whose enrollment in `courseId` is approved, oldest first. */
export async function getApprovedStudents(
  courseId: string,
): Promise<EnrolledStudent[]> {
  const rows = await db
    .select({
      student_id: studentEnrollments.student_id,
      enrolled_at: studentEnrollments.enrolled_at,
      full_name: profiles.full_name,
      email: profiles.email,
      avatar_url: profiles.avatar_url,
    })
    .from(studentEnrollments)
    .innerJoin(profiles, eq(profiles.id, studentEnrollments.student_id))
    .where(
      and(
        eq(studentEnrollments.course_id, courseId),
        eq(studentEnrollments.status, "approved"),
      ),
    )
    .orderBy(asc(studentEnrollments.enrolled_at));

  return rows.map(({ student_id, enrolled_at, ...profile }) => ({
    student_id,
    enrolled_at,
    profiles: profile,
  }));
}

/**
 * Every course with its main teacher's name, A→Z by title. Used by the
 * student catalogue and the public /courses page.
 */
export function getCourseCatalog() {
  return db
    .select({
      id: courses.id,
      code: courses.code,
      title: courses.title,
      description: courses.description,
      image_url: courses.image_url,
      teacherName: profiles.full_name,
    })
    .from(courses)
    .leftJoin(
      courseTeachers,
      and(
        eq(courseTeachers.course_id, courses.id),
        eq(courseTeachers.role, "main"),
      ),
    )
    .leftJoin(profiles, eq(profiles.id, courseTeachers.teacher_id))
    .orderBy(asc(courses.title));
}

/** course_id → this student's enrollment status, for the Enroll buttons. */
export async function getEnrollmentStatuses(
  studentId: string,
): Promise<Map<string, EnrollmentStatus>> {
  const rows = await db
    .select({
      course_id: studentEnrollments.course_id,
      status: studentEnrollments.status,
    })
    .from(studentEnrollments)
    .where(eq(studentEnrollments.student_id, studentId));
  return new Map(rows.map((r) => [r.course_id, r.status]));
}

/** Teachers assigned to `courseId`, main first. */
export function getCourseTeachers(courseId: string) {
  return db
    .select({
      teacher_id: courseTeachers.teacher_id,
      role: courseTeachers.role,
      full_name: profiles.full_name,
      email: profiles.email,
      avatar_url: profiles.avatar_url,
    })
    .from(courseTeachers)
    .innerJoin(profiles, eq(profiles.id, courseTeachers.teacher_id))
    .where(eq(courseTeachers.course_id, courseId))
    .orderBy(asc(courseTeachers.role), asc(profiles.full_name));
}
