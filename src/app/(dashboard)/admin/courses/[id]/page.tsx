import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GradeRow } from "@/components/dashboard/grade-row";
import { Panel } from "@/components/dashboard/panel";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, profiles } from "@/db/schema";
import {
  getApprovedStudents,
  getCourseCompletions,
  getCourseGrades,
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
import { displayName, formatDate, initials } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return { title: (await getCourseTitle((await params).id)) ?? "Course" };
}

const RECENT_GRADES = 10;
/** Keeps "show all" from building an endless page. */
const MAX_GRADES = 1000;

export default async function CourseDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ grades?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const allGrades = (await searchParams).grades === "all";

  const [[course], assigned, allTeachers, lessonList, enrolled, times, completions, grades] = await Promise.all([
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
    getCourseGrades(id, allGrades ? MAX_GRADES : RECENT_GRADES),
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

          <Panel
            title="Grades"
            count={grades.total}
            description="Teachers enter these. You can correct any of them."
            flush
          >
            {grades.list.length === 0 ? (
              <p className="px-5 py-8 text-muted-foreground">
                No grades recorded yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {grades.list.map((g) => {
                  const name = displayName(g.student);
                  return (
                    <GradeRow
                      key={g.id}
                      grade={{
                        id: g.id,
                        code: course.code,
                        label: g.label,
                        score: g.score,
                        studentName: name,
                      }}
                      leading={
                        <Avatar className="size-10">
                          {g.student.avatar_url && (
                            <AvatarImage src={g.student.avatar_url} alt="" />
                          )}
                          <AvatarFallback>{initials(name)}</AvatarFallback>
                        </Avatar>
                      }
                      detail={`${formatDate(g.created_at)} · ${
                        g.teacher
                          ? `by ${displayName(g.teacher)}`
                          : "teacher's account deleted"
                      }`}
                      canEdit
                    />
                  );
                })}
              </ul>
            )}
            {(allGrades || grades.total > grades.list.length) && (
              <div className="border-t px-5 py-3">
                <Link
                  href={`/admin/courses/${course.id}${allGrades ? "" : "?grades=all"}`}
                  scroll={false}
                  className="inline-block rounded-md py-1.5 font-medium text-primary hover:underline"
                >
                  {allGrades ? "Show only recent grades" : `Show all ${grades.total}`}
                </Link>
              </div>
            )}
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
