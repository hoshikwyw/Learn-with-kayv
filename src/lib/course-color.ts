/**
 * Every course has its own colour and generated cover art, derived from its
 * code. Nothing is stored: the same code always gives the same result, on the
 * server and in the browser. The colours themselves are `.course-color` in
 * globals.css, which reads `--course-h`.
 */

/** Hues (OKLCH degrees) far enough apart to tell neighbours apart. */
const HUES = [20, 55, 130, 165, 205, 245, 290, 340] as const;

/** FNV-1a: small, stable, and spreads similar codes (MATH101, MATH102). */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // Final mix, so the low bits used by `%` depend on every character.
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return h >>> 0;
}

/** A course's hue, in OKLCH degrees. */
export function courseHue(code: string): number {
  return HUES[hash(code) % HUES.length];
}

/** Spread onto an element that also has the `course-color` class. */
export function courseColorStyle(code: string): React.CSSProperties {
  return { "--course-h": courseHue(code) } as React.CSSProperties;
}

/** A repeatable stream of numbers in [0, 1) for drawing a course's cover. */
export function courseRandom(code: string): () => number {
  let state = hash(`${code}/cover`);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** "MATH-101" → "MA": what a course's small tile shows. */
export function courseMonogram(code: string): string {
  return (code.match(/[\p{L}\p{N}]/gu) ?? ["?"]).slice(0, 2).join("").toUpperCase();
}
