import type { MetadataRoute } from "next";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { courses } from "@/db/schema";
import { siteUrl } from "@/lib/page-metadata";

// A new course is listed straight away, and the build needs no database.
export const dynamic = "force-dynamic";

/** Every page a visitor can read without signing in. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const list = await db
    .select({ id: courses.id })
    .from(courses)
    .orderBy(asc(courses.title));
  return [
    { url: base },
    { url: `${base}/courses` },
    ...list.map((c) => ({ url: `${base}/courses/${c.id}` })),
  ];
}
