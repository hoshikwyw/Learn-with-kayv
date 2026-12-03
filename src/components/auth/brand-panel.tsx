import {
  BookOpen,
  CalendarDays,
  ChartNoAxesColumn,
  type LucideIcon,
} from "lucide-react";
import { Brand } from "@/components/brand/brand";
import { BrandArt } from "@/components/courses/course-art";
import { siteConfig } from "@/config/site";

const { lessons } = siteConfig.terminology;

const HIGHLIGHTS: { icon: LucideIcon; text: string }[] = [
  { icon: CalendarDays, text: "See which classes you have today" },
  { icon: BookOpen, text: `Pick up your ${lessons.toLowerCase()} where you left off` },
  { icon: ChartNoAxesColumn, text: "Check your grades as they are recorded" },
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
      className="hidden flex-col overflow-hidden bg-primary text-primary-foreground dark:bg-primary/10 dark:text-foreground lg:flex"
    >
      <div className="flex flex-1 flex-col gap-12 p-10 xl:p-14">
        <Brand className="self-start [&_svg]:text-current dark:[&_svg]:text-primary" />

        <div className="my-auto max-w-lg">
          <p className="text-balance text-4xl font-extrabold leading-[1.1] tracking-tight xl:text-5xl">
            Everything for your classes, in one place.
          </p>
          <ul className="mt-8 space-y-4 text-lg">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3.5">
                <Icon
                  className="mt-0.5 size-6 shrink-0 dark:text-primary"
                  aria-hidden
                />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="relative h-[34svh] shrink-0">
        <BrandArt columns={8} rows={4} className="absolute inset-0 size-full" />
      </div>
    </aside>
  );
}
