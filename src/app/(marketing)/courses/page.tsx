import Link from "next/link";
import { BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCourseCatalog, getEnrollmentStatuses } from "@/db/queries/courses";
import { getCurrentUserAndProfile } from "@/lib/auth/session";
import { EnrollButton } from "@/components/courses/enroll-button";
import { CourseCard } from "@/components/courses/course-card";
import type { EnrollmentStatus } from "@/types/db";
import { EmptyState } from "@/components/ui/empty-state";
import { siteConfig } from "@/config/site";
import { pageMetadata } from "@/lib/page-metadata";

const COURSE = siteConfig.terminology.course.toLowerCase();
const INTRO = `See what each ${COURSE} covers, who teaches it and when it meets, then ask to join.`;

export const metadata = pageMetadata({
  title: siteConfig.terminology.courses,
  heading: `${siteConfig.terminology.courses} at ${siteConfig.name}`,
  description: INTRO,
  path: "/courses",
});

export default async function PublicCoursesPage() {
  const { user, profile } = await getCurrentUserAndProfile();

  const isStudent = profile?.role === "student";

  const [list, enrollmentMap] = await Promise.all([
    getCourseCatalog(),
    isStudent && user
      ? getEnrollmentStatuses(user.id)
      : Promise.resolve(new Map<string, EnrollmentStatus>()),
  ]);

  const { course, courses } = siteConfig.terminology;

  /** Only students can act on a card; for everyone else the card is the link. */
  function cardAction(courseId: string) {
    if (!isStudent) return undefined;
    const status = enrollmentMap.get(courseId) ?? null;
    if (status === "approved") {
      return (
        <Button
          size="sm"
          variant="outline"
          render={<Link href={`/student/courses/${courseId}`} />}
        >
          Open {course.toLowerCase()}
        </Button>
      );
    }
    return <EnrollButton courseId={courseId} status={status} />;
  }

  return (
    <>
      <header className="bg-sidebar">
        <div className="mx-auto w-full max-w-7xl px-6 py-14 md:py-16">
          <h1 className="text-balance text-4xl font-extrabold tracking-tight md:text-5xl">
            All {courses.toLowerCase()}
          </h1>
          <p className="mt-4 max-w-2xl text-pretty text-lg text-muted-foreground">
            {INTRO}
          </p>
        </div>
      </header>

      <div className="mx-auto w-full max-w-7xl px-6 py-12 md:py-16">
        {list.length === 0 ? (
          <EmptyState
            size="lg"
            icon={BookOpen}
            title={`No ${courses.toLowerCase()} have been published yet. Check back soon.`}
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((c) => (
              <CourseCard
                key={c.id}
                course={c}
                headingLevel="h2"
                action={cardAction(c.id)}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
