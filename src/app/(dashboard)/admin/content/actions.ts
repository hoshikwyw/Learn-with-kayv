"use server";

import { revalidatePath } from "next/cache";
import { asc, count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { aboutItems, featuredTeachers, profiles } from "@/db/schema";
import { dbErrorMessage, isUniqueViolation } from "@/db/errors";
import { authorize, requireAdmin } from "@/lib/auth/guards";
import { moveStep, parseDirection } from "@/lib/reorder";
import {
  getIdList,
  setIdList,
  setSetting,
  type IdListKey,
} from "@/lib/site-settings";
import type { ActionState } from "@/lib/actions/state";

function bumpMarketing() {
  revalidatePath("/", "layout"); // marketing page reads multiple tables; nuke layout cache
  revalidatePath("/admin/content");
}

// ─── HERO ────────────────────────────────────────────────────────────────────

export async function updateHeroAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize("admin");
  if (!auth.ok) return { error: auth.error };

  const badge = String(formData.get("badge") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const subtitle = String(formData.get("subtitle") ?? "").trim();

  if (!title || !subtitle) {
    return { error: "Title and subtitle are required." };
  }

  await setSetting("hero", { badge, title, subtitle });

  bumpMarketing();
  return { success: "Hero saved." };
}

// ─── ABOUT ITEMS ─────────────────────────────────────────────────────────────

export async function createAboutItemAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize("admin");
  if (!auth.ok) return { error: auth.error };

  const icon = String(formData.get("icon") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();

  if (!icon || !title || !body) {
    return { error: "Icon, title and body are required." };
  }

  // Append to the end
  const [maxRow] = await db
    .select({ display_order: aboutItems.display_order })
    .from(aboutItems)
    .orderBy(desc(aboutItems.display_order))
    .limit(1);
  const nextOrder = (maxRow?.display_order ?? -1) + 1;

  await db
    .insert(aboutItems)
    .values({ icon, title, body, display_order: nextOrder });

  bumpMarketing();
  return { success: "About item added." };
}

export async function updateAboutItemAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize("admin");
  if (!auth.ok) return { error: auth.error };

  const id = String(formData.get("id") ?? "");
  const icon = String(formData.get("icon") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();

  if (!id || !icon || !title || !body) return { error: "Missing fields." };

  await db
    .update(aboutItems)
    .set({ icon, title, body })
    .where(eq(aboutItems.id, id));

  bumpMarketing();
  return { success: "About item saved." };
}

export async function deleteAboutItemAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db.delete(aboutItems).where(eq(aboutItems.id, id));
  bumpMarketing();
}

export async function moveAboutItemAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const direction = parseDirection(formData.get("direction"));
  if (!id || !direction) return;

  await db.transaction(async (tx) => {
    const rows = await tx
      .select({ id: aboutItems.id, display_order: aboutItems.display_order })
      .from(aboutItems)
      .orderBy(asc(aboutItems.display_order), asc(aboutItems.created_at));
    const next = moveStep(rows, id, direction, (r) => r.id);
    if (!next) return;
    for (const [order, row] of next.entries()) {
      if (row.display_order !== order) {
        await tx
          .update(aboutItems)
          .set({ display_order: order })
          .where(eq(aboutItems.id, row.id));
      }
    }
  });
  bumpMarketing();
}

// ─── FEATURED NEWS / COURSES (ID arrays in site_settings) ────────────────────

async function saveFeatured(key: IdListKey, ids: string[]): Promise<ActionState> {
  await setIdList(key, ids);
  bumpMarketing();
  return { success: "Saved." };
}

async function addFeatured(
  key: IdListKey,
  formData: FormData,
  max: number,
  label: string,
): Promise<ActionState> {
  const auth = await authorize("admin");
  if (!auth.ok) return { error: auth.error };

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing id." };
  const ids = await getIdList(key);
  if (ids.includes(id)) return { error: "Already featured." };
  if (ids.length >= max) return { error: `Maximum of ${max} featured ${label}.` };
  return saveFeatured(key, [...ids, id]);
}

async function removeFeatured(key: IdListKey, formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const ids = await getIdList(key);
  await saveFeatured(key, ids.filter((x) => x !== id));
}

