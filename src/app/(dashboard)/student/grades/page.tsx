import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, grades as gradesTable } from "@/db/schema";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/lib/auth/guards";

export const metadata = { title: "My grades" };

export default async function StudentGradesPage() {
  const { user } = await requireUser();

  // Own grades only: the scope the old RLS policy gave a student.
  const grades = await db
    .select({
      id: gradesTable.id,
      score: gradesTable.score,
      created_at: gradesTable.created_at,
      courses: { title: courses.title, code: courses.code },
    })
    .from(gradesTable)
    .leftJoin(courses, eq(courses.id, gradesTable.course_id))
    .where(eq(gradesTable.student_id, user.id))
    .orderBy(desc(gradesTable.created_at));

  return (
    <>
      <PageHeader
        title="My grades"
        description="Every score your teachers have recorded for you."
      />

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Course</TableHead>
              <TableHead>Code</TableHead>
              <TableHead className="text-right">Score</TableHead>
              <TableHead className="text-right">Recorded</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {grades.map((g) => (
              <TableRow key={g.id}>
                <TableCell className="font-medium">
                  {g.courses?.title ?? "—"}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {g.courses?.code ?? "—"}
                </TableCell>
                <TableCell className="text-right font-semibold">
                  {g.score}
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {formatDate(g.created_at)}
                </TableCell>
              </TableRow>
            ))}
            {grades.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  No grades recorded yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
