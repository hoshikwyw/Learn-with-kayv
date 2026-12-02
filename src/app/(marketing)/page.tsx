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
import { SectionHeader } from "@/components/marketing/section-header";
import { siteConfig } from "@/config/site";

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
      <section className="relative isolate overflow-hidden">
        {/* Decorative brand glow + faint grid. Colours come from --primary, so
            every theme preset (and dark mode) gets its own version. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-[-12rem] h-[32rem] w-[56rem] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
          <div className="absolute right-[-10rem] top-40 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:56px_56px] opacity-40 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]" />
        </div>

        <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-7 px-6 py-24 text-center md:py-32">
          {hero.badge && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1.5 text-xs font-medium text-primary">
              <Sparkles className="size-3.5" aria-hidden />
              {hero.badge}
            </span>
          )}
          <h1 className="max-w-4xl text-balance text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
            {hero.title}
          </h1>
          <p className="max-w-2xl text-pretty text-base text-muted-foreground md:text-lg">
            {hero.subtitle}
          </p>
          <div className="flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
            {dashboardHref ? (
              <Button
                className="h-11 w-full px-6 text-sm sm:w-auto"
                render={<Link href={dashboardHref} />}
              >
                <LayoutDashboard className="size-4" />
                Go to dashboard
              </Button>
            ) : (
              <Button
                className="h-11 w-full px-6 text-sm sm:w-auto"
                render={<Link href="/login" />}
              >
                Get started
                <ArrowRight className="size-4" />
              </Button>
            )}
            <Button
              variant="outline"
              className="h-11 w-full bg-background/60 px-6 text-sm sm:w-auto"
              render={<Link href="/courses" />}
            >
              <BookOpen className="size-4" />
              Browse {siteConfig.terminology.courses.toLowerCase()}
            </Button>
          </div>
        </div>
      </section>

      {/* About */}
      {aboutItems.length > 0 && (
        <section id="about" className="scroll-mt-20 border-y border-border/60 bg-muted/30">
          <div className="mx-auto w-full max-w-7xl px-6 py-20">
            <SectionHeader
              eyebrow="Why us"
              title={`What makes ${siteConfig.name} different`}
              align="center"
            />
            <div className="grid gap-5 md:grid-cols-3">
              {aboutItems.map((item) => {
                const Icon = ICON_MAP[item.icon] ?? Sparkles;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-xl border border-border/60 bg-card p-6 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-5" aria-hidden />
                    </div>
                    <h3 className="text-lg font-semibold tracking-tight">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Courses */}
      {featuredCourses.length > 0 && (
        <section id="courses" className="mx-auto w-full max-w-7xl scroll-mt-20 px-6 py-20">
          <SectionHeader
            eyebrow={siteConfig.terminology.courses}
            title="Featured courses"
            description="A taste of what we offer."
            action={<ViewAllLink href="/courses" label="All courses" />}
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredCourses.map((c) => (
              <Link
                key={c.id}
                href={`/courses/${c.id}`}
                className="group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Card className="h-full overflow-hidden border-border/60 pt-0 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-lg motion-reduce:transform-none">
                  <CourseCover src={c.image_url} alt={c.title} zoomOnHover />
                  <CardHeader>
                    <Badge variant="secondary" className="w-fit">
                      {c.code}
                    </Badge>
                    <CardTitle className="text-base font-semibold leading-snug group-hover:text-primary">
                      {c.title}
                    </CardTitle>
                  </CardHeader>
                  {c.description && (
                    <CardContent className="line-clamp-3 text-sm text-muted-foreground">
                      {c.description}
                    </CardContent>
                  )}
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
          className="scroll-mt-20 border-y border-border/60 bg-muted/30"
        >
          <div className="mx-auto w-full max-w-7xl px-6 py-20">
            <SectionHeader
              eyebrow="Our team"
              title="Meet the teachers"
              description="The people who run the classroom."
              align="center"
            />
            <div className="flex flex-wrap justify-center gap-5">
              {featuredTeachers.map((t) => (
                <Card
                  key={t.id}
                  className="w-full border-border/60 text-center sm:w-[calc(50%-0.625rem)] md:w-[calc(33.333%-0.84rem)] lg:w-[calc(20%-1rem)]"
                >
                  <CardContent className="flex flex-col items-center gap-3 pt-6">
                    <Avatar className="size-20 ring-4 ring-primary/10">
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
                        <p className="mt-2 line-clamp-4 text-xs leading-relaxed text-muted-foreground">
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
        <section id="news" className="mx-auto w-full max-w-7xl scroll-mt-20 px-6 py-20">
          <SectionHeader
            eyebrow="News"
            title="Latest from campus"
            description="Announcements, events and milestones."
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredNews.map((n) => (
              <Card key={n.id} className="overflow-hidden border-border/60 pt-0">
                {n.image_url ? (
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
                    <Image
                      src={n.image_url}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div aria-hidden className="h-1.5 w-full bg-primary/70" />
                )}
                <CardHeader>
                  <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Calendar className="size-3.5" aria-hidden />
                    <time dateTime={n.published_on}>{formatDate(n.published_on)}</time>
                  </p>
                  <CardTitle className="text-base font-semibold leading-snug">
                    {n.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="line-clamp-4 whitespace-pre-line text-sm text-muted-foreground">
                  {n.body}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Closing call to action — only for visitors who aren't signed in. */}
      {!dashboardHref && (
        <section className="mx-auto w-full max-w-7xl px-6 pb-24 pt-4">
          <div className="relative isolate overflow-hidden rounded-2xl bg-primary px-6 py-14 text-center text-primary-foreground sm:px-12">
            <div
              aria-hidden
              className="absolute -right-16 -top-16 -z-10 size-64 rounded-full bg-primary-foreground/10 blur-2xl"
            />
            <h2 className="text-balance text-2xl font-semibold tracking-tight md:text-3xl">
              Ready to start learning?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-pretty text-primary-foreground/80">
              Sign in with your Google account — students are set up
              automatically on their first visit.
            </p>
            <Button
              variant="secondary"
              className="mt-8 h-11 px-6 text-sm"
              render={<Link href="/login" />}
            >
              Sign in with Google
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </section>
      )}
    </>
  );
}

function ViewAllLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 rounded-md py-1 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {label}
      <ArrowRight className="size-4" aria-hidden />
    </Link>
  );
}

/** Re-orders `rows` to match `ids` (the admin's featured order), dropping misses. */
function inIdOrder<T extends { id: string }>(rows: T[], ids: string[]): T[] {
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids.map((id) => byId.get(id)).filter((x): x is T => Boolean(x));
}
