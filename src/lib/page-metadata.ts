import "server-only";

import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { SHARE_SIZE } from "@/lib/share-image";

/**
 * The site's public address, no trailing slash. On Vercel it falls back to the
 * project's own domain, so links in previews and the sitemap are right even if
 * NEXT_PUBLIC_SITE_URL was never set there.
 */
export function siteUrl(): string {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const unset = siteConfig.url.includes("//localhost");
  const url = unset && vercel ? `https://${vercel}` : siteConfig.url;
  return url.replace(/\/+$/, "");
}

/** The picture for pages without their own. */
export const SITE_IMAGE = {
  url: "/preview.png",
  ...SHARE_SIZE,
  alt: siteConfig.name,
};

/** Title, description and link preview of a public page. */
export function pageMetadata({
  title,
  heading,
  description,
  path,
  image = SITE_IMAGE,
}: {
  /** Browser tab and search results; the site name is added to it. */
  title?: string;
  /** Title on a shared link, where the site's name is shown separately. */
  heading?: string;
  description: string;
  path: string;
  image?: { url: string; width?: number; height?: number; alt: string };
}): Metadata {
  const shared = { title: heading ?? title ?? siteConfig.name, description };
  return {
    // Left out, not undefined, so the layout's default applies.
    ...(title && { title }),
    description,
    alternates: { canonical: path },
    openGraph: {
      ...shared,
      type: "website",
      siteName: siteConfig.name,
      locale: siteConfig.locale.replace("-", "_"),
      url: path,
      images: [image],
    },
    twitter: { ...shared, card: "summary_large_image", images: [image] },
  };
}

/** One paragraph of at most `max` characters, cut at a word. */
export function summarize(text: string, max = 160): string {
  const line = text.replace(/\s+/g, " ").trim();
  if (line.length <= max) return line;
  const cut = line.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6)).trimEnd()}…`;
}
