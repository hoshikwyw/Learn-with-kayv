import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  aboutItems as aboutItemsTable,
  courses,
  featuredTeachers as featuredTeachersTable,
  newsItems,
  profiles,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { asHero, asIdList, getSettings } from "@/lib/site-settings";
import { ContentTabs } from "./content-tabs";
import type { NewsItem } from "./news-tab";
import type { Course } from "./courses-tab";
import { PageHeader } from "@/components/layout/page-header";

export const metadata = { title: "Marketing content" };

export default async function AdminContentPage() {
  await requireAdmin();

  // All data in parallel
  const [settings, aboutItems, newsAll, coursesAll, featuredTeachersList, teachers] =
    await Promise.all([
      getSettings(["hero", "featured_news_ids", "featured_course_ids"]),
      db
        .select({
          id: aboutItemsTable.id,
          icon: aboutItemsTable.icon,
          title: aboutItemsTable.title,
          body: aboutItemsTable.body,
          display_order: aboutItemsTable.display_order,
        })
        .from(aboutItemsTable)
        .orderBy(asc(aboutItemsTable.display_order)),
      db
        .select({
          id: newsItems.id,
          title: newsItems.title,
          body: newsItems.body,
          published_on: newsItems.published_on,
        })
        .from(newsItems)
        .orderBy(desc(newsItems.published_on)),
      db
        .select({
          id: courses.id,
          code: courses.code,
          title: courses.title,
          description: courses.description,
        })
        .from(courses)
        .orderBy(desc(courses.created_at)),
      db
        .select({
          id: featuredTeachersTable.id,
          profile_id: featuredTeachersTable.profile_id,
          display_order: featuredTeachersTable.display_order,
          full_name: featuredTeachersTable.full_name,
          avatar_url: featuredTeachersTable.avatar_url,
          bio: featuredTeachersTable.bio,
        })
        .from(featuredTeachersTable)
        .orderBy(asc(featuredTeachersTable.display_order)),
      db
        .select({
          id: profiles.id,
          full_name: profiles.full_name,
          email: profiles.email,
          avatar_url: profiles.avatar_url,
        })
        .from(profiles)
        .where(eq(profiles.role, "teacher"))
        .orderBy(asc(profiles.full_name)),
    ]);

  const hero = asHero(settings.hero);
  const featuredNewsIdsArr = asIdList(settings.featured_news_ids);
  const featuredCourseIdsArr = asIdList(settings.featured_course_ids);

  // Preserve order of featured arrays
  const newsById = new Map(newsAll.map((n) => [n.id, n]));
  const featuredNews = featuredNewsIdsArr
    .map((id) => newsById.get(id))
    .filter((x): x is NewsItem => Boolean(x));
  const availableNews = newsAll.filter((n) => !featuredNewsIdsArr.includes(n.id));

  const coursesById = new Map(coursesAll.map((c) => [c.id, c]));
  const featuredCourses = featuredCourseIdsArr
    .map((id) => coursesById.get(id))
    .filter((x): x is Course => Boolean(x));
  const availableCourses = coursesAll.filter((c) => !featuredCourseIdsArr.includes(c.id));

  const featuredTeacherProfileIds = new Set(
    featuredTeachersList.map((t) => t.profile_id),
  );
  const availableTeachersFiltered = teachers.filter(
    (t) => !featuredTeacherProfileIds.has(t.id),
  );

  return (
    <>
      <PageHeader
        title="Marketing content"
        description="Manage what shows on the public landing page."
      />

      <ContentTabs
        hero={hero}
        aboutItems={aboutItems}
        featuredNews={featuredNews}
        availableNews={availableNews}
        featuredCourses={featuredCourses}
        availableCourses={availableCourses}
        featuredTeachers={featuredTeachersList}
        availableTeachers={availableTeachersFiltered}
      />
    </>
  );
}
