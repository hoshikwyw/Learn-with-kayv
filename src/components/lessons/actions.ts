"use server";

import { revalidatePath } from "next/cache";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { lessons } from "@/db/schema";
import { authorizeCourseStaff, requireCourseStaff } from "@/lib/auth/guards";
import { moveStep, parseDirection } from "@/lib/reorder";
import type { ActionState } from "@/lib/actions/state";

/**
 * Lessons can be written by admins and by teachers ASSIGNED to the course.
 * For actions on an existing lesson the course is read from the lesson row,
 * never trusted from the form, so a teacher cannot edit another course's
 * lesson by posting a different `course_id`.
 */

function bump(courseId: string) {
  revalidatePath(`/admin/courses/${courseId}`);
  revalidatePath(`/teacher/courses/${courseId}`);
  revalidatePath(`/student/courses/${courseId}`);
}

async function lessonCourseId(lessonId: string): Promise<string | null> {
  const [row] = await db
    .select({ course_id: lessons.course_id })
    .from(lessons)
    .where(eq(lessons.id, lessonId))
    .limit(1);
  return row?.course_id ?? null;
}

function validate(title: string, body: string): string | null {
  if (title.length > 200) return "Title must be 200 characters or fewer.";
  if (body.length > 10000) return "Body must be 10,000 characters or fewer.";
  return null;
}

export async function createLessonAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const courseId = String(formData.get("course_id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const videoUrl = String(formData.get("video_url") ?? "").trim();

  if (!courseId || !title) return { error: "Title is required." };

  const auth = await authorizeCourseStaff(courseId);
  if (!auth.ok) return { error: auth.error };

  const invalid = validate(title, body);
  if (invalid) return { error: invalid };

  const [maxRow] = await db
    .select({ display_order: lessons.display_order })
    .from(lessons)
    .where(eq(lessons.course_id, courseId))
    .orderBy(desc(lessons.display_order))
    .limit(1);
  const nextOrder = (maxRow?.display_order ?? -1) + 1;

  await db.insert(lessons).values({
    course_id: courseId,
    title,
    body,
    video_url: videoUrl || null,
    display_order: nextOrder,
  });

  bump(courseId);
  return { success: "Lesson added." };
}

export async function updateLessonAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const videoUrl = String(formData.get("video_url") ?? "").trim();

  if (!id || !title) return { error: "Title is required." };

  const courseId = await lessonCourseId(id);
  if (!courseId) return { error: "Lesson not found." };

  const auth = await authorizeCourseStaff(courseId);
  if (!auth.ok) return { error: auth.error };

  const invalid = validate(title, body);
  if (invalid) return { error: invalid };

  await db
    .update(lessons)
    .set({ title, body, video_url: videoUrl || null })
    .where(eq(lessons.id, id));

  bump(courseId);
  return { success: "Lesson saved." };
}

export async function deleteLessonAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const courseId = await lessonCourseId(id);
  if (!courseId) return;
  await requireCourseStaff(courseId);

  await db.delete(lessons).where(eq(lessons.id, id));
  bump(courseId);
}

export async function moveLessonAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const direction = parseDirection(formData.get("direction"));
  if (!id || !direction) return;

  const courseId = await lessonCourseId(id);
  if (!courseId) return;
  await requireCourseStaff(courseId);

  await db.transaction(async (tx) => {
    const rows = await tx
      .select({ id: lessons.id, display_order: lessons.display_order })
      .from(lessons)
      .where(eq(lessons.course_id, courseId))
      .orderBy(asc(lessons.display_order), asc(lessons.created_at));

    const next = moveStep(rows, id, direction, (r) => r.id);
    if (!next) return;
    for (const [order, row] of next.entries()) {
      if (row.display_order !== order) {
        await tx
          .update(lessons)
          .set({ display_order: order })
          .where(eq(lessons.id, row.id));
      }
    }
  });

  bump(courseId);
}
