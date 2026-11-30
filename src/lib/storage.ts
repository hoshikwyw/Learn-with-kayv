import "server-only";

import { del, list, put } from "@vercel/blob";

/**
 * Image storage on Vercel Blob (Hobby plan: free, no card).
 *
 * Needs BLOB_READ_WRITE_TOKEN — Vercel dashboard → Storage → Create → Blob,
 * then copy the token into .env.local. Works from any host, not only Vercel.
 *
 * Layout mirrors the old Supabase buckets:  {bucket}/{folder}/image-<random>.<ext>
 *   avatars/{userId}/…   course-images/{courseId}/…   news-images/{newsId}/…
 *
 * Every upload gets a fresh random suffix, so the URL itself changes and no
 * `?v=` cache-busting is needed. Callers must check access BEFORE calling:
 * the token can write anywhere in the store.
 */

export type Bucket = "avatars" | "course-images" | "news-images";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export type UploadResult =
  | { ok: true; publicUrl: string }
  | { ok: false; error: string };

/**
 * Validates the incoming File from a multipart form action.
 * Returns `missing` if no file was provided (i.e. the user didn't pick one).
 */
export function validateImage(
  file: FormDataEntryValue | null,
  maxBytes: number,
):
  | { kind: "missing" }
  | { kind: "ok"; file: File; ext: string }
  | { kind: "error"; message: string } {
  if (!(file instanceof File) || file.size === 0) {
    return { kind: "missing" };
  }
  if (!ALLOWED_MIME.has(file.type)) {
    return { kind: "error", message: "Image must be JPG, PNG or WebP." };
  }
  if (file.size > maxBytes) {
    const mb = Math.floor(maxBytes / (1024 * 1024));
    return { kind: "error", message: `Image is too large. Max ${mb}MB.` };
  }
  return { kind: "ok", file, ext: EXT_BY_MIME[file.type] };
}

function folderPrefix(bucket: Bucket, folder: string) {
  // Guard against "../" or "a/b" sneaking into a path segment.
  if (!/^[A-Za-z0-9_-]+$/.test(folder)) {
    throw new Error(`Invalid storage folder: ${folder}`);
  }
  return `${bucket}/${folder}/`;
}

/** Deletes every blob in `{bucket}/{folder}/`, optionally keeping one URL. */
export async function removeFolder(
  bucket: Bucket,
  folder: string,
  keepUrl?: string,
): Promise<void> {
  const prefix = folderPrefix(bucket, folder);
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, cursor });
    const stale = page.blobs.map((b) => b.url).filter((u) => u !== keepUrl);
    if (stale.length > 0) await del(stale);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
}

/**
 * Uploads an image, then removes the folder's previous images so a row never
 * accumulates orphans. Upload-first: if the upload fails, the old image stays.
 */
export async function uploadImage(
  bucket: Bucket,
  folder: string,
  file: File,
  ext: string,
): Promise<UploadResult> {
  const prefix = folderPrefix(bucket, folder);

  let url: string;
  try {
    const blob = await put(`${prefix}image.${ext}`, file, {
      access: "public",
      contentType: file.type,
      addRandomSuffix: true,
    });
    url = blob.url;
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Upload failed.",
    };
  }

  // Best-effort cleanup — a failure here leaves a stray file, not a broken row.
  try {
    await removeFolder(bucket, folder, url);
  } catch {
    /* ignore */
  }

  return { ok: true, publicUrl: url };
}
