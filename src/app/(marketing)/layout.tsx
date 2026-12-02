import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Brand } from "@/components/brand/brand";
import { MobileNav } from "@/components/marketing/mobile-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { siteConfig } from "@/config/site";
import { displayName, initials } from "@/lib/format";
import { getCurrentUserAndProfile } from "@/lib/auth/session";
import { ROLE_HOME } from "@/types/db";

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await getCurrentUserAndProfile();

  const dashboardHref = profile ? ROLE_HOME[profile.role] : null;

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:shadow-md"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-6">
          <Brand />

          <nav
            aria-label="Main"
            className="hidden items-center gap-1 text-sm font-medium md:flex"
          >
            {siteConfig.marketingNav.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-md px-3 py-2 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {profile && dashboardHref ? (
              <>
                <Button
                  size="lg"
                  className="hidden sm:inline-flex"
                  render={<Link href={dashboardHref} />}
                >
                  <LayoutDashboard className="size-4" />
                  Dashboard
                </Button>
                <Link
                  href={dashboardHref}
                  className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={`Signed in as ${displayName(profile)}. Go to dashboard`}
                  title={`Signed in as ${displayName(profile)}`}
                >
                  <Avatar className="size-8">
                    {profile.avatar_url && (
                      <AvatarImage src={profile.avatar_url} alt="" />
                    )}
                    <AvatarFallback>
                      {initials(displayName(profile))}
                    </AvatarFallback>
                  </Avatar>
                </Link>
              </>
            ) : (
              <Button
                size="lg"
                className="hidden px-4 sm:inline-flex"
                render={<Link href="/login" />}
              >
                Sign in
              </Button>
            )}
            <MobileNav
              links={siteConfig.marketingNav}
              dashboardHref={dashboardHref}
            />
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
        {children}
      </main>

      <SiteFooter />
    </div>
  );
}
