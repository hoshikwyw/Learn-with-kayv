import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CourseCover } from "@/components/courses/course-cover";
import { Panel } from "@/components/dashboard/panel";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, courseTeachers } from "@/db/schema";
import {
  getApprovedStudents,
  getCourseCompletions,
  getCourseLessons,
  getCourseTitle,
} from "@/db/queries/courses";
import { getCurrentUserAndProfile } from "@/lib/auth/session";
import { isUuid } from "@/lib/ids";
import { LessonsSection } from "@/components/lessons/lessons-section";
import { EnrolledStudents } from "@/components/dashboard/enrolled-students";
import { PageHeader } from "@/components/layout/page-header";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return { title: (await getCourseTitle((await params).id)) ?? "Course" };
}

export default async function TeacherCourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const { user } = await getCurrentUserAndProfile();
  if (!user) redirect("/login");

  // Only teachers assigned to this course may see it — this is now the only
  // thing keeping its roster private (there is no RLS behind it).
  const [assignment] = await db
    .select({ role: courseTeachers.role })
    .from(courseTeachers)
    .where(
      and(
        eq(courseTeachers.course_id, id),
        eq(courseTeachers.teacher_id, user.id),
      ),
    )
    .limit(1);

  if (!assignment) {
    redirect("/teacher");
  }

  const [[course], lessonList, enrolled, completions] = await Promise.all([
    db
      .select({
        id: courses.id,
        code: courses.code,
        title: courses.title,
        description: courses.description,
        image_url: courses.image_url,
      })
      .from(courses)
      .where(eq(courses.id, id))
      .limit(1),
    getCourseLessons(id),
    getApprovedStudents(id),
    getCourseCompletions(id),
  ]);

  if (!course) notFound();

  return (
    <>
      <div>
        <Button
          variant="ghost"
          size="sm"
          render={<Link href="/teacher" />}
        >
          <ArrowLeft className="size-4" />
          Back to my courses
        </Button>
      </div>

      <PageHeader title={course.title}>
        <Badge variant="secondary">{course.code}</Badge>
        <Badge variant={assignment.role === "main" ? "default" : "secondary"}>
          {assignment.role === "main" ? "Main teacher" : "Assistant"}
        </Badge>
      </PageHeader>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-6">
          <Panel title="Lessons" count={lessonList.length} flush>
            <LessonsSection courseId={course.id} lessons={lessonList} canEdit />
          </Panel>

          <Panel
            title="Enrolled students"
            count={enrolled.length}
            description="Open a student to see which lessons they marked as done."
            flush
          >
            <EnrolledStudents
              students={enrolled}
              lessons={lessonList}
              completions={completions}
            />
          </Panel>
        </div>

        <Panel title="About" description="An admin can change the cover and text.">
          <CourseCover
            src={course.image_url}
            code={course.code}
            alt=""
            sizes="(max-width: 1280px) 100vw, 21rem"
            className="rounded-lg"
          />
          <p className="mt-4 whitespace-pre-wrap break-words leading-relaxed">
            {course.description?.trim() || (
              <span className="text-muted-foreground">No description yet.</span>
            )}
          </p>
        </Panel>
      </div>
    </>
  );
}
