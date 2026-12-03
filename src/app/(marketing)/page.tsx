import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  ClipboardList,
  Clock,
  GraduationCap,
  LayoutDashboard,
  Newspaper,
  School,
  Sparkles,
  Star,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { asc, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  aboutItems as aboutItemsTable,
  featuredTeachers as featuredTeachersTable,
  newsItems,
} from "@/db/schema";
import { getCourseCatalog } from "@/db/queries/courses";
import { getCurrentUserAndProfile } from "@/lib/auth/session";
import { asHero, asIdList, getSettings } from "@/lib/site-settings";
import { isUuid } from "@/lib/ids";
import { ROLE_HOME } from "@/types/db";
import { formatDate, initials } from "@/lib/format";
import { BrandArt } from "@/components/courses/course-art";
import { AppPreview } from "@/components/marketing/app-preview";
import { CourseCard } from "@/components/marketing/course-card";
import { SectionHeader } from "@/components/marketing/section-header";
import { ROLE_LABEL, siteConfig } from "@/config/site";

// Icons available to the About-items "icon" field. Keep this list in sync
// with what the admin can pick from (or accept as a string).
const ICON_MAP: Record<string, LucideIcon> = {
  BookOpen,
  Users,
  Newspaper,
  GraduationCap,
  ClipboardList,
  Calendar,
  School,
  Sparkles,
  Star,
  Clock,
};

