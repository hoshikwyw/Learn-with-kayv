import Link from "next/link";
import { BookOpen, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getCourseCatalog,
  getEnrollmentStatuses,
} from "@/db/queries/courses";
import { getCurrentUserAndProfile } from "@/lib/auth/session";
import { EnrollButton } from "@/components/courses/enroll-button";
import type { EnrollmentStatus } from "@/types/db";
import { EmptyState } from "@/components/ui/empty-state";
import { siteConfig } from "@/config/site";
import { CourseCover } from "@/components/courses/course-cover";

export const metadata = { title: "Courses" };

export default async function PublicCoursesPage() {
  const { user, profile } = await getCurrentUserAndProfile();

  const isStudent = profile?.role === "student";

  const [list, enrollmentMap] = await Promise.all([
    getCourseCatalog(),
    isStudent && user
      ? getEnrollmentStatuses(user.id)
      : Promise.resolve(new Map<string, EnrollmentStatus>()),
  ]);

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-16">
      {/* Header */}
      <div className="mb-10 max-w-2xl">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
          Catalogue
        </p>
        <h1 className="text-balance text-3xl font-bold tracking-tight md:text-4xl">
          All {siteConfig.terminology.courses.toLowerCase()}
        </h1>
        <p className="mt-2 text-pretty text-muted-foreground">
          Browse everything on offer and enroll in the courses you want to take.
          {list.length > 0 && (
            <span className="text-foreground/70"> {list.length} available.</span>
          )}
        </p>
      </div>

      {list.length === 0 ? (
        <EmptyState
          size="lg"
          icon={BookOpen}
          title="No courses have been published yet. Check back soon."
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => (
            <Card
              key={c.id}
              className="group flex flex-col overflow-hidden border-border/60 pt-0 transition-shadow hover:surface-lift"
            >
              {/* Image */}
              {/* Same link as the title below, so keep it out of the tab order. */}
              <Link
                href={`/courses/${c.id}`}
                className="block shrink-0"
                tabIndex={-1}
                aria-hidden
              >
                <CourseCover
                  src={c.image_url}
                  code={c.code}
                  alt={c.title}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  zoomOnHover
                />
              </Link>

              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary" className="w-fit shrink-0">
                    {c.code}
                  </Badge>
                </div>
                <Link href={`/courses/${c.id}`}>
                  <CardTitle className="line-clamp-2 text-base font-semibold leading-snug hover:underline">
                    {c.title}
                  </CardTitle>
                </Link>
                {c.teacherName && (
                  <p className="text-xs text-muted-foreground">
                    {c.teacherName}
                  </p>
                )}
              </CardHeader>

              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                {c.description && (
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {c.description}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <Link
                    href={`/courses/${c.id}`}
                    className="flex items-center gap-1 py-2 text-xs text-muted-foreground hover:text-foreground"
                    aria-label={`View details: ${c.title}`}
                  >
                    View details
                    <ChevronRight className="size-3" />
                  </Link>
                  <EnrollButton
                    courseId={c.id}
                    status={enrollmentMap.get(c.id) ?? null}
                    isStudent={isStudent}
                    redirectPath={`/courses/${c.id}`}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
