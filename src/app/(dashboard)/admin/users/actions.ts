"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, sessions } from "@/db/schema";
import { authorize } from "@/lib/auth/guards";
import type { ActionState } from "@/lib/actions/state";
import type { Role } from "@/types/db";

export async function createUserAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  // Defense in depth: middleware gates /admin/*, but a Server Action is a POST
  // endpoint that can be invoked directly — this is the only check standing
  // between a non-admin and creating an admin.
  const auth = await authorize("admin");
  if (!auth.ok) return { error: auth.error };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const fullName = String(formData.get("full_name") ?? "").trim();
  const role = String(formData.get("role") ?? "") as Role;

  if (!email || !fullName) {
    return { error: "Email and full name are required." };
  }
  if (role !== "teacher" && role !== "admin") {
    return { error: "Role must be teacher or admin." };
  }

  // `email_verified: true` lets the person's first Google sign-in with this
  // exact address link to this row (see account linking in lib/auth/auth.ts).
  const created = await db
    .insert(profiles)
    .values({ email, full_name: fullName, role, email_verified: true })
    .onConflictDoNothing({ target: profiles.email })
    .returning({ id: profiles.id });

  if (created.length === 0) {
    return { error: `An account for ${email} already exists.` };
  }

  revalidatePath("/admin/users");
  return {
    success: `${email} created as ${role}. Tell them to sign in with Google using this exact email.`,
  };
}

export async function toggleBlockUserAction(
  targetId: string,
  block: boolean,
): Promise<ActionState> {
  const auth = await authorize("admin");
  if (!auth.ok) return { error: auth.error };
  if (targetId === auth.user.id) {
    return { error: "You cannot block your own account." };
  }

  const updated = await db.transaction(async (tx) => {
    const rows = await tx
      .update(profiles)
      .set({ blocked: block })
      .where(eq(profiles.id, targetId))
      .returning({ id: profiles.id });
    // Blocking signs them out everywhere; the session-create hook in
    // lib/auth/auth.ts stops them signing back in.
    if (block && rows.length > 0) {
      await tx.delete(sessions).where(eq(sessions.user_id, targetId));
    }
    return rows;
  });

  if (updated.length === 0) return { error: "User not found." };

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${targetId}`);
  return { success: `Account ${block ? "blocked" : "unblocked"} successfully.` };
}
