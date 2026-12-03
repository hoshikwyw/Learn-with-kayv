import "server-only";

import { cache } from "react";
import { and, asc, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  courses,
  courseTeachers,
  grades,
  lessonCompletions,
  lessons,
  profiles,
  studentEnrollments,
} from "@/db/schema";
import { isUuid } from "@/lib/ids";
import { parseHttpUrl } from "@/components/lessons/youtube";
import type { Lesson } from "@/components/lessons/lesson-row";
import type {
  EnrolledStudent,
  LessonCompletion,
} from "@/components/dashboard/enrolled-students";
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

/** What anyone may see of a course. Asked for once per request. */
export const getPublicCourse = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const [course] = await db
    .select({
      id: courses.id,
      code: courses.code,
      title: courses.title,
      description: courses.description,
      image_url: courses.image_url,
    })
    .from(courses)
    .where(eq(courses.id, id))
    .limit(1);
  return course ?? null;
});

/** For a page's browser-tab title; null when there is no such course. */
export async function getCourseTitle(courseId: string): Promise<string | null> {
  if (!isUuid(courseId)) return null;
  const [course] = await db
    .select({ title: courses.title })
    .from(courses)
    .where(eq(courses.id, courseId))
    .limit(1);
  return course?.title ?? null;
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

/**
 * A course, only if `studentId` is approved into it. This is the access check
 * for lesson content: pending, declined and never-enrolled all return null.
 */
export async function getApprovedCourse(studentId: string, courseId: string) {
  const [course] = await db
    .select({
      id: courses.id,
      code: courses.code,
      title: courses.title,
      description: courses.description,
    })
    .from(studentEnrollments)
    .innerJoin(courses, eq(courses.id, studentEnrollments.course_id))
    .where(
      and(
        eq(studentEnrollments.student_id, studentId),
        eq(studentEnrollments.course_id, courseId),
        eq(studentEnrollments.status, "approved"),
      ),
    )
    .limit(1);
  return course ?? null;
}

/**
 * A course's lesson titles in display order, without the content, each
 * flagged with whether `studentId` has marked it done.
 */
export async function getLessonOutline(courseId: string, studentId: string) {
  const rows = await db
    .select({
      id: lessons.id,
      title: lessons.title,
      video_url: lessons.video_url,
      completed_at: lessonCompletions.completed_at,
    })
    .from(lessons)
    .leftJoin(
      lessonCompletions,
      and(
        eq(lessonCompletions.lesson_id, lessons.id),
        eq(lessonCompletions.student_id, studentId),
      ),
    )
    .where(eq(lessons.course_id, courseId))
    .orderBy(asc(lessons.display_order), asc(lessons.created_at));
  return rows.map(({ video_url, completed_at, ...l }) => ({
    ...l,
    hasVideo: parseHttpUrl(video_url) !== null,
    done: completed_at !== null,
  }));
}

/** One lesson, only if it belongs to `courseId`. */
export async function getLesson(courseId: string, lessonId: string) {
  const [lesson] = await db
    .select({
      id: lessons.id,
      title: lessons.title,
      body: lessons.body,
      video_url: lessons.video_url,
    })
    .from(lessons)
    .where(and(eq(lessons.id, lessonId), eq(lessons.course_id, courseId)))
    .limit(1);
  return lesson ?? null;
}

/** A course's newest grades, with who got and who entered each. */
export async function getCourseGrades(courseId: string, limit: number) {
  const student = alias(profiles, "student");
  const teacher = alias(profiles, "teacher");
  const inCourse = eq(grades.course_id, courseId);

  const [list, total] = await Promise.all([
    db
      .select({
        id: grades.id,
        label: grades.label,
        score: grades.score,
        created_at: grades.created_at,
        student: {
          full_name: student.full_name,
          email: student.email,
          avatar_url: student.avatar_url,
        },
        // Null once the teacher's account is gone; the grade stays.
        teacher: { full_name: teacher.full_name, email: teacher.email },
      })
      .from(grades)
      .innerJoin(student, eq(student.id, grades.student_id))
      .leftJoin(teacher, eq(teacher.id, grades.teacher_id))
      .where(inCourse)
      .orderBy(desc(grades.created_at))
      .limit(limit),
    db.$count(grades, inCourse),
  ]);
  return { list, total };
}

/** Every "marked as done" in a course, for its staff. */
export function getCourseCompletions(
  courseId: string,
): Promise<LessonCompletion[]> {
  return db
    .select({
      student_id: lessonCompletions.student_id,
      lesson_id: lessonCompletions.lesson_id,
      completed_at: lessonCompletions.completed_at,
    })
    .from(lessonCompletions)
    .innerJoin(lessons, eq(lessons.id, lessonCompletions.lesson_id))
    .where(eq(lessons.course_id, courseId));
}
