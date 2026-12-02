"use client";

import { useState } from "react";
import Link from "next/link";
import { LayoutDashboard, LogIn, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Brand } from "@/components/brand/brand";
import type { NavLink } from "@/config/site";

/**
 * The marketing nav on small screens. The desktop links are `hidden md:flex`,
 * so without this phones had no way to reach About / Courses / News.
 */
export function MobileNav({
  links,
  dashboardHref,
}: {
  links: NavLink[];
  dashboardHref: string | null;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="size-10 md:hidden"
            aria-label="Open menu"
          />
        }
      >
        <Menu className="size-5" />
      </SheetTrigger>
      <SheetContent side="right" className="w-72 p-0">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <Brand href={null} />
        </SheetHeader>
        <nav className="flex flex-col p-3" aria-label="Main">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={close}
              className="rounded-md px-3 py-3 text-base font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto border-t p-4">
          {dashboardHref ? (
            <Button
              className="w-full"
              render={<Link href={dashboardHref} onClick={close} />}
            >
              <LayoutDashboard className="size-4" />
              Go to dashboard
            </Button>
          ) : (
            <Button
              className="w-full"
              render={<Link href="/login" onClick={close} />}
            >
              <LogIn className="size-4" />
              Sign in
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
