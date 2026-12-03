import "server-only";

import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  classTimes,
  courses,
  courseTeachers,
  profiles,
  studentEnrollments,
} from "@/db/schema";
import type { ClassTime, WeekClass } from "@/lib/timetable";

/**
 * Timetable reads.
 * No auth here: each page decides who may see what before calling these.
 */

/** One course's weekly class times, Monday first. */
export function getCourseClassTimes(courseId: string): Promise<ClassTime[]> {
  return db
    .select({
      id: classTimes.id,
      day_of_week: classTimes.day_of_week,
      start_time: classTimes.start_time,
      end_time: classTimes.end_time,
      room: classTimes.room,
    })
    .from(classTimes)
    .where(eq(classTimes.course_id, courseId))
    .orderBy(asc(classTimes.day_of_week), asc(classTimes.start_time));
}

/** Every class time with its course and main teacher; callers narrow it. */
function weekClasses() {
  return db
    .select({
      id: classTimes.id,
      day_of_week: classTimes.day_of_week,
      start_time: classTimes.start_time,
      end_time: classTimes.end_time,
      room: classTimes.room,
      course_id: courses.id,
      code: courses.code,
      title: courses.title,
      teacherName: profiles.full_name,
    })
    .from(classTimes)
    .innerJoin(courses, eq(courses.id, classTimes.course_id))
    .leftJoin(
      courseTeachers,
      and(
        eq(courseTeachers.course_id, courses.id),
        eq(courseTeachers.role, "main"),
      ),
    )
    .leftJoin(profiles, eq(profiles.id, courseTeachers.teacher_id))
    .$dynamic();
}

const weekOrder = [
  asc(classTimes.day_of_week),
  asc(classTimes.start_time),
  asc(courses.code),
];

/** The week of a student: courses they are approved into, not pending ones. */
export function getStudentWeek(studentId: string): Promise<WeekClass[]> {
  const mine = db
    .select({ id: studentEnrollments.course_id })
    .from(studentEnrollments)
    .where(
      and(
        eq(studentEnrollments.student_id, studentId),
        eq(studentEnrollments.status, "approved"),
      ),
    );
  return weekClasses()
    .where(inArray(classTimes.course_id, mine))
    .orderBy(...weekOrder);
}

/** The week of a teacher: courses they are assigned to, main or assistant. */
export function getTeacherWeek(teacherId: string): Promise<WeekClass[]> {
  const mine = db
    .select({ id: courseTeachers.course_id })
    .from(courseTeachers)
    .where(eq(courseTeachers.teacher_id, teacherId));
  return weekClasses()
    .where(inArray(classTimes.course_id, mine))
    .orderBy(...weekOrder);
}
