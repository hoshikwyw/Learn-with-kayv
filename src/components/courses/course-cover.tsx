import Image from "next/image";
import { CourseArt } from "@/components/courses/course-art";
import { cn } from "@/lib/utils";

/** A course's photo in a 16:9 box, or its generated art when it has none. */
export function CourseCover({
  src,
  code,
  alt,
  sizes = "(max-width: 768px) 100vw, 33vw",
  zoomOnHover = false,
  priority = false,
  className,
}: {
  src: string | null | undefined;
  /** The course code: decides the colour and pattern of the art. */
  code: string;
  alt: string;
  /** `next/image` sizes hint — set it to match the grid the card sits in. */
  sizes?: string;
  /** Scale slightly when an ancestor with `group` is hovered. */
  zoomOnHover?: boolean;
  /** Set for an image visible without scrolling. */
  priority?: boolean;
  className?: string;
}) {
  const zoom =
    zoomOnHover && "transition-transform duration-300 group-hover:scale-[1.03]";

  return (
    <div
      className={cn(
        "relative aspect-[16/9] w-full overflow-hidden bg-muted",
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className={cn("object-cover", zoom)}
        />
      ) : (
        <CourseArt code={code} className={cn("size-full", zoom)} />
      )}
    </div>
  );
}
