import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { CourseTile } from "@/components/courses/course-tile";
import { Panel } from "@/components/dashboard/panel";
import { PageHeader } from "@/components/layout/page-header";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { SubmitButton } from "@/components/ui/submit-button";
import { db } from "@/db";
import { courses, profiles, studentEnrollments } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { displayName, formatDate, initials } from "@/lib/format";
import { approveEnrollmentAction, declineEnrollmentAction } from "./actions";

export const metadata = { title: "Enrollments" };

function getEnrollments() {
  return db
    .select({
      status: studentEnrollments.status,
      enrolled_at: studentEnrollments.enrolled_at,
      student: {
        id: profiles.id,
        full_name: profiles.full_name,
        email: profiles.email,
        avatar_url: profiles.avatar_url,
      },
      course: {
        id: courses.id,
        code: courses.code,
        title: courses.title,
      },
    })
    .from(studentEnrollments)
    .innerJoin(profiles, eq(profiles.id, studentEnrollments.student_id))
    .innerJoin(courses, eq(courses.id, studentEnrollments.course_id))
    .orderBy(desc(studentEnrollments.enrolled_at));
}

type Enrollment = Awaited<ReturnType<typeof getEnrollments>>[number];

export default async function AdminEnrollmentsPage() {
  await requireAdmin();

  const all = await getEnrollments();
  const pending = all.filter((e) => e.status === "pending");
  const approved = all.filter((e) => e.status === "approved");
  const declined = all.filter((e) => e.status === "declined");

  return (
    <>
      <PageHeader
        title="Enrollments"
        description="Decide who joins each course."
      />

      <Panel title="Waiting for you" count={pending.length} flush>
        {pending.length === 0 ? (
          <p className="px-5 py-8 text-muted-foreground">
            No requests to review.
          </p>
        ) : (
          <EnrollmentList items={pending} />
        )}
      </Panel>

      {approved.length > 0 && (
        <Panel title="Approved" count={approved.length} flush>
          <EnrollmentList items={approved} />
        </Panel>
      )}

      {declined.length > 0 && (
        <Panel title="Declined" count={declined.length} flush>
          <EnrollmentList items={declined} />
        </Panel>
      )}
    </>
  );
}

function EnrollmentList({ items }: { items: Enrollment[] }) {
  return (
    <ul className="divide-y divide-border">
      {items.map((e) => (
        <EnrollmentRow key={`${e.student.id}-${e.course.id}`} enrollment={e} />
      ))}
    </ul>
  );
}

/** Student, course and buttons in fixed columns, so they line up down the page. */
function EnrollmentRow({
  enrollment: { student, course, status, enrolled_at },
}: {
  enrollment: Enrollment;
}) {
  const name = displayName(student);
  const approve = approveEnrollmentAction.bind(null, student.id, course.id);
  const decline = declineEnrollmentAction.bind(null, student.id, course.id);
  const about = `${name}, ${course.title}`;

  return (
    <li className="grid items-center gap-x-6 gap-y-3 px-5 py-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_6rem_11.5rem]">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar className="size-10 shrink-0">
          {student.avatar_url && <AvatarImage src={student.avatar_url} alt="" />}
          <AvatarFallback>{initials(name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <Link
            href={`/admin/users/${student.id}`}
            className="block truncate font-medium hover:underline"
          >
            {name}
          </Link>
          <p className="truncate text-xs text-muted-foreground">{student.email}</p>
        </div>
      </div>

      <div className="flex min-w-0 items-center gap-3">
        <CourseTile code={course.code} />
        <div className="min-w-0">
          <Link
            href={`/admin/courses/${course.id}`}
            className="block truncate font-medium hover:underline"
          >
            {course.title}
          </Link>
          <p className="truncate text-xs text-muted-foreground">{course.code}</p>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        <span className="xl:hidden">Asked on </span>
        {formatDate(enrolled_at)}
      </p>

      <div className="flex gap-2 md:justify-end">
        {status !== "approved" && (
          <form action={approve}>
            <SubmitButton
              size="sm"
              variant={status === "pending" ? "default" : "outline"}
              aria-label={`Approve ${about}`}
            >
              Approve
            </SubmitButton>
          </form>
        )}
        {status !== "declined" && (
          <form action={decline}>
            <SubmitButton
              size="sm"
              variant="outline"
              aria-label={`${status === "approved" ? "Revoke" : "Decline"} ${about}`}
            >
              {status === "approved" ? "Revoke" : "Decline"}
            </SubmitButton>
          </form>
        )}
      </div>
    </li>
  );
}
