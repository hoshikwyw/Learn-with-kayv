import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CourseCover } from "@/components/courses/course-cover";
import { courseColorStyle } from "@/lib/course-color";

/**
 * A course as a card. The whole card is one link; `action` sits above that
 * link, so a button inside still works on its own.
 */
export function CourseCard({
  course,
  href = `/courses/${course.id}`,
  headingLevel: Heading = "h3",
  action,
  children,
}: {
  course: {
    id: string;
    code: string;
    title: string;
    description: string | null;
    image_url: string | null;
    teacherName: string | null;
  };
  /** The public course page unless given. */
  href?: string;
  /** h2 where the cards sit straight under the page title. */
  headingLevel?: "h2" | "h3";
  action?: React.ReactNode;
  /** Shown instead of the description, e.g. progress. */
  children?: React.ReactNode;
}) {
  return (
    <article
      style={courseColorStyle(course.code)}
      className="course-color group relative flex h-full flex-col overflow-hidden surface transition-shadow duration-200 hover:surface-lift has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ring"
    >
      <CourseCover
        src={course.image_url}
        code={course.code}
        alt=""
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        zoomOnHover
      />
      <div className="flex flex-1 flex-col p-5">
        <p className="text-sm font-semibold text-course-ink">{course.code}</p>
        <Heading className="mt-1 text-lg font-semibold leading-snug">
          <Link href={href} className="outline-none after:absolute after:inset-0">
            {course.title}
          </Link>
        </Heading>
        {children ??
          (course.description && (
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {course.description}
            </p>
          ))}
        <div className="mt-auto flex min-h-8 items-center justify-between gap-3 pt-5 text-sm">
          <span className="min-w-0 truncate text-muted-foreground">
            {course.teacherName}
          </span>
          {action ? (
            <span className="relative z-10 shrink-0">{action}</span>
          ) : (
            <ArrowRight
              aria-hidden
              className="size-5 shrink-0 text-muted-foreground transition-[color,translate] group-hover:translate-x-0.5 group-hover:text-course-ink"
            />
          )}
        </div>
      </div>
    </article>
  );
}
