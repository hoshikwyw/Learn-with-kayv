"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { courses } from "@/db/schema";
import { dbErrorMessage, isUniqueViolation } from "@/db/errors";
import { authorize } from "@/lib/auth/guards";
import type { ActionState } from "@/lib/actions/state";

export async function createCourseAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize("admin");
  if (!auth.ok) return { error: auth.error };

  const title = String(formData.get("title") ?? "").trim();
  const code = String(formData.get("code") ?? "").trim().toUpperCase();

  if (!title || !code) {
    return { error: "Title and code are required." };
  }

  try {
    await db.insert(courses).values({ title, code });
  } catch (err) {
    return {
      error: isUniqueViolation(err)
        ? `Course code "${code}" is already taken.`
        : dbErrorMessage(err),
    };
  }

  revalidatePath("/admin/courses");
  return { success: `Course "${title}" created.` };
}