async function moveFeatured(key: IdListKey, formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const direction = parseDirection(formData.get("direction"));
  if (!id || !direction) return;
  const next = moveStep(await getIdList(key), id, direction, (x) => x);
  if (next) await saveFeatured(key, next);
}

export async function addFeaturedNewsAction(formData: FormData): Promise<ActionState> {
  return addFeatured("featured_news_ids", formData, 5, "news items");
}

export async function removeFeaturedNewsAction(formData: FormData) {
  await removeFeatured("featured_news_ids", formData);
}

export async function moveFeaturedNewsAction(formData: FormData) {
  await moveFeatured("featured_news_ids", formData);
}

export async function addFeaturedCourseAction(formData: FormData): Promise<ActionState> {
  return addFeatured("featured_course_ids", formData, 3, "courses");
}

export async function removeFeaturedCourseAction(formData: FormData) {
  await removeFeatured("featured_course_ids", formData);
}

export async function moveFeaturedCourseAction(formData: FormData) {
  await moveFeatured("featured_course_ids", formData);
}

// ─── FEATURED TEACHERS (snapshot rows) ───────────────────────────────────────

export async function addFeaturedTeacherAction(formData: FormData): Promise<ActionState> {
  const auth = await authorize("admin");
  if (!auth.ok) return { error: auth.error };

  const profileId = String(formData.get("profile_id") ?? "");
  if (!profileId) return { error: "Missing profile id." };

  const [{ total }] = await db.select({ total: count() }).from(featuredTeachers);
  if (total >= 5) return { error: "Maximum of 5 featured teachers." };

  const [profile] = await db
    .select({
      full_name: profiles.full_name,
      avatar_url: profiles.avatar_url,
      role: profiles.role,
    })
    .from(profiles)
    .where(eq(profiles.id, profileId))
    .limit(1);

  if (!profile || profile.role !== "teacher") {
    return { error: "Profile is not a teacher." };
  }

  try {
    await db.insert(featuredTeachers).values({
      profile_id: profileId,
      display_order: total,
      full_name: profile.full_name ?? "",
      avatar_url: profile.avatar_url,
      bio: "",
    });
  } catch (err) {
    // `profile_id` is UNIQUE, so this also covers two admins racing.
    return {
      error: isUniqueViolation(err)
        ? "Teacher is already featured."
        : dbErrorMessage(err),
    };
  }

  bumpMarketing();
  return { success: "Teacher featured." };
}

export async function updateFeaturedTeacherAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize("admin");
  if (!auth.ok) return { error: auth.error };

  const id = String(formData.get("id") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();

  if (!id || !fullName) {
    return { error: "Name is required." };
  }

  await db
    .update(featuredTeachers)
    .set({ full_name: fullName, bio })
    .where(eq(featuredTeachers.id, id));

  bumpMarketing();
  return { success: "Teacher saved." };
}

export async function removeFeaturedTeacherAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db.delete(featuredTeachers).where(eq(featuredTeachers.id, id));
  bumpMarketing();
}

export async function moveFeaturedTeacherAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const direction = parseDirection(formData.get("direction"));
  if (!id || !direction) return;

  await db.transaction(async (tx) => {
    const rows = await tx
      .select({
        id: featuredTeachers.id,
        display_order: featuredTeachers.display_order,
      })
      .from(featuredTeachers)
      .orderBy(asc(featuredTeachers.display_order), asc(featuredTeachers.created_at));
    const next = moveStep(rows, id, direction, (r) => r.id);
    if (!next) return;
    for (const [order, row] of next.entries()) {
      if (row.display_order !== order) {
        await tx
          .update(featuredTeachers)
          .set({ display_order: order })
          .where(eq(featuredTeachers.id, row.id));
      }
    }
  });
  bumpMarketing();
}

export async function syncFeaturedTeacherFromProfileAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const [profile] = await db
    .select({ full_name: profiles.full_name, avatar_url: profiles.avatar_url })
    .from(featuredTeachers)
    .innerJoin(profiles, eq(profiles.id, featuredTeachers.profile_id))
    .where(eq(featuredTeachers.id, id))
    .limit(1);
  if (!profile) return;

  await db
    .update(featuredTeachers)
    .set({ full_name: profile.full_name ?? "", avatar_url: profile.avatar_url })
    .where(eq(featuredTeachers.id, id));

  bumpMarketing();
}
