"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, courseTeachers, profiles } from "@/db/schema";
import { dbErrorMessage, isUniqueViolation } from "@/db/errors";
import { uploadImage, validateImage } from "@/lib/storage";
import { authorize, requireAdmin } from "@/lib/auth/guards";
import type { ActionState } from "@/lib/actions/state";

const COURSE_MAX_BYTES = 5 * 1024 * 1024;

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

  const validation = validateImage(file, COURSE_MAX_BYTES);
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