export default async function LandingPage() {
  // 1 round-trip for ALL three site_settings keys instead of 3 separate calls.
  // The user/profile fetch is cached (deduped with the marketing layout).
  const [sessionData, settings, aboutItems, featuredTeachers, catalog] =
    await Promise.all([
      getCurrentUserAndProfile(),
      getSettings(["hero", "featured_news_ids", "featured_course_ids"]),
      db
        .select({
          id: aboutItemsTable.id,
          icon: aboutItemsTable.icon,
          title: aboutItemsTable.title,
          body: aboutItemsTable.body,
        })
        .from(aboutItemsTable)
        .orderBy(asc(aboutItemsTable.display_order)),
      db
        .select({
          id: featuredTeachersTable.id,
          full_name: featuredTeachersTable.full_name,
          avatar_url: featuredTeachersTable.avatar_url,
          bio: featuredTeachersTable.bio,
        })
        .from(featuredTeachersTable)
        .orderBy(asc(featuredTeachersTable.display_order)),
      getCourseCatalog(),
    ]);

  const hero = asHero(settings.hero);
  // Ignore anything that isn't a uuid so a bad value can't break the query.
  const featuredNewsIds = asIdList(settings.featured_news_ids).filter(isUuid);

  const newsRows =
    featuredNewsIds.length === 0
      ? []
      : await db
          .select({
            id: newsItems.id,
            title: newsItems.title,
            body: newsItems.body,
            published_on: newsItems.published_on,
            image_url: newsItems.image_url,
          })
          .from(newsItems)
          .where(inArray(newsItems.id, featuredNewsIds));
  const featuredNews = inIdOrder(newsRows, featuredNewsIds);

  // Until an admin picks some, show the first few from the catalogue.
  const picked = inIdOrder(catalog, asIdList(settings.featured_course_ids));
  const shownCourses = picked.length > 0 ? picked : catalog.slice(0, 3);

  const dashboardHref = sessionData.profile
    ? ROLE_HOME[sessionData.profile.role]
    : null;
  const coursesWord = siteConfig.terminology.courses.toLowerCase();

  return (
    <>
      {/* Hero */}
      <section className="bg-sidebar">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-6 py-14 md:py-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <div className="min-w-0">
            {hero.badge && (
              <p className="mb-4 font-semibold text-primary">{hero.badge}</p>
            )}
            <h1 className="text-balance break-words text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl xl:text-6xl">
              {hero.title}
            </h1>
            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
              {hero.subtitle}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {dashboardHref ? (
                <Button
                  className="h-12 px-6 text-base"
                  render={<Link href={dashboardHref} />}
                >
                  <LayoutDashboard className="size-4" />
                  Go to dashboard
                </Button>
              ) : (
                <Button
                  className="h-12 px-6 text-base"
                  render={<Link href="/login" />}
                >
                  Get started
                  <ArrowRight className="size-4" />
                </Button>
              )}
              <Button
                variant="outline"
                className="h-12 px-6 text-base"
                render={<Link href="/courses" />}
              >
                Browse {coursesWord}
              </Button>
            </div>
          </div>
          <AppPreview />
        </div>
      </section>

      {/* Courses */}
      {shownCourses.length > 0 && (
        <section
          id="courses"
          className="mx-auto w-full max-w-7xl scroll-mt-16 px-6 py-20 md:py-24"
        >
          <SectionHeader
            title={`Our ${coursesWord}`}
            description="Open one to see who teaches it and when it meets."
            action={
              <Link
                href="/courses"
                className="inline-flex items-center gap-1.5 rounded-md py-2 font-semibold text-primary hover:underline"
              >
                All {coursesWord}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            }
          />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shownCourses.map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </div>
        </section>
      )}

      {/* About */}
      {aboutItems.length > 0 && (
        <section id="about" className="scroll-mt-16 bg-sidebar">
          <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 py-20 md:py-24 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
            <h2 className="text-balance text-3xl font-bold tracking-tight md:text-4xl lg:sticky lg:top-28 lg:self-start">
              What makes{" "}
              {/* Kept whole, so a hyphenated name doesn't split over two lines. */}
              <span className="inline-block">{siteConfig.name}</span> different
            </h2>
            <ul className="divide-y divide-border border-y">
              {aboutItems.map((item) => {
                const Icon = ICON_MAP[item.icon] ?? Sparkles;
                return (
                  <li key={item.id} className="flex gap-5 py-7">
                    <Icon
                      className="mt-0.5 size-6 shrink-0 text-primary"
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <h3 className="text-lg font-semibold">{item.title}</h3>
                      <p className="mt-1.5 max-w-prose leading-relaxed text-muted-foreground">
                        {item.body}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {/* Teachers */}
      {featuredTeachers.length > 0 && (
        <section
          id="teachers"
          className="mx-auto w-full max-w-7xl scroll-mt-16 px-6 py-20 md:py-24"
        >
          <SectionHeader title="Meet the teachers" />
          <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {featuredTeachers.map((t) => (
              <li key={t.id} className="flex items-start gap-4">
                <Avatar className="size-16">
                  {t.avatar_url && <AvatarImage src={t.avatar_url} alt="" />}
                  <AvatarFallback className="bg-primary/10 text-lg font-semibold text-foreground">
                    {initials(t.full_name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 pt-1">
                  <h3 className="break-words text-lg font-semibold">
                    {t.full_name}
                  </h3>
                  {t.bio && (
                    <p className="mt-1 line-clamp-4 text-sm leading-relaxed text-muted-foreground">
                      {t.bio}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* News */}
      {featuredNews.length > 0 && (
        <section id="news" className="scroll-mt-16 border-t border-border/60">
          <div className="mx-auto w-full max-w-7xl px-6 py-20 md:py-24">
            <SectionHeader title="Latest news" />
            <ul className="divide-y divide-border border-y">
              {featuredNews.map((n) => (
                <li
                  key={n.id}
                  className="grid gap-x-8 gap-y-3 py-8 md:grid-cols-[9rem_1fr_16rem]"
                >
                  <time
                    dateTime={n.published_on}
                    className="text-sm text-muted-foreground md:pt-1"
                  >
                    {formatDate(n.published_on)}
                  </time>
                  <div className="min-w-0">
                    <h3 className="text-balance break-words text-xl font-semibold">
                      {n.title}
                    </h3>
                    <p className="mt-2 line-clamp-4 max-w-prose whitespace-pre-line break-words leading-relaxed text-muted-foreground">
                      {n.body}
                    </p>
                  </div>
                  {n.image_url && (
                    <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-muted">
                      <Image
                        src={n.image_url}
                        alt=""
                        fill
                        sizes="(max-width: 768px) 100vw, 16rem"
                        className="object-cover"
                      />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Closing call to action — only for visitors who aren't signed in. */}
      {!dashboardHref && (
        <section className="mx-auto w-full max-w-7xl px-6 py-16 md:py-20">
          <div className="grid overflow-hidden rounded-3xl bg-primary text-primary-foreground dark:bg-primary/15 dark:text-foreground md:grid-cols-[1.4fr_1fr]">
            <div className="px-6 py-12 sm:px-12 md:py-16">
              <h2 className="text-balance text-3xl font-bold tracking-tight md:text-4xl">
                Ready to start learning?
              </h2>
              <p className="mt-3 max-w-md text-pretty text-lg">
                Sign in with Google. Your {ROLE_LABEL.student.toLowerCase()}{" "}
                account is set up on your first visit.
              </p>
              <Button
                variant="secondary"
                className="mt-8 h-12 px-6 text-base"
                render={<Link href="/login" />}
              >
                Sign in with Google
                <ArrowRight className="size-4" />
              </Button>
            </div>
            <div className="relative h-32 md:h-auto">
              <BrandArt columns={6} rows={4} className="absolute inset-0 size-full" />
            </div>
          </div>
        </section>
      )}
    </>
  );
}

/** Re-orders `rows` to match `ids` (the admin's featured order), dropping misses. */
function inIdOrder<T extends { id: string }>(rows: T[], ids: string[]): T[] {
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids.map((id) => byId.get(id)).filter((x): x is T => Boolean(x));
}
