"use server";

import { revalidatePath } from "next/cache";
import { and, eq, gt, inArray, lt, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { classTimes, courses, courseTeachers, profiles } from "@/db/schema";
import { dbErrorMessage, isUniqueViolation } from "@/db/errors";
import { uploadImage, validateImage } from "@/lib/storage";
import { authorize, requireAdmin } from "@/lib/auth/guards";
import type { ActionState } from "@/lib/actions/state";
import { isUuid } from "@/lib/ids";
import {
  formatTimeRange,
  isTimeInput,
  ROOM_MAX_LENGTH,
  weekdayLabel,
} from "@/lib/timetable";

function bump(courseId: string) {
  revalidatePath(`/admin/courses/${courseId}`);
  revalidatePath("/admin/courses");
  revalidatePath("/", "layout");
}

// ─── IMAGE ───────────────────────────────────────────────────────────────────

export async function uploadCourseImageAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize("admin");
  if (!auth.ok) return { error: auth.error };

  const courseId = String(formData.get("course_id") ?? "");
  const file = formData.get("image");

  if (!courseId) return { error: "Missing course id." };

  const validation = validateImage(file, "course");
  if (validation.kind === "missing") {
    return { error: "Pick an image to upload." };
  }
  if (validation.kind === "error") return { error: validation.message };

  const [course] = await db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.id, courseId))
    .limit(1);
  if (!course) return { error: "Course not found." };

  const result = await uploadImage(
    "course-images",
    courseId,
    validation.file,
    validation.ext,
  );
  if (!result.ok) return { error: result.error };

  await db
    .update(courses)
    .set({ image_url: result.publicUrl })
    .where(eq(courses.id, courseId));

  bump(courseId);
  return { success: "Course image updated." };
}

// ─── DESCRIPTION ─────────────────────────────────────────────────────────────

export async function updateCourseDescriptionAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize("admin");
  if (!auth.ok) return { error: auth.error };

  const courseId = String(formData.get("course_id") ?? "");
  const description = String(formData.get("description") ?? "").trim();

  if (!courseId) return { error: "Missing course id." };
  if (description.length > 2000) {
    return { error: "Description must be 2000 characters or fewer." };
  }

  await db
    .update(courses)
    .set({ description: description || null })
    .where(eq(courses.id, courseId));

  bump(courseId);
  return { success: "Description saved." };
}

// ─── TEACHER ASSIGNMENT ──────────────────────────────────────────────────────

export async function assignTeacherAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize("admin");
  if (!auth.ok) return { error: auth.error };

  const courseId = String(formData.get("course_id") ?? "");
  const teacherId = String(formData.get("teacher_id") ?? "");
  const role = String(formData.get("role") ?? "");

  if (!courseId || !teacherId) {
    return { error: "Pick a teacher." };
  }
  if (role !== "main" && role !== "assistant") {
    return { error: "Role must be main or assistant." };
  }

  // Guardrail: confirm the picked profile is actually a teacher.
  const [profile] = await db
    .select({ role: profiles.role })
    .from(profiles)
    .where(eq(profiles.id, teacherId))
    .limit(1);
  if (!profile || (profile.role !== "teacher" && profile.role !== "admin")) {
    return { error: "Selected user is not a teacher or admin." };
  }

  try {
    await db
      .insert(courseTeachers)
      .values({ course_id: courseId, teacher_id: teacherId, role });
  } catch (err) {
    // Unique violation: either already assigned, or the "main" slot is taken.
    if (isUniqueViolation(err)) {
      if (role === "main") {
        return {
          error:
            "This course already has a main teacher. Remove them first or assign as assistant.",
        };
      }
      return { error: "This teacher is already assigned to the course." };
    }
    return { error: dbErrorMessage(err) };
  }

  bump(courseId);
  return { success: "Teacher assigned." };
}

export async function unassignTeacherAction(formData: FormData) {
  await requireAdmin();

  const courseId = String(formData.get("course_id") ?? "");
  const teacherId = String(formData.get("teacher_id") ?? "");
  if (!courseId || !teacherId) return;

  await db
    .delete(courseTeachers)
    .where(
      and(
        eq(courseTeachers.course_id, courseId),
        eq(courseTeachers.teacher_id, teacherId),
      ),
    );

  bump(courseId);
}

// ─── CLASS TIMES ─────────────────────────────────────────────────────────────

export async function addClassTimeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize("admin");
  if (!auth.ok) return { error: auth.error };

  const courseId = String(formData.get("course_id") ?? "");
  const day = Number(formData.get("day_of_week"));
  const start = String(formData.get("start_time") ?? "");
  const end = String(formData.get("end_time") ?? "");
  const room = String(formData.get("room") ?? "").trim();

  if (!isUuid(courseId)) return { error: "Missing course id." };
  if (!Number.isInteger(day) || day < 1 || day > 7) {
    return { error: "Pick a day." };
  }
  if (!isTimeInput(start) || !isTimeInput(end)) {
    return { error: "Enter a start and an end time." };
  }
  // Zero-padded 24-hour strings sort in time order.
  if (end <= start) return { error: "The end time must be after the start." };
  if (room.length > ROOM_MAX_LENGTH) {
    return { error: `Room must be ${ROOM_MAX_LENGTH} characters or fewer.` };
  }

  const [course] = await db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.id, courseId))
    .limit(1);
  if (!course) return { error: "Course not found." };

  // Back-to-back classes (one ends as the next starts) do not overlap.
  const overlaps = and(
    eq(classTimes.day_of_week, day),
    lt(classTimes.start_time, end),
    gt(classTimes.end_time, start),
  );

  const [own] = await db
    .select({ start_time: classTimes.start_time, end_time: classTimes.end_time })
    .from(classTimes)
    .where(and(eq(classTimes.course_id, courseId), overlaps))
    .limit(1);
  if (own) {
    return {
      error: `This course already meets on ${weekdayLabel(day)} at ${formatTimeRange(own)}.`,
    };
  }

  // Sharing a room or a teacher with another course can be intended (a joint
  // class, an assistant covering), so it is reported, not refused.
  const teachersHere = db
    .select({ id: courseTeachers.teacher_id })
    .from(courseTeachers)
    .where(eq(courseTeachers.course_id, courseId));
  const coursesSharingTeacher = db
    .select({ id: courseTeachers.course_id })
    .from(courseTeachers)
    .where(inArray(courseTeachers.teacher_id, teachersHere));
  const clashes = await db
    .selectDistinct({ code: courses.code })
    .from(classTimes)
    .innerJoin(courses, eq(courses.id, classTimes.course_id))
    .where(
      and(
        ne(classTimes.course_id, courseId),
        overlaps,
        or(
          inArray(classTimes.course_id, coursesSharingTeacher),
          room ? sql`lower(${classTimes.room}) = lower(${room})` : undefined,
        ),
      ),
    );

  await db.insert(classTimes).values({
    course_id: courseId,
    day_of_week: day,
    start_time: start,
    end_time: end,
    room: room || null,
  });

  bump(courseId);
  const added = `Added ${weekdayLabel(day)} ${start}–${end}.`;
  return {
    success:
      clashes.length > 0
        ? `${added} Note: same teacher or room as ${clashes.map((c) => c.code).join(", ")} at that time.`
        : added,
  };
}

export async function deleteClassTimeAction(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!isUuid(id)) return;

  const [removed] = await db
    .delete(classTimes)
    .where(eq(classTimes.id, id))
    .returning({ course_id: classTimes.course_id });
  if (removed) bump(removed.course_id);
}
