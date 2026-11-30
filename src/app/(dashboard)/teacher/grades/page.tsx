import { revalidatePath } from "next/cache";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, grades, profiles } from "@/db/schema";
import { authorizeCourseStaff } from "@/lib/auth/guards";
import { PageHeader } from "@/components/layout/page-header";

export const metadata = { title: "Add grade" };

async function addGrade(formData: FormData) {
  "use server";
  const studentEmail = String(formData.get("student_email") ?? "")
    .trim()
    .toLowerCase();
  // Codes are stored upper-cased (see createCourseAction).
  const courseCode = String(formData.get("course_code") ?? "")
    .trim()
    .toUpperCase();
  const score = Number(formData.get("score") ?? Number.NaN);
  if (!studentEmail || !courseCode) return;
  if (!Number.isFinite(score) || score < 0 || score > 100) return;

  const [[student], [course]] = await Promise.all([
    db
      .select({ id: profiles.id })
      .from(profiles)
      .where(and(eq(profiles.email, studentEmail), eq(profiles.role, "student")))
      .limit(1),
    db
      .select({ id: courses.id })
      .from(courses)
      .where(eq(courses.code, courseCode))
      .limit(1),
  ]);
  if (!student || !course) return;

  // Admin, or a teacher assigned to this course (the old RLS insert rule).
  const auth = await authorizeCourseStaff(course.id);
  if (!auth.ok) return;

  await db.insert(grades).values({
    student_id: student.id,
    course_id: course.id,
    teacher_id: auth.user.id,
    score,
  });
  revalidatePath("/teacher/grades");
}

export default function TeacherGradesPage() {
  return (
    <>
      <PageHeader
        title="Add a grade"
        description="Record a score for a student in one of your courses."
      />

      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>New grade</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={addGrade} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="student_email">Student email</Label>
              <Input
                id="student_email"
                name="student_email"
                type="email"
                required
                placeholder="student@school.edu"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="course_code">Course code</Label>
              <Input
                id="course_code"
                name="course_code"
                required
                placeholder="MATH-101"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="score">Score (0-100)</Label>
              <Input
                id="score"
                name="score"
                type="number"
                min={0}
                max={100}
                required
              />
            </div>
            <Button type="submit">Save grade</Button>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
