"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { newsItems } from "@/db/schema";
import { removeFolder, uploadImage, validateImage } from "@/lib/storage";
import { getIdList, setIdList } from "@/lib/site-settings";
import { authorize, requireAdmin } from "@/lib/auth/guards";
import type { ActionState } from "@/lib/actions/state";

function bump() {
  revalidatePath("/admin/news");
  revalidatePath("/admin/content");
  revalidatePath("/", "layout");
}

export async function createNewsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize("admin");
  if (!auth.ok) return { error: auth.error };

  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const publishedOn = String(formData.get("published_on") ?? "").trim();

  if (!title || !body || !publishedOn) {
    return { error: "Title, body, and date are required." };
  }

  const imageValidation = validateImage(formData.get("image"), "news");
  if (imageValidation.kind === "error") return { error: imageValidation.message };

  const [inserted] = await db
    .insert(newsItems)
    .values({ title, body, published_on: publishedOn })
    .returning({ id: newsItems.id });

  if (imageValidation.kind === "ok") {
    const result = await uploadImage(
      "news-images",
      inserted.id,
      imageValidation.file,
      imageValidation.ext,
    );
    if (!result.ok) {
      // Take the item back, or trying again would add it twice.
      await db.delete(newsItems).where(eq(newsItems.id, inserted.id));
      return { error: result.error };
    }
    await db
      .update(newsItems)
      .set({ image_url: result.publicUrl })
      .where(eq(newsItems.id, inserted.id));
  }

  bump();
  return { success: "News item added." };
}

export async function updateNewsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize("admin");
  if (!auth.ok) return { error: auth.error };

  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const publishedOn = String(formData.get("published_on") ?? "").trim();

  if (!id || !title || !body || !publishedOn) {
    return { error: "All fields are required." };
  }

  const imageValidation = validateImage(formData.get("image"), "news");
  if (imageValidation.kind === "error") return { error: imageValidation.message };

  const updated = await db
    .update(newsItems)
    .set({ title, body, published_on: publishedOn })
    .where(eq(newsItems.id, id))
    .returning({ id: newsItems.id });
  if (updated.length === 0) return { error: "News item not found." };

  if (imageValidation.kind === "ok") {
    const result = await uploadImage(
      "news-images",
      id,
      imageValidation.file,
      imageValidation.ext,
    );
    if (!result.ok) return { error: result.error };
    await db
      .update(newsItems)
      .set({ image_url: result.publicUrl })
      .where(eq(newsItems.id, id));
  }

  bump();
  return { success: "News item saved." };
}

export async function deleteNewsAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  // Clean up storage folder for this news item
  await removeFolder("news-images", id).catch(() => {});

  await db.delete(newsItems).where(eq(newsItems.id, id));

  // Remove from featured if present
  const ids = await getIdList("featured_news_ids");
  if (ids.includes(id)) {
    await setIdList(
      "featured_news_ids",
      ids.filter((x) => x !== id),
    );
  }

  bump();
}
