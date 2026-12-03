import { courseRandom } from "@/lib/course-color";

/**
 * The geometry of the generated art: a grid of quarter discs, half discs and
 * circles, always the same for the same seed. Drawn by `CourseArt`/`BrandArt`
 * on pages and by `lib/share-image` for link previews.
 */

export const TILE = 60;

/** Paths inside one tile at (0, 0). */
const SHAPES = [
  `M0 0H${TILE}A${TILE} ${TILE} 0 0 1 0 ${TILE}Z`,
  `M0 0H${TILE}A${TILE / 2} ${TILE / 2} 0 0 1 0 0Z`,
  `M0 ${TILE / 2}A${TILE / 2} ${TILE / 2} 0 0 1 ${TILE} ${TILE / 2}A${TILE / 2} ${TILE / 2} 0 0 1 0 ${TILE / 2}Z`,
];

/** Shade 1 is the ground behind the tiles; these go on top. */
export type Shade = 2 | 3 | 4;
const SHADES: readonly Shade[] = [2, 3, 4];

export type ArtTile = {
  x: number;
  y: number;
  background: Shade | null;
  shape: string | null;
  fill: Shade;
  /** Degrees, around the middle of the tile. */
  turn: number;
};

export function artTiles(seed: string, columns: number, rows: number): ArtTile[] {
  const random = courseRandom(seed);
  const pick = <T,>(items: readonly T[]) => items[Math.floor(random() * items.length)];

  // The order of the random() calls decides every existing cover. Keep it.
  return Array.from({ length: columns * rows }, (_, i) => {
    const x = (i % columns) * TILE;
    const y = Math.floor(i / columns) * TILE;
    const background = random() < 0.3 ? pick(SHADES) : null;
    const shape = random() < 0.8 ? pick(SHAPES) : null;
    const fill = pick(SHADES.filter((f) => f !== background));
    const turn = Math.floor(random() * 4) * 90;
    return { x, y, background, shape, fill, turn };
  });
}
