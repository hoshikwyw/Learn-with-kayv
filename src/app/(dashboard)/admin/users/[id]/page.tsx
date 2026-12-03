import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  courses,
  courseTeachers,
  profiles,
  studentEnrollments,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { isUuid } from "@/lib/ids";
import { CourseTile } from "@/components/courses/course-tile";
import { Panel } from "@/components/dashboard/panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { ROLE_LABEL, siteConfig } from "@/config/site";
import { displayName, formatDate, initials } from "@/lib/format";
import { BlockToggleButton } from "../user-row-actions";

export const metadata = { title: "User details" };

const LINK_BADGE = {
  main: { label: "Main teacher", variant: "default" },
  assistant: { label: "Assistant", variant: "secondary" },
  approved: { label: "Enrolled", variant: "success" },
  pending: { label: "Pending", variant: "warning" },
  declined: { label: "Declined", variant: "destructive" },
} as const;

const courseColumns = {
  id: courses.id,
  title: courses.title,
  code: courses.code,
};

/** Courses someone teaches, and how. */
function getTaught(userId: string) {
  return db
    .select({
      ...courseColumns,
      link: courseTeachers.role,
      since: courseTeachers.assigned_at,
    })
    .from(courseTeachers)
    .innerJoin(courses, eq(courses.id, courseTeachers.course_id))
    .where(eq(courseTeachers.teacher_id, userId))
    .orderBy(asc(courses.title));
}

/** Courses a student has asked to join, whatever came of it. */
function getJoined(userId: string) {
  return db
    .select({
      ...courseColumns,
      link: studentEnrollments.status,
      since: studentEnrollments.enrolled_at,
    })
    .from(studentEnrollments)
    .innerJoin(courses, eq(courses.id, studentEnrollments.course_id))
    .where(eq(studentEnrollments.student_id, userId))
    .orderBy(asc(courses.title));
}

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user: me } = await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [profile] = await db
    .select({
      id: profiles.id,
      email: profiles.email,
      full_name: profiles.full_name,
      avatar_url: profiles.avatar_url,
      role: profiles.role,
      blocked: profiles.blocked,
      created_at: profiles.created_at,
    })
    .from(profiles)
    .where(eq(profiles.id, id))
    .limit(1);
  if (!profile) notFound();

  const isStudent = profile.role === "student";
  const list = isStudent ? await getJoined(id) : await getTaught(id);

  const name = displayName(profile);
  const coursesWord = siteConfig.terminology.courses.toLowerCase();

  return (
    <>
      <div>
        <Button variant="ghost" size="sm" render={<Link href="/admin/users" />}>
          <ArrowLeft className="size-4" />
          All users
        </Button>
      </div>

      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
        <Avatar className="size-20 text-2xl">
          {profile.avatar_url && <AvatarImage src={profile.avatar_url} alt="" />}
          <AvatarFallback>{initials(name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-words text-2xl font-bold tracking-tight sm:text-[1.75rem] sm:leading-9">
              {name}
            </h1>
            <Badge variant="secondary">{ROLE_LABEL[profile.role]}</Badge>
            {profile.blocked && <Badge variant="destructive">Blocked</Badge>}
          </div>
          <p className="mt-1 break-words text-sm text-muted-foreground">
            {profile.email} · Joined {formatDate(profile.created_at)}
          </p>
        </div>
        {profile.id !== me.id && (
          <BlockToggleButton
            userId={profile.id}
            name={name}
            blocked={profile.blocked ?? false}
          />
        )}
      </div>

      <Panel title={siteConfig.terminology.courses} count={list.length} flush>
        {list.length === 0 ? (
          <p className="px-5 py-8 text-muted-foreground">
            {isStudent
              ? `Hasn't asked to join any ${coursesWord} yet.`
              : `Not assigned to any ${coursesWord} yet.`}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {list.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/admin/courses/${c.id}`}
                  className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <CourseTile code={c.code} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{c.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {c.code} · {isStudent ? "Asked on" : "Assigned"}{" "}
                      {formatDate(c.since)}
                    </p>
                  </div>
                  <Badge variant={LINK_BADGE[c.link].variant}>
                    {LINK_BADGE[c.link].label}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
