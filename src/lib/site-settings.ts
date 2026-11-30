import "server-only";

import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { HERO_DEFAULT, type Hero } from "@/config/site";

/**
 * `site_settings` is a key → JSON store for marketing singletons:
 *
 *   hero                  { badge, title, subtitle }
 *   featured_news_ids     string[]  (ordered, max 5)
 *   featured_course_ids   string[]  (ordered, max 3)
 *
 * No auth here: callers check `authorize("admin")` before writing.
 */

export type SettingKey = "hero" | "featured_news_ids" | "featured_course_ids";
export type IdListKey = Exclude<SettingKey, "hero">;

/** The stored hero, or HERO_DEFAULT when the row is missing or malformed. */
export function asHero(value: unknown): Hero {
  if (value && typeof value === "object") {
    const v = value as Record<string, unknown>;
    if (typeof v.title === "string" && typeof v.subtitle === "string") {
      return {
        badge: typeof v.badge === "string" ? v.badge : "",
        title: v.title,
        subtitle: v.subtitle,
      };
    }
  }
  return HERO_DEFAULT;
}

export async function getSettings(
  keys: SettingKey[],
): Promise<Partial<Record<SettingKey, unknown>>> {
  if (keys.length === 0) return {};
  const rows = await db
    .select({ key: siteSettings.key, value: siteSettings.value })
    .from(siteSettings)
    .where(inArray(siteSettings.key, keys));
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function getSetting(key: SettingKey): Promise<unknown> {
  const [row] = await db
    .select({ value: siteSettings.value })
    .from(siteSettings)
    .where(eq(siteSettings.key, key))
    .limit(1);
  return row?.value ?? null;
}

export async function setSetting(key: SettingKey, value: unknown): Promise<void> {
  await db
    .insert(siteSettings)
    .values({ key, value })
    .onConflictDoUpdate({ target: siteSettings.key, set: { value } });
}

/** Coerces a stored value to a string[], tolerating null / bad JSON shapes. */
export function asIdList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string")
    : [];
}

export async function getIdList(key: IdListKey): Promise<string[]> {
  return asIdList(await getSetting(key));
}

export async function setIdList(key: IdListKey, ids: string[]): Promise<void> {
  await setSetting(key, ids);
}
