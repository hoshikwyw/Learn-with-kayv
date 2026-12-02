import {
  BookOpen,
  ChartNoAxesColumn,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Brand, BrandIcon } from "@/components/brand/brand";
import { siteConfig } from "@/config/site";

const { course, courses, lessons } = siteConfig.terminology;

const HIGHLIGHTS: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: BookOpen,
    title: `Your ${lessons.toLowerCase()}`,
    body: `See what each ${course.toLowerCase()} covers before you start.`,
  },
  {
    icon: ChartNoAxesColumn,
    title: "Your grades",
    body: "See results as soon as they are recorded.",
  },
  {
    icon: Users,
    title: `Your ${courses.toLowerCase()}`,
    body: "Request a place and follow your enrollment.",
  },
];

/**
 * The branded half of the sign-in screen. Desktop only: on small screens the
 * form comes first and the header shows the logo instead.
 *
 * Solid brand colour in light mode; a dark tint of it in dark mode, where the
 * lightened primary would be glaring at this size.
 */
export function BrandPanel() {
  return (
    <aside
      aria-label={`About ${siteConfig.name}`}
      className="relative isolate hidden flex-col justify-between gap-12 overflow-hidden bg-primary p-10 text-primary-foreground dark:border-r dark:border-border/60 dark:bg-primary/10 dark:text-foreground lg:flex xl:p-14"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-24 -top-24 size-96 rounded-full bg-current/10 blur-3xl dark:bg-primary/20" />
        <BrandIcon
          strokeWidth={1}
          className="absolute -bottom-20 -right-16 size-96 opacity-10 dark:text-primary"
        />
      </div>

      <Brand className="self-start [&_svg]:text-current dark:[&_svg]:text-primary" />

      <div className="max-w-lg">
        <p className="text-balance text-3xl font-bold tracking-tight xl:text-4xl">
          Everything for your classes, in one place.
        </p>
        <ul className="mt-10 space-y-6">
          {HIGHLIGHTS.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex items-start gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-current/15 dark:bg-primary/15 dark:text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="text-sm opacity-85">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <p className="text-sm opacity-85">{siteConfig.tagline}</p>
    </aside>
  );
}
