import Link from "next/link";
import { BookOpen, ClipboardList, FileText, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { CourseCover } from "@/components/courses/course-cover";
import { SectionCard } from "@/components/dashboard/section-card";
import { StatCard } from "@/components/dashboard/stat-card";
import { PageHeader } from "@/components/layout/page-header";
import { TodayClasses } from "@/components/timetable/today-classes";
import { siteConfig } from "@/config/site";
import { getTeacherCourses, getTeacherTotals } from "@/db/queries/dashboard";
import { getTeacherWeek } from "@/db/queries/timetable";
import { requireUser } from "@/lib/auth/guards";
import { greeting, plural } from "@/lib/format";

export const metadata = { title: "Teacher dashboard" };

const { course, courses, lesson, lessons } = siteConfig.terminology;

export default async function TeacherOverviewPage() {
  const { user, profile } = await requireUser();

  const [items, totals, week] = await Promise.all([
    getTeacherCourses(user.id),
    getTeacherTotals(user.id),
    getTeacherWeek(user.id),
  ]);

  return (
    <>
      <PageHeader
        title={greeting(profile)}
        description="Your classes, at a glance."
        action={
          items.length > 0 && (
            <Button size="lg" render={<Link href="/teacher/grades" />}>
              <ClipboardList className="size-4" />
              Add grade
            </Button>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={`My ${courses.toLowerCase()}`} value={items.length} icon={BookOpen} />
        <StatCard label="Students" value={totals.students} icon={Users} />
        <StatCard
          label="Grades recorded"
          value={totals.grades}
          icon={ClipboardList}
          href="/teacher/grades"
        />
      </div>

      {week.length > 0 && (
        <SectionCard
          title="Today's classes"
          href="/teacher/timetable"
          linkLabel="Full week"
        >
          <TodayClasses classes={week} courseHref="/teacher/courses/" />
        </SectionCard>
      )}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight">My {courses.toLowerCase()}</h2>

        {items.length === 0 ? (
          <Card>
            <EmptyState
              icon={BookOpen}
              title={`No ${courses.toLowerCase()} yet`}
              description={`They appear here once an admin assigns you to a ${course.toLowerCase()}.`}
            />
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((c) => (
              <Link
                key={c.id}
                href={`/teacher/courses/${c.id}`}
                className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Card className="h-full pt-0 transition-shadow group-hover:surface-lift">
                  <CourseCover src={c.image_url} code={c.code} alt="" zoomOnHover />
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="secondary">{c.code}</Badge>
                      <Badge variant={c.role === "main" ? "default" : "outline"}>
                        {c.role === "main" ? "Main teacher" : "Assistant"}
                      </Badge>
                    </div>
                    <CardTitle className="mt-1 font-semibold group-hover:text-primary">
                      {c.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1 text-muted-foreground">
                    <p className="line-clamp-2">
                      {c.description?.trim() || "No description yet."}
                    </p>
                  </CardContent>
                  <CardFooter className="gap-5 py-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Users className="size-3.5" aria-hidden />
                      {plural(c.students ?? 0, "student", "students")}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <FileText className="size-3.5" aria-hidden />
                      {plural(c.lessons ?? 0, lesson.toLowerCase(), lessons.toLowerCase())}
                    </span>
                  </CardFooter>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
