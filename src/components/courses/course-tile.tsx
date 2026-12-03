import { courseColorStyle, courseMonogram } from "@/lib/course-color";
import { cn } from "@/lib/utils";

/** A course's small coloured square, for lists. Its code is shown beside it. */
export function CourseTile({ code, className }: { code: string; className?: string }) {
  return (
    <span
      aria-hidden
      style={courseColorStyle(code)}
      className={cn(
        "course-color flex size-10 shrink-0 items-center justify-center rounded-lg bg-course-soft text-xs font-bold text-course-ink",
        className,
      )}
    >
      {courseMonogram(code)}
    </span>
  );
}
