/**
 * Image upload rules — one place, used by BOTH the Server Actions (which
 * enforce them) and the forms (which check before sending, so a too-big file
 * gets a clear message instead of a failed request).
 *
 * Why 4 MB and not more: on Vercel, a Server Action request body is capped at
 * 4.5 MB by the platform. Anything bigger is rejected before our code runs,
 * with an unhelpful error. 4 MiB (4,194,304 bytes) leaves room for the rest
 * of the multipart form. Keep `serverActions.bodySizeLimit` in
 * next.config.ts in step if you change these.
 */

const MB = 1024 * 1024;

export const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** For `<input type="file" accept={IMAGE_ACCEPT}>`. */
export const IMAGE_ACCEPT = IMAGE_MIME_TYPES.join(",");

export const IMAGE_MAX_BYTES = {
  avatar: 2 * MB,
  course: 4 * MB,
  news: 4 * MB,
} as const;

export type ImageKind = keyof typeof IMAGE_MAX_BYTES;

function formatMb(bytes: number) {
  return `${Math.round((bytes / MB) * 10) / 10} MB`;
}

/** "JPG, PNG or WebP · max 4 MB" — the hint under each file input. */
export function imageHint(kind: ImageKind): string {
  return `JPG, PNG or WebP · max ${formatMb(IMAGE_MAX_BYTES[kind])}`;
}

/** Null if the file is acceptable, otherwise a message to show the user. */
export function imageFileError(
  file: { type: string; size: number },
  kind: ImageKind,
): string | null {
  if (!(IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    return "Image must be JPG, PNG or WebP.";
  }
  const max = IMAGE_MAX_BYTES[kind];
  if (file.size > max) {
    return `Image is too large (${formatMb(file.size)}). Max ${formatMb(max)}.`;
  }
  return null;
}
