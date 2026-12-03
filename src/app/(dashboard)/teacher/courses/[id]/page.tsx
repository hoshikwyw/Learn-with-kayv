import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, BookOpen, FileText, PlayCircle, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, courseTeachers } from "@/db/schema";
import {
  getApprovedStudents,
  getCourseCompletions,
  getCourseLessons,
} from "@/db/queries/courses";
import { getCurrentUserAndProfile } from "@/lib/auth/session";
import { isUuid } from "@/lib/ids";
import { LessonsSection } from "@/components/lessons/lessons-section";
import { EnrolledStudents } from "@/components/dashboard/enrolled-students";
import { PageHeader } from "@/components/layout/page-header";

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
          {assignment.role}
        </Badge>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-2">
        {course.image_url ? (
          <Card className="overflow-hidden pt-0">
            <div className="relative aspect-[16/9] w-full bg-muted">
              <Image
                src={course.image_url}
                alt={course.title}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <CardHeader className="flex flex-row items-start gap-3">
              <BookOpen className="size-5 text-muted-foreground" />
              <CardTitle>Course image</CardTitle>
            </CardHeader>
          </Card>
        ) : (
          <Card>
            <CardHeader className="flex flex-row items-start gap-3">
              <BookOpen className="size-5 text-muted-foreground" />
              <CardTitle>Course image</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                No image yet — an admin can upload one from{" "}
                <span className="font-mono">/admin/courses/{course.id}</span>.
              </p>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="flex flex-row items-start gap-3">
            <FileText className="size-5 text-muted-foreground" />
            <div>
              <CardTitle>Description</CardTitle>
              <CardDescription>Public course description.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">
              {course.description?.trim() || (
                <span className="text-muted-foreground">No description yet.</span>
              )}
            </p>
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
