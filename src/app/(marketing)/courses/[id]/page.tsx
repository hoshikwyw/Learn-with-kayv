import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  courseTeachers,
  lessons as lessonsTable,
  profiles,
} from "@/db/schema";
import { getEnrollmentStatuses, getPublicCourse } from "@/db/queries/courses";
import { getCourseClassTimes } from "@/db/queries/timetable";
import { isUuid } from "@/lib/ids";
import { getCurrentUserAndProfile } from "@/lib/auth/session";
import { ClassTimeList } from "@/components/timetable/class-time-list";
import { CourseCover } from "@/components/courses/course-cover";
import { EnrollButton } from "@/components/courses/enroll-button";
import { initials } from "@/lib/format";
import { courseColorStyle } from "@/lib/course-color";
import { pageMetadata, summarize } from "@/lib/page-metadata";
import { SHARE_SIZE } from "@/lib/share-image";
import { ROLE_LABEL, siteConfig } from "@/config/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const course = await getPublicCourse(id);
  if (!course) return { title: siteConfig.terminology.course };
  return pageMetadata({
    title: course.title,
    description: course.description?.trim()
      ? summarize(course.description)
      : `${course.code} at ${siteConfig.name}. See who teaches it and when it meets.`,
    path: `/courses/${course.id}`,
    image: course.image_url
      ? {
          // Through the image optimiser: the original can be 4 MB, which some
          // apps refuse to show.
          url: `/_next/image?url=${encodeURIComponent(course.image_url)}&w=1200&q=75`,
          alt: course.title,
        }
      : {
          url: `/courses/${course.id}/preview.png`,
          ...SHARE_SIZE,
          alt: course.title,
        },
  });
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
    getPublicCourse(id),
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
          // Enum order: main first, then assistants.
          .orderBy(asc(courseTeachers.role), asc(profiles.full_name))
      : Promise.resolve([]),
    isStudent && user
      ? getEnrollmentStatuses(user.id).then((m) => m.get(id) ?? null)
      : Promise.resolve(null),
    isUuid(id) ? getCourseClassTimes(id) : Promise.resolve([]),
  ]);

  if (!course) notFound();

  const { course: courseWord, courses: coursesWord, lessons: lessonsWord } =
    siteConfig.terminology;
  const canEnroll = isStudent || !profile;
  const statusNote = !profile
    ? "You need a free account to enroll."
    : enrollmentStatus === "approved"
      ? `You're enrolled in this ${courseWord.toLowerCase()}.`
      : enrollmentStatus === "declined"
        ? "Your last request was declined. You can ask again."
        : null;

  const teachersSection = (
    <section aria-labelledby="teachers">
      <h2 id="teachers" className="mb-5 text-xl font-bold">
        {teacherRows.length <= 1 ? ROLE_LABEL.teacher : `${ROLE_LABEL.teacher}s`}
      </h2>
      {teacherRows.length === 0 ? (
        <p className="text-muted-foreground">
          No {ROLE_LABEL.teacher.toLowerCase()} assigned yet.
        </p>
      ) : (
        <ul className="space-y-4">
          {teacherRows.map(({ role, profiles: t }) => (
            <li key={t.id} className="flex items-center gap-3.5">
              <Avatar className="size-12">
                {t.avatar_url && <AvatarImage src={t.avatar_url} alt="" />}
                <AvatarFallback>{initials(t.full_name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="break-words font-semibold">{t.full_name ?? "—"}</p>
                <p className="text-sm text-muted-foreground">
                  {role === "main"
                    ? `Main ${ROLE_LABEL.teacher.toLowerCase()}`
                    : "Assistant"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  // Public, but rooms are for signed-in users only: where students are and
  // when isn't for everyone.
  const timesSection = classTimes.length > 0 && (
    <section aria-labelledby="times">
      <h2 id="times" className="mb-5 text-xl font-bold">
        Class times
      </h2>
      <ClassTimeList times={classTimes} showRooms={!!user} />
    </section>
  );

  return (
    <>
      <header
        style={courseColorStyle(course.code)}
        className="course-color bg-course-soft"
      >
        <div className="mx-auto w-full max-w-7xl px-6 pb-12 pt-6 md:pb-16">
          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 rounded-md py-2 text-sm font-medium text-course-ink hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden />
            All {coursesWord.toLowerCase()}
          </Link>

          <div className="mt-4 grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="min-w-0">
              <p className="font-semibold text-course-ink">{course.code}</p>
              <h1 className="mt-2 text-balance break-words text-4xl font-extrabold leading-[1.1] tracking-tight md:text-5xl">
                {course.title}
              </h1>
              {course.description && (
                <p className="mt-5 max-w-xl whitespace-pre-line text-pretty text-lg leading-relaxed text-foreground/80">
                  {course.description}
                </p>
              )}
              {canEnroll && (
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  {enrollmentStatus === "approved" && (
                    <Button
                      size="lg"
                      render={<Link href={`/student/courses/${course.id}`} />}
                    >
                      <BookOpen className="size-4" />
                      Open {courseWord.toLowerCase()}
                    </Button>
                  )}
                  <EnrollButton
                    size="lg"
                    courseId={course.id}
                    status={enrollmentStatus}
                    isStudent={isStudent}
                    redirectPath={`/courses/${course.id}`}
                  />
                  {statusNote && (
                    <p className="text-sm text-foreground/80">{statusNote}</p>
                  )}
                </div>
              )}
            </div>

            <CourseCover
              src={course.image_url}
              code={course.code}
              alt=""
              sizes="(max-width: 1024px) 100vw, 600px"
              priority
              className="rounded-2xl"
            />
          </div>
        </div>
      </header>

      {lessons.length > 0 ? (
        <div className="mx-auto grid w-full max-w-7xl gap-12 px-6 py-12 md:py-16 lg:grid-cols-[1fr_20rem] lg:gap-16">
          <section aria-labelledby="lessons" className="min-w-0">
            <div className="mb-5 flex items-baseline justify-between gap-4">
              <h2 id="lessons" className="text-xl font-bold">
                {lessonsWord}
              </h2>
              <p className="text-sm text-muted-foreground tabular-nums">
                {lessons.length} in total
              </p>
            </div>
            <ol className="divide-y divide-border overflow-hidden surface">
              {lessons.map((lesson, i) => (
                <li key={lesson.id} className="flex items-center gap-4 px-5 py-4">
                  <span
                    aria-hidden
                    className="w-6 shrink-0 text-sm font-semibold text-muted-foreground tabular-nums"
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 break-words font-medium">
                    {lesson.title}
                  </span>
                  {lesson.video_url && (
                    <PlayCircle
                      role="img"
                      aria-label="Has a video"
                      className="size-5 shrink-0 text-muted-foreground"
                    />
                  )}
                </li>
              ))}
            </ol>
          </section>
          <div className="space-y-10">
            {timesSection}
            {teachersSection}
          </div>
        </div>
      ) : (
        <div className="mx-auto grid w-full max-w-7xl gap-12 px-6 py-12 md:grid-cols-2 md:py-16 lg:gap-16">
          {timesSection}
          {teachersSection}
        </div>
      )}
    </>
  );
}
