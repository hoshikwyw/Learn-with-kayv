import "server-only";

import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { classTimes } from "@/db/schema";
import type { ClassTime } from "@/lib/timetable";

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
