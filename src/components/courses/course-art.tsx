import { courseColorStyle } from "@/lib/course-color";
import { artTiles, TILE } from "@/lib/shape-art";
import { cn } from "@/lib/utils";

const shade = (n: number) => `var(--course-art-${n})`;

/**
 * A grid of simple shapes, always the same for the same `seed`. The shades
 * come from whichever of `.course-color` or `.brand-art` it sits in.
 * Decorative, so hidden from screen readers.
 */
function ShapeArt({
  seed,
  columns,
  rows,
  className,
  style,
}: {
  seed: string;
  columns: number;
  rows: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${columns * TILE} ${rows * TILE}`}
      preserveAspectRatio="xMidYMid slice"
      style={style}
      className={cn("block bg-course-art-1", className)}
    >
      {artTiles(seed, columns, rows).map((t) => (
        <g key={`${t.x}-${t.y}`} transform={`translate(${t.x} ${t.y})`}>
          {t.background && (
            // Crisp, or hairline gaps show between neighbouring tiles.
            <rect
              width={TILE}
              height={TILE}
              fill={shade(t.background)}
              shapeRendering="crispEdges"
            />
          )}
          {t.shape && (
            <path
              d={t.shape}
              fill={shade(t.fill)}
              transform={`rotate(${t.turn} ${TILE / 2} ${TILE / 2})`}
            />
          )}
        </g>
      ))}
    </svg>
  );
}

/** Generated cover for a course without a photo, in the course's own colour. */
export function CourseArt({ code, className }: { code: string; className?: string }) {
  return (
    <ShapeArt
      seed={code}
      columns={6}
      rows={3}
      style={courseColorStyle(code)}
      className={cn("course-color", className)}
    />
  );
}

/** The same shapes in the brand colour, for the public site and sign-in page. */
export function BrandArt({
  columns,
  rows,
  className,
}: {
  columns: number;
  rows: number;
  className?: string;
}) {
  return (
    <ShapeArt
      seed="brand"
      columns={columns}
      rows={rows}
      className={cn("brand-art", className)}
    />
  );
}
