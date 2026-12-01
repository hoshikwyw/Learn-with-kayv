"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { safeRedirectPath } from "@/lib/auth/redirect";

export async function signInWithGoogleAction(formData: FormData) {
  // Where the user was headed before middleware sent them to /login.
  const next = safeRedirectPath(formData.get("redirect"));
  const callbackURL = next
    ? `/auth/callback?redirect=${encodeURIComponent(next)}`
    : "/auth/callback";

  let url: string | undefined;
  try {
    const res = await auth.api.signInSocial({
      body: {
        provider: "google",
        // After Google, Better Auth lands here; the route picks where to go.
        callbackURL,
        errorCallbackURL: "/login",
      },
      headers: await headers(),
    });
    url = res.url;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sign-in failed.";
    redirect(`/login?error=${encodeURIComponent(message)}`);
  }

  if (!url) redirect("/login?error=Sign-in%20failed.");
  redirect(url);
}

export async function signOutAction() {
  await auth.api.signOut({ headers: await headers() });
  revalidatePath("/", "layout");
  redirect("/login?toast=signed_out");
}
