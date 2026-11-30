import { Users, BookOpen, GraduationCap } from "lucide-react";
import { count, sql } from "drizzle-orm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { PageHeader } from "@/components/layout/page-header";

export const metadata = { title: "Admin dashboard" };

export default async function AdminOverviewPage() {
  await requireAdmin();

  // One round-trip for all three numbers.
  const [totals] = await db
    .select({
      users: count(),
      teachers: sql<number>`count(*) filter (where ${profiles.role} = 'teacher')`.mapWith(Number),
      students: sql<number>`count(*) filter (where ${profiles.role} = 'student')`.mapWith(Number),
    })
    .from(profiles);

  const stats = [
    { label: "Total users", value: totals?.users ?? 0, icon: Users },
    { label: "Teachers", value: totals?.teachers ?? 0, icon: GraduationCap },
    { label: "Students", value: totals?.students ?? 0, icon: BookOpen },
  ];

  return (
    <>
      <PageHeader
        title="Admin dashboard"
        description="A snapshot of the school."
      />

      <div className="grid gap-4 md:grid-cols-3">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {s.label}
                </CardTitle>
                <Icon className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tracking-tight">
                  {s.value}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
