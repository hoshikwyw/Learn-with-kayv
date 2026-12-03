import type { Metadata } from "next";
import { GoogleSignIn } from "@/components/auth/google-sign-in";
import { ROLE_LABEL, siteConfig } from "@/config/site";
import { safeRedirectPath } from "@/lib/auth/redirect";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const { redirect } = await searchParams;
  const redirectTo = safeRedirectPath(redirect);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-balance text-3xl font-extrabold tracking-tight">
          Welcome to <span className="inline-block">{siteConfig.name}</span>
        </h1>
        <p className="mt-3 text-pretty text-muted-foreground">
          {redirectTo
            ? "Sign in to continue to the page you asked for."
            : "Sign in with your Google account to continue."}
        </p>
      </div>

      <GoogleSignIn label="Continue with Google" redirectTo={redirectTo} />

      <dl className="space-y-4 border-t pt-6 text-sm">
        <div>
          <dt className="font-medium">New here?</dt>
          <dd className="mt-0.5 text-muted-foreground">
            Your {ROLE_LABEL.student.toLowerCase()} account is created the first
            time you sign in.
          </dd>
        </div>
        <div>
          <dt className="font-medium">
            {ROLE_LABEL.teacher} or {ROLE_LABEL.admin.toLowerCase()}?
          </dt>
          <dd className="mt-0.5 text-muted-foreground">
            An existing {ROLE_LABEL.admin.toLowerCase()} needs to add you.
          </dd>
        </div>
      </dl>
    </div>
  );
}
