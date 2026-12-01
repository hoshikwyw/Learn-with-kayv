import { asc, desc, eq, and } from "drizzle-orm";
import { ClipboardList } from "lucide-react";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  courses,
  courseTeachers,
  grades,
  profiles,
  studentEnrollments,
} from "@/db/schema";
import { requireRole } from "@/lib/auth/guards";
import { displayName, formatDate } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { GradeForm, type GradeFormCourse } from "./grade-form";

export const metadata = { title: "Grades" };

const RECENT_LIMIT = 20;

export default async function TeacherGradesPage() {
  const { user } = await requireRole("teacher");

  const student = alias(profiles, "student");

  const [rosterRows, recent] = await Promise.all([
    // My courses, each with its approved students (left join keeps empty ones).
    db
      .select({
        courseId: courses.id,
        code: courses.code,
        title: courses.title,
        studentId: student.id,
        studentName: student.full_name,
        studentEmail: student.email,
      })
      .from(courseTeachers)
      .innerJoin(courses, eq(courses.id, courseTeachers.course_id))
      .leftJoin(
        studentEnrollments,
        and(
          eq(studentEnrollments.course_id, courses.id),
          eq(studentEnrollments.status, "approved"),
        ),
      )
      .leftJoin(student, eq(student.id, studentEnrollments.student_id))
      .where(eq(courseTeachers.teacher_id, user.id))
      .orderBy(asc(courses.code), asc(student.full_name), asc(student.email)),

    // Grades I entered, newest first.
    db
      .select({
        id: grades.id,
        score: grades.score,
        created_at: grades.created_at,
        code: courses.code,
        studentName: student.full_name,
        studentEmail: student.email,
      })
      .from(grades)
      .innerJoin(courses, eq(courses.id, grades.course_id))
      .innerJoin(student, eq(student.id, grades.student_id))
      .where(eq(grades.teacher_id, user.id))
      .orderBy(desc(grades.created_at))
      .limit(RECENT_LIMIT),
  ]);

  // Fold the flat join into course → students.
  const byCourse = new Map<string, GradeFormCourse>();
  for (const r of rosterRows) {
    let c = byCourse.get(r.courseId);
    if (!c) {
      c = { id: r.courseId, code: r.code, title: r.title, students: [] };
      byCourse.set(r.courseId, c);
    }
    if (r.studentId && r.studentEmail) {
      c.students.push({
        id: r.studentId,
        name: displayName({ full_name: r.studentName, email: r.studentEmail }),
        email: r.studentEmail,
      });
    }
  }
  const myCourses = [...byCourse.values()];

  return (
    <>
      <PageHeader
        title="Grades"
        description="Record scores for students approved into your courses."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_1fr]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>New grade</CardTitle>
            <CardDescription>
              Only courses you are assigned to are listed.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {myCourses.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                You aren&apos;t assigned to any courses yet. An admin can assign
                you from the course page.
              </p>
            ) : (
              <GradeForm courses={myCourses} />
            )}
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Recently entered</CardTitle>
            <CardDescription>
              The last {RECENT_LIMIT} grades you recorded.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {recent.length === 0 ? (
              <EmptyState icon={ClipboardList} title="No grades recorded yet." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Student</TableHead>
                    <TableHead>Course</TableHead>
                    <TableHead className="text-right">Score</TableHead>
                    <TableHead className="pr-6 text-right">Recorded</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent.map((g) => (
                    <TableRow key={g.id}>
                      <TableCell className="pl-6 font-medium">
                        {displayName({ full_name: g.studentName, email: g.studentEmail })}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{g.code}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {g.score}
                      </TableCell>
                      <TableCell className="pr-6 text-right text-muted-foreground">
                        {formatDate(g.created_at)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
