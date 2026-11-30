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
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { asc, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  aboutItems as aboutItemsTable,
  courses,
  featuredTeachers as featuredTeachersTable,
  newsItems,
} from "@/db/schema";
import { getCurrentUserAndProfile } from "@/lib/auth/session";
import { asHero, asIdList, getSettings } from "@/lib/site-settings";
import { isUuid } from "@/lib/ids";
import { ROLE_HOME } from "@/types/db";
import { formatDate, initials } from "@/lib/format";
import { CourseCover } from "@/components/courses/course-cover";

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

type NewsItem = {
  id: string;
  title: string;
  body: string;
  published_on: string;
  image_url: string | null;
};
type Course = {
  id: string;
  code: string;
  title: string;
  description: string | null;
  image_url: string | null;
};

export default async function LandingPage() {
  // 1 round-trip for ALL three site_settings keys instead of 3 separate calls.
  // The user/profile fetch is cached (deduped with the marketing layout).
  const [sessionData, settings, aboutItems, featuredTeachers] =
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
    ]);

  const hero = asHero(settings.hero);
  // Ignore anything that isn't a uuid so a bad value can't break the query.
  const featuredNewsIds = asIdList(settings.featured_news_ids).filter(isUuid);
  const featuredCourseIds = asIdList(settings.featured_course_ids).filter(isUuid);

  const dashboardHref = sessionData.profile
    ? ROLE_HOME[sessionData.profile.role]
    : null;

  // Fetch the actual featured news + courses preserving id-array order
  const [newsRows, courseRows] = await Promise.all([
    featuredNewsIds.length === 0
      ? Promise.resolve([])
      : db
          .select({
            id: newsItems.id,
            title: newsItems.title,
            body: newsItems.body,
            published_on: newsItems.published_on,
            image_url: newsItems.image_url,
          })
          .from(newsItems)
          .where(inArray(newsItems.id, featuredNewsIds)),
    featuredCourseIds.length === 0
      ? Promise.resolve([])
      : db
          .select({
            id: courses.id,
            code: courses.code,
            title: courses.title,
            description: courses.description,
            image_url: courses.image_url,
          })
          .from(courses)
          .where(inArray(courses.id, featuredCourseIds)),
  ]);
  const featuredNews: NewsItem[] = inIdOrder(newsRows, featuredNewsIds);
  const featuredCourses: Course[] = inIdOrder(courseRows, featuredCourseIds);

  return (
    <>
      {/* Hero */}
      <section className="mx-auto flex w-full max-w-7xl flex-col items-center gap-8 px-6 py-24 text-center md:py-32">
        {hero.badge && (
          <span className="rounded-full border border-border/80 bg-muted/30 px-4 py-1.5 text-xs font-medium text-muted-foreground">
            {hero.badge}
          </span>
        )}
        <h1 className="max-w-3xl text-balance text-4xl font-semibold tracking-tight md:text-6xl">
          {hero.title}
        </h1>
        <p className="max-w-xl text-balance text-base text-muted-foreground md:text-lg">
          {hero.subtitle}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {dashboardHref ? (
            <Button size="lg" render={<Link href={dashboardHref} />}>
              <LayoutDashboard className="size-4" />
              Go to dashboard
            </Button>
          ) : (
            <Button size="lg" render={<Link href="/login" />}>
              Get started <ArrowRight className="ml-1 size-4" />
            </Button>
          )}
        </div>
      </section>

      {/* About */}
      {aboutItems.length > 0 && (
        <section id="about" className="border-y border-border/60 bg-muted/20">
          <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 py-20 md:grid-cols-3">
            {aboutItems.map((item) => {
              const Icon = ICON_MAP[item.icon] ?? Sparkles;
              return (
                <div key={item.id} className="flex flex-col gap-3">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </div>
                  <h3 className="text-lg font-semibold tracking-tight">
                    {item.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">{item.body}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Courses */}
      {featuredCourses.length > 0 && (
        <section id="courses" className="mx-auto w-full max-w-7xl px-6 py-20">
          <div className="mb-10 flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
                Our courses
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                A taste of what we offer.
              </p>
            </div>
            <Link
              href="/courses"
              className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              View all <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {featuredCourses.map((c) => (
              <Link key={c.id} href={`/courses/${c.id}`} className="group">
                <Card className="overflow-hidden border-border/60 pt-0 transition-shadow group-hover:shadow-md">
                  <CourseCover src={c.image_url} alt={c.title} zoomOnHover />
                  <CardHeader>
                    <Badge variant="secondary" className="w-fit">
                      {c.code}
                    </Badge>
                    <CardTitle className="text-base font-semibold leading-snug">
                      {c.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    {c.description ?? "—"}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Teachers */}
      {featuredTeachers.length > 0 && (
        <section
          id="teachers"
          className="border-y border-border/60 bg-muted/20"
        >
          <div className="mx-auto w-full max-w-7xl px-6 py-20">
            <div className="mb-10">
              <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
                Meet the teachers
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                The people who run the classroom.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {featuredTeachers.map((t) => (
                <Card key={t.id} className="border-border/60 text-center">
                  <CardContent className="flex flex-col items-center gap-3 pt-6">
                    <Avatar className="size-20">
                      {t.avatar_url && (
                        <AvatarImage src={t.avatar_url} alt={t.full_name} />
                      )}
                      <AvatarFallback className="text-lg">
                        {initials(t.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{t.full_name}</p>
                      {t.bio && (
                        <p className="mt-2 text-xs text-muted-foreground">
                          {t.bio}
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* News */}
      {featuredNews.length > 0 && (
        <section id="news" className="mx-auto w-full max-w-7xl px-6 py-20">
          <div className="mb-10 flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
                Latest news
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                What&apos;s been happening on campus.
              </p>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {featuredNews.map((n) => (
              <Card key={n.id} className="overflow-hidden border-border/60 pt-0">
                {n.image_url && (
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
                    <Image
                      src={n.image_url}
                      alt={n.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                )}
                <CardHeader>
                  <p className="text-xs font-medium text-muted-foreground">
                    {formatDate(n.published_on)}
                  </p>
                  <CardTitle className="text-base font-semibold leading-snug">
                    {n.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  {n.body}
                </CardContent>
              </Card>
            ))}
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
