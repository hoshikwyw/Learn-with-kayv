import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** One number on a dashboard home page. With `href` the whole tile is a link. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon: LucideIcon;
  href?: string;
  /** `warning` marks a number that is waiting on someone. */
  tone?: "default" | "warning";
}) {
  const card = (
    <Card
      className={cn(
        "h-full flex-row items-start justify-between gap-2 p-4 sm:p-5",
        href && "transition-shadow group-hover:surface-lift",
      )}
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
          {value}
        </p>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg",
          tone === "warning"
            ? "bg-warning/10 text-warning"
            : "bg-primary/10 text-primary",
        )}
      >
        <Icon className="size-5" aria-hidden />
      </div>
    </Card>
  );

  if (!href) return card;
  return (
    <Link
      href={href}
      className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {card}
    </Link>
  );
}
