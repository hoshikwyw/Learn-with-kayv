import { desc, eq } from "drizzle-orm";
import { GraduationCap } from "lucide-react";
import { CourseTile } from "@/components/courses/course-tile";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { db } from "@/db";
import { courses, grades as gradesTable } from "@/db/schema";
import { requireUser } from "@/lib/auth/guards";
import { formatDate, plural } from "@/lib/format";

export const metadata = { title: "My grades" };

export default async function StudentGradesPage() {
  const { user } = await requireUser();

  // Own grades only: the scope the old RLS policy gave a student.
  const grades = await db
    .select({
      id: gradesTable.id,
      label: gradesTable.label,
      score: gradesTable.score,
      created_at: gradesTable.created_at,
      code: courses.code,
      title: courses.title,
    })
    .from(gradesTable)
    .innerJoin(courses, eq(courses.id, gradesTable.course_id))
    .where(eq(gradesTable.student_id, user.id))
    .orderBy(desc(gradesTable.created_at));

  // Newest first inside each course, and the course graded last comes first.
  const byCourse = new Map<string, typeof grades>();
  for (const g of grades) {
    byCourse.set(g.code, [...(byCourse.get(g.code) ?? []), g]);
  }

  return (
    <>
      <PageHeader
        title="My grades"
        description="Every score your teachers have recorded, out of 100."
      />

      {grades.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={GraduationCap}
            title="Your grades will appear here once a teacher records them."
          />
        </div>
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-2">
          {[...byCourse].map(([code, list]) => {
            const average =
              list.reduce((sum, g) => sum + Number(g.score), 0) / list.length;
            return (
              <section
                key={code}
                aria-labelledby={`grades-${code}`}
                className="surface overflow-hidden text-sm"
              >
                <div className="flex items-center gap-4 border-b px-5 py-4">
                  <CourseTile code={code} />
                  <div className="min-w-0 flex-1">
                    <h2
                      id={`grades-${code}`}
                      className="break-words text-base font-semibold leading-snug"
                    >
                      {list[0].title}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {code} · {plural(list.length, "grade", "grades")}
                    </p>
                  </div>
                  <p className="shrink-0 text-right">
                    <span className="block text-2xl font-bold tabular-nums">
                      {Math.round(average * 10) / 10}
                    </span>
                    <span className="text-xs text-muted-foreground">Average</span>
                  </p>
                </div>
                <ul className="divide-y divide-border">
                  {list.map((g) => (
                    <li
                      key={g.id}
                      className="flex items-center justify-between gap-4 px-5 py-3"
                    >
                      <div className="min-w-0">
                        {g.label && (
                          <p className="break-words font-medium">{g.label}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {formatDate(g.created_at)}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums">{g.score}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
