import Link from "next/link";
import { BookOpen } from "lucide-react";
import {
  getCourseCatalog,
  getEnrollmentStatuses,
} from "@/db/queries/courses";
import { requireUser } from "@/lib/auth/guards";
import { EnrollButton } from "@/components/courses/enroll-button";
import { PageHeader } from "@/components/layout/page-header";
import { siteConfig } from "@/config/site";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "Courses" };

export default async function StudentCoursesPage() {
  const { user } = await requireUser();

  const [list, enrollmentMap] = await Promise.all([
    getCourseCatalog(),
    getEnrollmentStatuses(user.id),
  ]);

  return (
    <>
      <PageHeader
        title={siteConfig.terminology.courses}
        description="Browse all available courses and enroll in the ones you want to take."
      />

      <div className="rounded-lg border bg-card">
        {list.length === 0 ? (
          <EmptyState icon={BookOpen} title="No courses available yet." />
        ) : (
          <ul className="divide-y divide-border">
            {list.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <BookOpen className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        {c.code}
                      </span>
                      <Link
                        href={
                          enrollmentMap.get(c.id) === "approved"
                            ? `/student/courses/${c.id}`
                            : `/courses/${c.id}`
                        }
                        className="truncate font-medium hover:underline"
                      >
                        {c.title}
                      </Link>
                    </div>
                    {c.teacherName && (
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {c.teacherName}
                      </p>
                    )}
                    {c.description && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                        {c.description}
                      </p>
                    )}
                  </div>
                </div>

                <EnrollButton
                  courseId={c.id}
                  status={enrollmentMap.get(c.id) ?? null}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
