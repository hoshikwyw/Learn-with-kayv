import { BookOpen, CheckCircle, Clock, GraduationCap, Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionCard } from "@/components/dashboard/section-card";
import { StatCard } from "@/components/dashboard/stat-card";
import { PageHeader } from "@/components/layout/page-header";
import { siteConfig } from "@/config/site";
import { getPendingEnrollments, getSchoolTotals } from "@/db/queries/dashboard";
import { requireAdmin } from "@/lib/auth/guards";
import { displayName, formatDate, initials } from "@/lib/format";
import {
  approveEnrollmentAction,
  declineEnrollmentAction,
} from "./enrollments/actions";

export const metadata = { title: "Admin dashboard" };

const PENDING_LIMIT = 5;

export default async function AdminOverviewPage() {
  await requireAdmin();

  const [totals, pending] = await Promise.all([
    getSchoolTotals(),
    getPendingEnrollments(PENDING_LIMIT),
  ]);

  return (
    <>
      <PageHeader title="Admin dashboard" description="A snapshot of the school." />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label="Pending requests"
          value={totals.pending}
          icon={Clock}
          href="/admin/enrollments"
          tone={totals.pending > 0 ? "warning" : "default"}
        />
        <StatCard
          label="Students"
          value={totals.students}
          icon={Users}
          href="/admin/users"
        />
        <StatCard
          label="Teachers"
          value={totals.teachers}
          icon={GraduationCap}
          href="/admin/users"
        />
        <StatCard
          label={siteConfig.terminology.courses}
          value={totals.courses}
          icon={BookOpen}
          href="/admin/courses"
        />
      </div>

      <SectionCard
        title="Waiting for approval"
        description={
          totals.pending > pending.length
            ? `The ${pending.length} oldest of ${totals.pending} requests.`
            : "Students asking to join a course, oldest first."
        }
        href="/admin/enrollments"
        linkLabel="All enrollments"
      >
        {pending.length === 0 ? (
          <EmptyState
            icon={CheckCircle}
            title="You're all caught up. No requests are waiting."
            className="py-12"
          />
        ) : (
          <ul className="divide-y divide-border">
            {pending.map((p) => {
              const name = displayName(p);
              return (
                <li
                  key={`${p.studentId}-${p.courseId}`}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar className="size-9 shrink-0">
                      {p.avatar_url && <AvatarImage src={p.avatar_url} alt="" />}
                      <AvatarFallback className="text-xs">
                        {initials(name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {p.code} · {p.title} · {formatDate(p.enrolled_at)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <form
                      action={approveEnrollmentAction.bind(
                        null,
                        p.studentId,
                        p.courseId,
                      )}
                    >
                      <Button
                        type="submit"
                        size="lg"
                        aria-label={`Approve ${name} for ${p.title}`}
                      >
                        Approve
                      </Button>
                    </form>
                    <form
                      action={declineEnrollmentAction.bind(
                        null,
                        p.studentId,
                        p.courseId,
                      )}
                    >
                      <Button
                        type="submit"
                        size="lg"
                        variant="outline"
                        aria-label={`Decline ${name} for ${p.title}`}
                      >
                        Decline
                      </Button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>
    </>
  );
}
