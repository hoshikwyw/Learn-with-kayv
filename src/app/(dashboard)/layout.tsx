import { redirect } from "next/navigation";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { getCurrentUserAndProfile } from "@/lib/auth/session";
import { displayName } from "@/lib/format";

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
        <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4 self-center!" />
          <p className="truncate text-sm font-medium text-muted-foreground">
            {displayName(profile)}
          </p>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-6 p-6 md:p-8">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
