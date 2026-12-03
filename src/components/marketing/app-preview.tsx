import { BrandArt, CourseArt } from "@/components/courses/course-art";
import { CourseTile } from "@/components/courses/course-tile";
import { LessonProgress } from "@/components/lessons/lesson-progress";
import { siteConfig } from "@/config/site";

/** Sample data. Not the school's own courses, so no real class is misquoted. */
const TODAY = [
  { code: "MATH101", title: "Mathematics", time: "08:30–09:30" },
  { code: "BIO101", title: "Biology", time: "10:00–11:00" },
  { code: "HIST1", title: "World history", time: "13:30–14:30" },
];

/**
 * The homepage picture: pieces of a student's dashboard over the brand art.
 * One image to screen readers, with nothing inside it to tab to.
 */
export function AppPreview() {
  const { lessons } = siteConfig.terminology;

  return (
    <div
      role="img"
      aria-label={`Example of a student's dashboard: today's classes, ${lessons.toLowerCase()} done and a recent grade.`}
      className="relative isolate mx-auto w-full max-w-xl lg:max-w-none"
    >
      <BrandArt
        columns={6}
        rows={6}
        className="absolute inset-y-0 right-0 -z-10 h-full w-full rounded-3xl"
      />
      <div
        aria-hidden
        className="flex flex-col gap-4 px-5 py-10 text-sm sm:px-12 sm:py-14 lg:px-10 xl:px-14"
      >
        <div className="surface surface-lift overflow-hidden">
          <p className="border-b px-5 py-3.5 text-base font-semibold">Today</p>
          <ul className="divide-y divide-border">
            {TODAY.map((c) => (
              <li key={c.code} className="flex items-center gap-3 px-5 py-3">
                <CourseTile code={c.code} />
                <span className="min-w-0 flex-1 truncate font-medium">{c.title}</span>
                <span className="shrink-0 font-semibold tabular-nums">{c.time}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid grid-cols-[1.5fr_1fr] gap-4">
          <div className="surface surface-lift overflow-hidden">
            <CourseArt code="BIO101" className="h-16 w-full" />
            <div className="p-4">
              <p className="truncate font-semibold">Biology</p>
              <LessonProgress done={4} total={6} className="mt-2" />
            </div>
          </div>
          <div className="surface surface-lift flex flex-col justify-between p-4">
            <p className="text-xs text-muted-foreground">Latest grade</p>
            <div>
              <p className="text-4xl font-bold tracking-tight tabular-nums">92</p>
              <p className="truncate font-medium">Mathematics</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
