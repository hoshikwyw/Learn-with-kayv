import { redirect } from "next/navigation";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Brand } from "@/components/brand/brand";
import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { getCurrentUserAndProfile } from "@/lib/auth/session";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await getCurrentUserAndProfile();

  // Middleware already enforces both, but belt-and-suspenders for direct hits.
  if (!profile) redirect("/login");
  if (profile.blocked) redirect("/login?error=account_blocked");

  return (
    <SidebarProvider>
      <AppSidebar profile={profile} />
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 bg-sidebar/85 px-4 backdrop-blur md:px-6">
          <SidebarTrigger className="-ml-1" />
          {/* The sidebar, with the logo, is closed on phones. */}
          <Brand href={null} className="md:hidden" nameClassName="text-base" />
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-6 px-4 pb-10 pt-2 sm:px-6 md:px-8">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
