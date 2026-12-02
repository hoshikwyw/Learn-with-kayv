import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, BookOpen, ImageIcon, ShieldAlert } from "lucide-react";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, courseTeachers, profiles } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { isUuid } from "@/lib/ids";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { ROLE_LABEL } from "@/config/site";
import { displayName, formatDate, initials } from "@/lib/format";

export const metadata = { title: "User details" };

const POSITION_LABEL: Record<"main" | "assistant", string> = {
  main: "Main teacher",
  assistant: "Assistant",
};

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [[profile], assignments] = await Promise.all([
    db
      .select({
        id: profiles.id,
        email: profiles.email,
        full_name: profiles.full_name,
        avatar_url: profiles.avatar_url,
        role: profiles.role,
        blocked: profiles.blocked,
        created_at: profiles.created_at,
        updated_at: profiles.updated_at,
      })
      .from(profiles)
      .where(eq(profiles.id, id))
      .limit(1),
    db
      .select({
        role: courseTeachers.role,
        assigned_at: courseTeachers.assigned_at,
        courses: {
          id: courses.id,
          title: courses.title,
          code: courses.code,
          image_url: courses.image_url,
        },
      })
      .from(courseTeachers)
      .innerJoin(courses, eq(courses.id, courseTeachers.course_id))
      .where(eq(courseTeachers.teacher_id, id))
      .orderBy(asc(courses.title)),
  ]);

  if (!profile) notFound();

  const courseList = assignments;

  const name = displayName(profile);
  const canTeach = profile.role === "teacher" || profile.role === "admin";

  return (
    <>
      {/* Back */}
      <div>
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1.5 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" />
          All users
        </Link>
      </div>

      {/* Profile header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
        <Avatar className="size-20 text-2xl">
          {profile.avatar_url && (
            <AvatarImage src={profile.avatar_url} alt={name} />
          )}
          <AvatarFallback>{initials(name)}</AvatarFallback>
        </Avatar>

        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{name}</h1>
            {profile.blocked && (
              <Badge variant="destructive" className="gap-1">
                <ShieldAlert className="size-3" />
                Blocked
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{profile.email}</p>
          <div className="flex items-center gap-2">
            <Badge variant={profile.role === "admin" ? "default" : "secondary"}>
              {ROLE_LABEL[profile.role]}
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Info card */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              Account info
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <Row label="Full name" value={profile.full_name ?? "—"} />
            <Row label="Email" value={profile.email} />
            <Row label="Role" value={ROLE_LABEL[profile.role]} />
            <Row
              label="Status"
              value={profile.blocked ? "Blocked" : "Active"}
              valueClassName={profile.blocked ? "text-destructive" : "text-success"}
            />
            <Row
              label="Joined"
              value={formatDate(profile.created_at)}
            />
          </CardContent>
        </Card>

        {/* Courses card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="size-4 text-muted-foreground" />
              Course assignments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!canTeach ? (
              <p className="text-sm text-muted-foreground">
                Students are not assigned to courses as instructors.
              </p>
            ) : courseList.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Not assigned to any courses yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {courseList.map((a) => {
                  const course = a.courses;
                  return (
                    <li key={course.id}>
                      <Link
                        href={`/admin/courses/${course.id}`}
                        className="group flex items-center gap-4 rounded-md px-2 py-3 -mx-2 transition hover:bg-muted/60"
                      >
                        {/* Thumbnail */}
                        <div className="relative size-12 shrink-0 overflow-hidden rounded-md border bg-muted">
                          {course.image_url ? (
                            <Image
                              src={course.image_url}
                              alt={course.title}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-muted-foreground">
                              <ImageIcon className="size-4" />
                            </div>
                          )}
                        </div>

                        {/* Details */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                              {course.code}
                            </span>
                            <span className="truncate font-medium">{course.title}</span>
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Assigned{" "}
                            {formatDate(a.assigned_at)}
                          </p>
                        </div>

                        {/* Position badge */}
                        <Badge
                          variant={a.role === "main" ? "default" : "secondary"}
                          className="shrink-0"
                        >
                          {POSITION_LABEL[a.role]}
                        </Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Row({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={valueClassName}>{value}</span>
    </div>
  );
}
