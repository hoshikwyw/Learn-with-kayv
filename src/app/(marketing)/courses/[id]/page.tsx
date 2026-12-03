import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, PlayCircle, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cache } from "react";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  courses,
  courseTeachers,
  lessons as lessonsTable,
  profiles,
} from "@/db/schema";
import { getEnrollmentStatuses } from "@/db/queries/courses";
import { getCourseClassTimes } from "@/db/queries/timetable";
import { isUuid } from "@/lib/ids";
import { getCurrentUserAndProfile } from "@/lib/auth/session";
import { EnrollButton } from "@/components/courses/enroll-button";
import { initials } from "@/lib/format";
import { formatTimeRange, weekdayLabel } from "@/lib/timetable";

/** Deduped across generateMetadata and the page within one request. */
const getCourse = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const [course] = await db
    .select({
      id: courses.id,
      code: courses.code,
      title: courses.title,
      description: courses.description,
      image_url: courses.image_url,
    })
    .from(courses)
    .where(eq(courses.id, id))
    .limit(1);
  return course ?? null;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const course = await getCourse(id);
  return { title: course?.title ?? "Course" };
}

export default async function PublicCourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, profile } = await getCurrentUserAndProfile();

  const isStudent = profile?.role === "student";

  const [course, lessons, teacherRows, enrollmentStatus, classTimes] = await Promise.all([
    getCourse(id),
    // Lesson outline is for signed-in users only, as under the old RLS policy.
    user && isUuid(id)
      ? db
          .select({
            id: lessonsTable.id,
            title: lessonsTable.title,
            video_url: lessonsTable.video_url,
          })
          .from(lessonsTable)
          .where(eq(lessonsTable.course_id, id))
          .orderBy(asc(lessonsTable.display_order), asc(lessonsTable.created_at))
      : Promise.resolve([]),
    isUuid(id)
      ? db
          // Public page: name + avatar only, never email.
          .select({
            role: courseTeachers.role,
            profiles: {
              id: profiles.id,
              full_name: profiles.full_name,
              avatar_url: profiles.avatar_url,
            },
          })
          .from(courseTeachers)
          .innerJoin(profiles, eq(profiles.id, courseTeachers.teacher_id))
          .where(eq(courseTeachers.course_id, id))
          .orderBy(asc(profiles.full_name))
      : Promise.resolve([]),
    isStudent && user
      ? getEnrollmentStatuses(user.id).then((m) => m.get(id) ?? null)
      : Promise.resolve(null),
    isUuid(id) ? getCourseClassTimes(id) : Promise.resolve([]),
  ]);

  if (!course) notFound();

  const mainTeacher = teacherRows.find((t) => t.role === "main");
  const assistants = teacherRows.filter((t) => t.role === "assistant");

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      {/* Back */}
      <Link
        href="/courses"
        className="mb-6 inline-flex items-center gap-1.5 py-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        All courses
      </Link>

      <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
        {/* Left column */}
        <div className="flex flex-col gap-8">
          {/* Course image */}
          {course.image_url ? (
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-muted">
              <Image
                src={course.image_url}
                alt={course.title}
                fill
                sizes="(max-width: 1024px) 100vw, 640px"
                className="object-cover"
                priority
              />
            </div>
          ) : (
            <div className="flex aspect-[16/9] w-full items-center justify-center rounded-xl bg-muted">
              <BookOpen className="size-16 text-muted-foreground/30" />
            </div>
          )}

          {/* Title & description */}
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Badge variant="secondary">{course.code}</Badge>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
              {course.title}
            </h1>
            {course.description && (
              <p className="mt-3 text-muted-foreground">{course.description}</p>
            )}
          </div>

          {/* Lessons */}
          {lessons.length > 0 && (
            <div>
              <h2 className="mb-4 text-lg font-semibold tracking-tight">
                Course content
              </h2>
              <div className="rounded-lg border border-border/60 bg-card">
                <ul className="divide-y divide-border">
                  {lessons.map((lesson, i) => (
                    <li
                      key={lesson.id}
                      className="flex items-center gap-3 px-4 py-3"
                    >
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
                        {i + 1}
                      </span>
                      <span className="flex-1 text-sm font-medium">
                        {lesson.title}
                      </span>
                      {lesson.video_url && (
                        <PlayCircle className="size-4 shrink-0 text-muted-foreground" />
                      )}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {lessons.length} lesson{lessons.length !== 1 ? "s" : ""}
              </p>
            </div>
          )}
        </div>

        {/* Right column — enrollment card */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Card className="border-border/60">
            <CardContent className="flex flex-col gap-5">
              {/* Enroll / Register */}
              <div className="flex flex-col gap-2">
                <EnrollButton
                  courseId={course.id}
                  status={enrollmentStatus}
                  isStudent={isStudent}
                  redirectPath={`/courses/${course.id}`}
                />
                {!profile && (
                  <p className="text-center text-xs text-muted-foreground">
                    Create a free account to enroll.
                  </p>
                )}
                {enrollmentStatus === "pending" && (
                  <p className="text-center text-xs text-warning">
                    Your request is awaiting admin approval.
                  </p>
                )}
                {enrollmentStatus === "approved" && (
                  <p className="text-center text-xs text-muted-foreground">
                    You&apos;re enrolled in this course.
                  </p>
                )}
                {enrollmentStatus === "declined" && (
                  <p className="text-center text-xs text-destructive">
                    Your previous request was declined. You can request again.
                  </p>
                )}
              </div>

              <Separator />

              {/* Teachers */}
              {teacherRows.length > 0 && (
                <div className="flex flex-col gap-3">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Instructors
                  </p>

                  {mainTeacher?.profiles && (
                    <div className="flex items-center gap-3">
                      <Avatar className="size-9">
                        {mainTeacher.profiles.avatar_url && (
                          <AvatarImage
                            src={mainTeacher.profiles.avatar_url}
                            alt={mainTeacher.profiles.full_name ?? ""}
                          />
                        )}
                        <AvatarFallback className="text-xs">
                          {initials(mainTeacher.profiles.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">
                          {mainTeacher.profiles.full_name ?? "—"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Main teacher
                        </p>
                      </div>
                    </div>
                  )}

                  {assistants.map(
                    (a) =>
                      a.profiles && (
                        <div key={a.profiles.id} className="flex items-center gap-3">
                          <Avatar className="size-9">
                            {a.profiles.avatar_url && (
                              <AvatarImage
                                src={a.profiles.avatar_url}
                                alt={a.profiles.full_name ?? ""}
                              />
                            )}
                            <AvatarFallback className="text-xs">
                              {initials(a.profiles.full_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium">
                              {a.profiles.full_name ?? "—"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Assistant
                            </p>
                          </div>
                        </div>
                      ),
                  )}
                </div>
              )}

              {teacherRows.length === 0 && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <User className="size-4" />
                  No instructor assigned yet.
                </div>
              )}

              {/* Class times. Public, but rooms are for signed-in users only:
                  where students are and when isn't for everyone. */}
              {classTimes.length > 0 && (
                <>
                  <Separator />
                  <div className="flex flex-col gap-3">
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Class times
                    </p>
                    <ul className="space-y-2 text-sm">
                      {classTimes.map((t) => (
                        <li key={t.id}>
                          <span className="flex justify-between gap-3">
                            <span>{weekdayLabel(t.day_of_week)}</span>
                            <span className="font-medium tabular-nums">
                              {formatTimeRange(t)}
                            </span>
                          </span>
                          {user && t.room && (
                            <span className="block break-words text-xs text-muted-foreground">
                              {t.room}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}

              {/* Lesson count */}
              {lessons.length > 0 && (
                <>
                  <Separator />
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <BookOpen className="size-4 shrink-0" />
                    {lessons.length} lesson{lessons.length !== 1 ? "s" : ""}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
