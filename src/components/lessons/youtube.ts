const ID = /^[a-zA-Z0-9_-]{6,}$/;

/** The pasted text as an http(s) URL, or null. Never returns `javascript:` etc. */
export function parseHttpUrl(value: string | null | undefined): URL | null {
  const text = value?.trim();
  if (!text) return null;
  try {
    // People paste "youtube.com/…" and "youtu.be/…" without the scheme.
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
    const isWeb = url.protocol === "https:" || url.protocol === "http:";
    return isWeb && url.hostname.includes(".") ? url : null;
  } catch {
    return null;
  }
}

/**
 * Convert any YouTube URL the user pastes into an embed URL: watch links
 * (with `v` anywhere in the query), youtu.be, shorts, live and embed.
 * Returns null if the URL doesn't match a known YouTube format.
 */
export function getYouTubeEmbedUrl(
  value: string | null | undefined,
): string | null {
  const url = parseHttpUrl(value);
  if (!url) return null;

  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const [first, second] = url.pathname.split("/").filter(Boolean);

  let id: string | null | undefined;
  if (host === "youtu.be") id = first;
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = ["embed", "v", "shorts", "live"].includes(first ?? "")
      ? second
      : url.searchParams.get("v");
  }

  return id && ID.test(id) ? `https://www.youtube.com/embed/${id}` : null;
}
