import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, CalendarDays, FileText, Image as ImageIcon, PlayCircle, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, profiles } from "@/db/schema";
import {
  getApprovedStudents,
  getCourseCompletions,
  getCourseLessons,
  getCourseTeachers,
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
      >
        <Badge variant="secondary">{course.code}</Badge>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-start gap-3">
            <ImageIcon className="size-5 text-muted-foreground" />
            <div>
              <CardTitle>Course image</CardTitle>
              <CardDescription>
                Shown on the public landing page and in course listings.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <CourseImageUpload
              courseId={course.id}
              initialImageUrl={course.image_url}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-start gap-3">
            <FileText className="size-5 text-muted-foreground" />
            <div>
              <CardTitle>Description</CardTitle>
              <CardDescription>
                Click Edit description to update the public copy.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <DescriptionEdit
              courseId={course.id}
              initialDescription={course.description}
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-start gap-3">
            <BookOpen className="size-5 text-muted-foreground" />
            <div>
              <CardTitle>Teachers</CardTitle>
              <CardDescription>
                Assign one main teacher and any number of assistants. Teachers
                can only enter grades for courses they are assigned to.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <TeacherAssignment
              courseId={course.id}
              assigned={assigned}
              available={available}
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-start gap-3">
            <CalendarDays className="size-5 text-muted-foreground" />
            <div>
              <CardTitle>
                <h2>Class times</h2>
              </CardTitle>
              <CardDescription>
                When this course meets, every week.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ClassTimes courseId={course.id} times={times} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-start gap-3">
            <PlayCircle className="size-5 text-muted-foreground" />
            <div>
              <CardTitle>
                <h2>Lessons</h2>
              </CardTitle>
              <CardDescription>
                Text + optional YouTube video. Use the up/down arrows to reorder.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <LessonsSection
              courseId={course.id}
              lessons={lessonList}
              canEdit={true}
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-start gap-3">
            <Users className="size-5 text-muted-foreground" />
            <div>
              <CardTitle>Enrolled students</CardTitle>
              <CardDescription>
                Approved students and the lessons they marked as done.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <EnrolledStudents
              students={enrolled}
              lessons={lessonList}
              completions={completions}
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
