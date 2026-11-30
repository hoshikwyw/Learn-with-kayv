import { desc } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import type { Profile } from "@/types/db";
import { UsersPageClient } from "./users-tabs";
import { PageHeader } from "@/components/layout/page-header";

export const metadata = { title: "Users" };

export default async function AdminUsersPage() {
  const { user } = await requireAdmin();

  const all: Profile[] = await db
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
    .orderBy(desc(profiles.created_at));

  return (
    <>
      <PageHeader
        title="Users"
        description="Everyone enrolled or working in the school."
      />

      <UsersPageClient
        admins={all.filter((u) => u.role === "admin")}
        teachers={all.filter((u) => u.role === "teacher")}
        students={all.filter((u) => u.role === "student")}
        currentUserId={user.id}
      />
    </>
  );
}
