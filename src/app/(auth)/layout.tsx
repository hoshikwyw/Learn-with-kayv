import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandPanel } from "@/components/auth/brand-panel";
import { Brand } from "@/components/brand/brand";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { copyright } from "@/config/site";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <BrandPanel />

      <div className="flex min-w-0 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 px-6">
          {/* From lg up the brand panel already shows the logo. */}
          <Brand className="min-w-0 lg:hidden" />
          <Link
            href="/"
            className="hidden items-center gap-1.5 rounded-md py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:inline-flex"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Back to home
          </Link>
          <ThemeToggle />
        </header>

        <main className="flex flex-1 items-center justify-center px-6 py-10">
          <div className="w-full max-w-sm">{children}</div>
        </main>

        <footer className="px-6 py-6 text-center text-xs text-muted-foreground">
          {copyright()}
        </footer>
      </div>
    </div>
  );
}
