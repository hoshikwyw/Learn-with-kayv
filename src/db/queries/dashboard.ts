import "server-only";

import { and, asc, avg, count, countDistinct, desc, eq, ne } from "drizzle-orm";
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

/**
 * Reads behind the three dashboard home pages.
 * No auth here: each page decides who may see what before calling these.
 */

// ── Admin ──────────────────────────────────────────────────────────────────

export async function getSchoolTotals() {
  const [byRole, [courseRow], [pendingRow]] = await Promise.all([
    db
      .select({ role: profiles.role, n: count() })
      .from(profiles)
      .groupBy(profiles.role),
    db.select({ n: count() }).from(courses),
    db
      .select({ n: count() })
      .from(studentEnrollments)
      .where(eq(studentEnrollments.status, "pending")),
  ]);
  const people = new Map(byRole.map((r) => [r.role, r.n]));

  return {
    students: people.get("student") ?? 0,
    teachers: people.get("teacher") ?? 0,
    courses: courseRow?.n ?? 0,
    pending: pendingRow?.n ?? 0,
  };
}

/** Enrollment requests awaiting a decision, longest-waiting first. */
export function getPendingEnrollments(limit: number) {
  return db
    .select({
      studentId: profiles.id,
      full_name: profiles.full_name,
      email: profiles.email,
      avatar_url: profiles.avatar_url,
      courseId: courses.id,
      code: courses.code,
      title: courses.title,
      enrolled_at: studentEnrollments.enrolled_at,
    })
    .from(studentEnrollments)
    .innerJoin(profiles, eq(profiles.id, studentEnrollments.student_id))
    .innerJoin(courses, eq(courses.id, studentEnrollments.course_id))
    .where(eq(studentEnrollments.status, "pending"))
    .orderBy(asc(studentEnrollments.enrolled_at))
    .limit(limit);
}

// ── Teacher ────────────────────────────────────────────────────────────────

/** Courses this teacher is assigned to, with approved-student/lesson counts. */
export function getTeacherCourses(teacherId: string) {
  // Counted in subqueries: joining both tables directly would multiply rows.
  const studentCounts = db
    .select({
      course_id: studentEnrollments.course_id,
      n: count().as("student_count"),
    })
    .from(studentEnrollments)
    .where(eq(studentEnrollments.status, "approved"))
    .groupBy(studentEnrollments.course_id)
    .as("student_counts");
  const lessonCounts = db
    .select({ course_id: lessons.course_id, n: count().as("lesson_count") })
    .from(lessons)
    .groupBy(lessons.course_id)
    .as("lesson_counts");

  return db
    .select({
      id: courses.id,
      code: courses.code,
      title: courses.title,
      description: courses.description,
      image_url: courses.image_url,
      role: courseTeachers.role,
      students: studentCounts.n,
      lessons: lessonCounts.n,
    })
    .from(courseTeachers)
    .innerJoin(courses, eq(courses.id, courseTeachers.course_id))
    .leftJoin(studentCounts, eq(studentCounts.course_id, courses.id))
    .leftJoin(lessonCounts, eq(lessonCounts.course_id, courses.id))
    .where(eq(courseTeachers.teacher_id, teacherId))
    .orderBy(asc(courseTeachers.role), asc(courses.title));
}

export async function getTeacherTotals(teacherId: string) {
  const [[studentRow], [gradeRow]] = await Promise.all([
    // Distinct: one student may take several of this teacher's courses.
    db
      .select({ n: countDistinct(studentEnrollments.student_id) })
      .from(courseTeachers)
      .innerJoin(
        studentEnrollments,
        and(
          eq(studentEnrollments.course_id, courseTeachers.course_id),
          eq(studentEnrollments.status, "approved"),
        ),
      )
      .where(eq(courseTeachers.teacher_id, teacherId)),
    db
      .select({ n: count() })
      .from(grades)
      .where(eq(grades.teacher_id, teacherId)),
  ]);
  return { students: studentRow?.n ?? 0, grades: gradeRow?.n ?? 0 };
}

// ── Student ────────────────────────────────────────────────────────────────

/** Approved and pending courses for this student, approved first. */
export function getStudentCourses(studentId: string) {
  const progress = db
    .select({
      course_id: lessons.course_id,
      total: count(lessons.id).as("lessons_total"),
      done: count(lessonCompletions.lesson_id).as("lessons_done"),
    })
    .from(lessons)
    .leftJoin(
      lessonCompletions,
      and(
        eq(lessonCompletions.lesson_id, lessons.id),
        eq(lessonCompletions.student_id, studentId),
      ),
    )
    .groupBy(lessons.course_id)
    .as("progress");

  return db
    .select({
      id: courses.id,
      code: courses.code,
      title: courses.title,
      status: studentEnrollments.status,
      teacherName: profiles.full_name,
      lessonsTotal: progress.total,
      lessonsDone: progress.done,
    })
    .from(studentEnrollments)
    .innerJoin(courses, eq(courses.id, studentEnrollments.course_id))
    .leftJoin(progress, eq(progress.course_id, courses.id))
    .leftJoin(
      courseTeachers,
      and(
        eq(courseTeachers.course_id, courses.id),
        eq(courseTeachers.role, "main"),
      ),
    )
    .leftJoin(profiles, eq(profiles.id, courseTeachers.teacher_id))
    .where(
      and(
        eq(studentEnrollments.student_id, studentId),
        ne(studentEnrollments.status, "declined"),
      ),
    )
    // The enum is declared pending → approved, so descending = approved first.
    .orderBy(desc(studentEnrollments.status), asc(courses.title));
}

/** The student's overall average (null with no grades) and newest grades. */
export async function getStudentGradeSummary(studentId: string, limit: number) {
  const [[totals], latest] = await Promise.all([
    db
      .select({ average: avg(grades.score).mapWith(Number), n: count() })
      .from(grades)
      .where(eq(grades.student_id, studentId)),
    db
      .select({
        id: grades.id,
        label: grades.label,
        score: grades.score,
        created_at: grades.created_at,
        code: courses.code,
        title: courses.title,
      })
      .from(grades)
      .innerJoin(courses, eq(courses.id, grades.course_id))
      .where(eq(grades.student_id, studentId))
      .orderBy(desc(grades.created_at))
      .limit(limit),
  ]);
  return {
    average: totals && totals.n > 0 ? totals.average : null,
    count: totals?.n ?? 0,
    latest,
  };
}
