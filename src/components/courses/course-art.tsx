import { courseColorStyle, courseRandom } from "@/lib/course-color";
import { cn } from "@/lib/utils";

const TILE = 60;
const COLUMNS = 6;
const ROWS = 3;

/** Quarter discs, half discs and circles, drawn inside one tile at (0, 0). */
const SHAPES = [
  `M0 0H${TILE}A${TILE} ${TILE} 0 0 1 0 ${TILE}Z`,
  `M0 0H${TILE}A${TILE / 2} ${TILE / 2} 0 0 1 0 0Z`,
  `M0 ${TILE / 2}A${TILE / 2} ${TILE / 2} 0 0 1 ${TILE} ${TILE / 2}A${TILE / 2} ${TILE / 2} 0 0 1 0 ${TILE / 2}Z`,
];
const FILLS = ["var(--course-art-2)", "var(--course-art-3)", "var(--course-art-4)"];

/**
 * Generated cover for a course without a photo: a grid of simple shapes in
 * the course's own colour. Decorative, so hidden from screen readers.
 */
export function CourseArt({ code, className }: { code: string; className?: string }) {
  const random = courseRandom(code);
  const pick = <T,>(items: readonly T[]) => items[Math.floor(random() * items.length)];

  const tiles = Array.from({ length: COLUMNS * ROWS }, (_, i) => {
    const x = (i % COLUMNS) * TILE;
    const y = Math.floor(i / COLUMNS) * TILE;
    const background = random() < 0.3 ? pick(FILLS) : null;
    const shape = random() < 0.8 ? pick(SHAPES) : null;
    const fill = pick(FILLS.filter((f) => f !== background));
    const turn = Math.floor(random() * 4) * 90;
    return { x, y, background, shape, fill, turn };
  });

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${COLUMNS * TILE} ${ROWS * TILE}`}
      preserveAspectRatio="xMidYMid slice"
      style={courseColorStyle(code)}
      className={cn("course-color block bg-course-art-1", className)}
    >
      {tiles.map((t) => (
        <g key={`${t.x}-${t.y}`} transform={`translate(${t.x} ${t.y})`}>
          {t.background && <rect width={TILE} height={TILE} fill={t.background} />}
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
