import { cache } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ChevronRight, FileText, PlayCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { EnrollButton } from "@/components/courses/enroll-button";
import { PageHeader } from "@/components/layout/page-header";
import { LessonProgress } from "@/components/lessons/lesson-progress";
import { ClassTimeList } from "@/components/timetable/class-time-list";
import { siteConfig } from "@/config/site";
import {
  getApprovedCourse,
  getCourseTeachers,
  getLessonOutline,
} from "@/db/queries/courses";
import { getCourseClassTimes } from "@/db/queries/timetable";
import { requireUser } from "@/lib/auth/guards";
import { initials } from "@/lib/format";
import { isUuid } from "@/lib/ids";
import { cn } from "@/lib/utils";

const { courses, lessons: LESSONS } = siteConfig.terminology;

/** Deduped across generateMetadata and the page within one request. */
const getCourse = cache(async (id: string) => {
  const { user } = await requireUser();
  return isUuid(id) ? getApprovedCourse(user.id, id) : null;
});

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const course = await getCourse((await params).id);
  return { title: course?.title ?? siteConfig.terminology.course };
}

export default async function StudentCoursePage({ params }: Props) {
  const { id } = await params;
  const course = await getCourse(id);
  // Not approved (yet): the public page shows their status and how to enroll.
  if (!course) redirect(isUuid(id) ? `/courses/${id}` : "/student/courses");

  const { user } = await requireUser();
  const [lessons, teachers, times] = await Promise.all([
    getLessonOutline(id, user.id),
    getCourseTeachers(id),
    getCourseClassTimes(id),
  ]);
  const done = lessons.filter((l) => l.done).length;
  // The first unfinished lesson, or back to the start when all are done.
  const resume = lessons.find((l) => !l.done) ?? lessons[0];
  const resumeLabel =
    done === 0 ? "Start" : done < lessons.length ? "Continue" : "Review";
  const hasAside = teachers.length > 0 || times.length > 0;

  return (
    <>
      <div>
        <Button variant="ghost" size="sm" render={<Link href="/student/courses" />}>
          <ArrowLeft className="size-4" />
          All {courses.toLowerCase()}
        </Button>
      </div>

      <PageHeader
        title={course.title}
        description={course.description}
        action={
          resume && (
            <Button
              size="lg"
              render={<Link href={`/student/courses/${id}/lessons/${resume.id}`} />}
            >
              {resumeLabel}
              <ArrowRight className="size-4" />
            </Button>
          )
        }
      >
        <Badge variant="secondary">{course.code}</Badge>
      </PageHeader>

      <div className={hasAside ? "grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]" : undefined}>
        <Card className="h-fit gap-0 pb-0">
          <CardHeader className="border-b px-5">
            <CardTitle className="font-semibold">
              <h2>{LESSONS}</h2>
            </CardTitle>
            {lessons.length > 0 && (
              <LessonProgress done={done} total={lessons.length} className="mt-2" />
            )}
          </CardHeader>
          <CardContent className="p-0">
            {lessons.length === 0 ? (
              <EmptyState
                icon={FileText}
                title={`Your teacher hasn't added any ${LESSONS.toLowerCase()} yet.`}
                className="py-12"
              />
            ) : (
              <ol className="divide-y divide-border">
                {lessons.map((lesson, i) => (
                  <li key={lesson.id}>
                    <Link
                      href={`/student/courses/${id}/lessons/${lesson.id}`}
                      className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <span
                        className={cn(
                          "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                          lesson.done
                            ? "bg-success text-success-foreground"
                            : "bg-primary/10 text-primary",
                        )}
                      >
                        {lesson.done ? (
                          <>
                            <Check className="size-4" aria-hidden />
                            <span className="sr-only">Done:</span>
                          </>
                        ) : (
                          i + 1
                        )}
                      </span>
                      <span className="min-w-0 flex-1 break-words font-medium">
                        {lesson.title}
                      </span>
                      {lesson.hasVideo && (
                        <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                          <PlayCircle className="size-4" aria-hidden />
                          Video
                        </span>
                      )}
                      <ChevronRight
                        className="size-4 shrink-0 text-muted-foreground"
                        aria-hidden
                      />
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>

        {hasAside && (
          <div className="space-y-6">
            {times.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="font-semibold">
                    <h2>Class times</h2>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ClassTimeList times={times} showRooms />
                </CardContent>
              </Card>
            )}
            {teachers.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="font-semibold">
                    <h2>Teachers</h2>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {teachers.map((t) => (
                      <li key={t.teacher_id} className="flex items-center gap-3">
                        <Avatar className="size-10">
                          {t.avatar_url && <AvatarImage src={t.avatar_url} alt="" />}
                          <AvatarFallback>{initials(t.full_name)}</AvatarFallback>
                        </Avatar>
                        {/* Name only: staff email addresses stay private. */}
                        <div className="min-w-0">
                          <p className="break-words font-medium">{t.full_name ?? "—"}</p>
                          <p className="text-xs text-muted-foreground">
                            {t.role === "main" ? "Main teacher" : "Assistant"}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>

      <div>
        <EnrollButton courseId={id} status="approved" />
      </div>
    </>
  );
}
