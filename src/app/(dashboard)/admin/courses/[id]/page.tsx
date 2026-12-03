import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/dashboard/panel";
import { Badge } from "@/components/ui/badge";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, profiles } from "@/db/schema";
import {
  getApprovedStudents,
  getCourseCompletions,
  getCourseLessons,
  getCourseTeachers,
  getCourseTitle,
} from "@/db/queries/courses";
import { getCourseClassTimes } from "@/db/queries/timetable";
import { requireAdmin } from "@/lib/auth/guards";
import { isUuid } from "@/lib/ids";
import { LessonsSection } from "@/components/lessons/lessons-section";
import { ClassTimes } from "./class-times";
import { CourseImageUpload } from "./course-image-upload";
import { DescriptionEdit } from "./description-edit";
import { TeacherAssignment } from "./teacher-assignment";
import { EnrolledStudents } from "@/components/dashboard/enrolled-students";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return { title: (await getCourseTitle((await params).id)) ?? "Course" };
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [[course], assigned, allTeachers, lessonList, enrolled, times, completions] = await Promise.all([
    db
      .select({
        id: courses.id,
        code: courses.code,
        title: courses.title,
        description: courses.description,
        image_url: courses.image_url,
        created_at: courses.created_at,
      })
      .from(courses)
      .where(eq(courses.id, id))
      .limit(1),
    getCourseTeachers(id),
    db
      .select({
        id: profiles.id,
        full_name: profiles.full_name,
        email: profiles.email,
        avatar_url: profiles.avatar_url,
      })
      .from(profiles)
      .where(eq(profiles.role, "teacher"))
      .orderBy(asc(profiles.full_name)),
    getCourseLessons(id),
    getApprovedStudents(id),
    getCourseClassTimes(id),
    getCourseCompletions(id),
  ]);

  if (!course) notFound();

  const assignedIds = new Set(assigned.map((r) => r.teacher_id));
  const available = allTeachers.filter((t) => !assignedIds.has(t.id));

  return (
    <>
      <div>
        <Button
          variant="ghost"
          size="sm"
          render={<Link href="/admin/courses" />}
        >
          <ArrowLeft className="size-4" />
          Back to courses
        </Button>
      </div>

      <PageHeader
        title={course.title}
        description={`Created ${formatDate(course.created_at)}`}
        action={
          <Button
            variant="outline"
            className="shrink-0"
            render={<Link href={`/courses/${course.id}`} />}
          >
            View public page
          </Button>
        }
      >
        <Badge variant="secondary">{course.code}</Badge>
      </PageHeader>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-6">
          <Panel title="Description">
            <DescriptionEdit
              courseId={course.id}
              initialDescription={course.description}
            />
          </Panel>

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

        <div className="min-w-0 space-y-6">
          <Panel
            title="Cover"
            description={
              course.image_url
                ? undefined
                : "Made from the course code. Upload a photo to replace it."
            }
          >
            <CourseImageUpload
              courseId={course.id}
              code={course.code}
              initialImageUrl={course.image_url}
            />
          </Panel>

          <Panel
            title="Teachers"
            description="They can edit lessons and enter grades for this course."
          >
            <TeacherAssignment
              courseId={course.id}
              assigned={assigned}
              available={available}
            />
          </Panel>

          <Panel title="Class times" description="Repeated every week.">
            <ClassTimes courseId={course.id} times={times} />
          </Panel>
        </div>
      </div>
    </>
  );
}
