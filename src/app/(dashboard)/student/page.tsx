import Link from "next/link";
import { BookOpen, Clock, GraduationCap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { CourseTile } from "@/components/courses/course-tile";
import { SectionCard } from "@/components/dashboard/section-card";
import { StatCard } from "@/components/dashboard/stat-card";
import { PageHeader } from "@/components/layout/page-header";
import { TodayClasses } from "@/components/timetable/today-classes";
import { siteConfig } from "@/config/site";
import { getStudentCourses, getStudentGradeSummary } from "@/db/queries/dashboard";
import { getStudentWeek } from "@/db/queries/timetable";
import { requireUser } from "@/lib/auth/guards";
import { formatDate, greeting, plural } from "@/lib/format";

export const metadata = { title: "Student dashboard" };

const LATEST_GRADES = 5;
const courses = siteConfig.terminology.courses.toLowerCase();
const lesson = siteConfig.terminology.lesson.toLowerCase();
const lessons = siteConfig.terminology.lessons.toLowerCase();

export default async function StudentOverviewPage() {
  const { user, profile } = await requireUser();

  const [myCourses, gradeSummary, week] = await Promise.all([
    getStudentCourses(user.id),
    getStudentGradeSummary(user.id, LATEST_GRADES),
    getStudentWeek(user.id),
  ]);
  const approved = myCourses.filter((c) => c.status === "approved").length;
  const pending = myCourses.length - approved;

  return (
    <>
      <PageHeader title={greeting(profile)} description="Your school, at a glance." />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label={`My ${courses}`}
          value={approved}
          icon={BookOpen}
          href="/student/courses"
        />
        <StatCard
          label="Pending requests"
          value={pending}
          hint={pending > 0 ? "Waiting for an admin" : undefined}
          icon={Clock}
          href="/student/courses"
          tone={pending > 0 ? "warning" : "default"}
        />
        <StatCard
          label="Average grade"
          value={
            gradeSummary.average === null
              ? "—"
              : Math.round(gradeSummary.average * 10) / 10
          }
          hint={
            gradeSummary.count > 0
              ? `From ${plural(gradeSummary.count, "grade", "grades")}, out of 100`
              : "No grades yet"
          }
          icon={GraduationCap}
          href="/student/grades"
        />
      </div>

      {week.length > 0 && (
        <SectionCard
          title="Today's classes"
          href="/student/timetable"
          linkLabel="Full week"
        >
          <TodayClasses classes={week} courseHref="/student/courses/" />
        </SectionCard>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <SectionCard
          title={`My ${courses}`}
          href="/student/courses"
          linkLabel={`Browse ${courses}`}
        >
          {myCourses.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title={`You haven't joined any ${courses} yet.`}
              className="py-12"
              action={
                <Button size="lg" render={<Link href="/student/courses" />}>
                  Find {courses}
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-border">
              {myCourses.map((c) => (
                <li key={c.id}>
                  <Link
                    href={
                      c.status === "approved"
                        ? `/student/courses/${c.id}`
                        : `/courses/${c.id}`
                    }
                    className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <CourseTile code={c.code} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{c.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {[
                          c.code,
                          c.teacherName,
                          c.status === "approved" &&
                            c.lessonsTotal &&
                            `${c.lessonsDone ?? 0} of ${plural(c.lessonsTotal, lesson, lessons)} done`,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <Badge variant={c.status === "approved" ? "success" : "warning"}>
                      {c.status === "approved" ? "Enrolled" : "Pending"}
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Latest grades" href="/student/grades" linkLabel="All grades">
          {gradeSummary.latest.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="Your grades will appear here once a teacher records them."
              className="py-12"
            />
          ) : (
            <ul className="divide-y divide-border">
              {gradeSummary.latest.map((g) => (
                <li
                  key={g.id}
                  className="flex items-center gap-4 px-5 py-3.5"
                >
                  <CourseTile code={g.code} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{g.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[g.label, g.code, formatDate(g.created_at)]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <span className="text-lg font-semibold tabular-nums">{g.score}</span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </>
  );
}
