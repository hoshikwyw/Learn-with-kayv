import "server-only";

import { del, list, put } from "@vercel/blob";
import {
  IMAGE_MIME_TYPES,
  imageFileError,
  type ImageKind,
} from "@/config/uploads";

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

const EXT_BY_MIME: Record<(typeof IMAGE_MIME_TYPES)[number], string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export type UploadResult =
  | { ok: true; publicUrl: string }
  | { ok: false; error: string };

/**
 * Validates the incoming File from a multipart form action against the
 * shared rules in `src/config/uploads.ts` (the forms check the same rules
 * before sending). Returns `missing` if the user didn't pick a file.
 */
export function validateImage(
  file: FormDataEntryValue | null,
  kind: ImageKind,
):
  | { kind: "missing" }
  | { kind: "ok"; file: File; ext: string }
  | { kind: "error"; message: string } {
  if (!(file instanceof File) || file.size === 0) {
    return { kind: "missing" };
  }
  const error = imageFileError(file, kind);
  if (error) return { kind: "error", message: error };
  return {
    kind: "ok",
    file,
    ext: EXT_BY_MIME[file.type as keyof typeof EXT_BY_MIME],
  };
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
