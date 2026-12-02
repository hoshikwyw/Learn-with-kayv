import type { Metadata } from "next";
import { GoogleSignIn } from "@/components/auth/google-sign-in";
import { BrandMark } from "@/components/brand/brand";
import { ROLE_LABEL, siteConfig } from "@/config/site";
import { safeRedirectPath } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const { redirect } = await searchParams;
  const redirectTo = safeRedirectPath(redirect);

  return (
    <div className="space-y-8">
      <div className="flex flex-col items-center text-center">
        <BrandMark
          variant="boxed"
          className="mb-5 hidden size-12 rounded-xl lg:flex [&_svg]:size-6"
        />
        <h1 className="text-balance text-2xl font-bold tracking-tight">
          Welcome to {siteConfig.name}
        </h1>
        <p className="mt-2 text-pretty text-sm text-muted-foreground">
          {redirectTo
            ? "Sign in to continue to the page you asked for."
            : "Sign in with your Google account to continue."}
        </p>
      </div>

      <GoogleSignIn label="Continue with Google" redirectTo={redirectTo} />

      <dl className="space-y-3 rounded-xl border border-border/60 bg-muted/40 p-4 text-sm">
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
