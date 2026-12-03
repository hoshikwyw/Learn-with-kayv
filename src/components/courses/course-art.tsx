import { courseColorStyle, courseRandom } from "@/lib/course-color";
import { cn } from "@/lib/utils";

const TILE = 60;

/** Quarter discs, half discs and circles, drawn inside one tile at (0, 0). */
const SHAPES = [
  `M0 0H${TILE}A${TILE} ${TILE} 0 0 1 0 ${TILE}Z`,
  `M0 0H${TILE}A${TILE / 2} ${TILE / 2} 0 0 1 0 0Z`,
  `M0 ${TILE / 2}A${TILE / 2} ${TILE / 2} 0 0 1 ${TILE} ${TILE / 2}A${TILE / 2} ${TILE / 2} 0 0 1 0 ${TILE / 2}Z`,
];
const FILLS = ["var(--course-art-2)", "var(--course-art-3)", "var(--course-art-4)"];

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
  const random = courseRandom(seed);
  const pick = <T,>(items: readonly T[]) => items[Math.floor(random() * items.length)];

  const tiles = Array.from({ length: columns * rows }, (_, i) => {
    const x = (i % columns) * TILE;
    const y = Math.floor(i / columns) * TILE;
    const background = random() < 0.3 ? pick(FILLS) : null;
    const shape = random() < 0.8 ? pick(SHAPES) : null;
    const fill = pick(FILLS.filter((f) => f !== background));
    const turn = Math.floor(random() * 4) * 90;
    return { x, y, background, shape, fill, turn };
  });

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${columns * TILE} ${rows * TILE}`}
      preserveAspectRatio="xMidYMid slice"
      style={style}
      className={cn("block bg-course-art-1", className)}
    >
      {tiles.map((t) => (
        <g key={`${t.x}-${t.y}`} transform={`translate(${t.x} ${t.y})`}>
          {t.background && (
            // Crisp, or hairline gaps show between neighbouring tiles.
            <rect
              width={TILE}
              height={TILE}
              fill={t.background}
              shapeRendering="crispEdges"
            />
          )}
          {t.shape && (
            <path
              d={t.shape}
              fill={t.fill}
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
