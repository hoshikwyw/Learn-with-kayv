import Link from "next/link";
import { and, asc, desc, eq, isNotNull, max } from "drizzle-orm";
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
import { CourseTile } from "@/components/courses/course-tile";
import { GradeRow } from "@/components/dashboard/grade-row";
import { Panel } from "@/components/dashboard/panel";
import { GradeForm, type GradeFormCourse } from "./grade-form";

export const metadata = { title: "Grades" };

const RECENT_LIMIT = 20;
/** Keeps "show all" from building an endless page after years of grades. */
const ALL_LIMIT = 1000;

export default async function TeacherGradesPage({
  searchParams,
}: {
  searchParams: Promise<{ all?: string }>;
}) {
  const { user } = await requireRole("teacher");
  const showAll = (await searchParams).all === "1";

  const student = alias(profiles, "student");

  const mine = eq(grades.teacher_id, user.id);

  const [rosterRows, entered, total, usedLabels] = await Promise.all([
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
        course_id: grades.course_id,
        label: grades.label,
        score: grades.score,
        created_at: grades.created_at,
        code: courses.code,
        studentName: student.full_name,
        studentEmail: student.email,
      })
      .from(grades)
      .innerJoin(courses, eq(courses.id, grades.course_id))
      .innerJoin(student, eq(student.id, grades.student_id))
      .where(mine)
      .orderBy(desc(grades.created_at))
      .limit(showAll ? ALL_LIMIT : RECENT_LIMIT),

    db.$count(grades, mine),

    // Names I have used, to suggest again, last used first.
    db
      .select({ course_id: grades.course_id, label: grades.label })
      .from(grades)
      .where(and(mine, isNotNull(grades.label)))
      .groupBy(grades.course_id, grades.label)
      .orderBy(desc(max(grades.created_at))),
  ]);

  // Fold the flat join into course → students.
  const byCourse = new Map<string, GradeFormCourse>();
  for (const r of rosterRows) {
    let c = byCourse.get(r.courseId);
    if (!c) {
      c = { id: r.courseId, code: r.code, title: r.title, students: [], labels: [] };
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
  for (const { course_id, label } of usedLabels) {
    if (label) byCourse.get(course_id)?.labels.push(label);
  }
  const myCourses = [...byCourse.values()];

  return (
    <>
      <PageHeader
        title="Grades"
        description="Record scores for the students in your courses, and correct your own."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <Panel title="New grade">
          {myCourses.length === 0 ? (
            <p className="text-muted-foreground">
              You aren&apos;t assigned to any courses yet. An admin can assign
              you from the course page.
            </p>
          ) : (
            <GradeForm courses={myCourses} />
          )}
        </Panel>

        <Panel
          title={showAll ? "All your grades" : "Recently entered"}
          count={total}
          flush
        >
          {entered.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No grades recorded yet." />
          ) : (
            <ul className="divide-y divide-border">
              {entered.map((g) => (
                <GradeRow
                  key={g.id}
                  grade={{
                    id: g.id,
                    code: g.code,
                    label: g.label,
                    score: g.score,
                    studentName: displayName({
                      full_name: g.studentName,
                      email: g.studentEmail,
                    }),
                  }}
                  leading={<CourseTile code={g.code} />}
                  detail={`${g.code} · ${formatDate(g.created_at)}`}
                  // The actions refuse a course they have been taken off.
                  canEdit={byCourse.has(g.course_id)}
                />
              ))}
            </ul>
          )}
          {(showAll || total > entered.length) && (
            <div className="border-t px-5 py-3">
              <Link
                href={showAll ? "/teacher/grades" : "/teacher/grades?all=1"}
                scroll={false}
                className="inline-block rounded-md py-1.5 font-medium text-primary hover:underline"
              >
                {showAll ? "Show only recent grades" : `Show all ${total}`}
              </Link>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
