import { siteConfig, type ThemePreset } from "@/config/site";
import { courseHue } from "@/lib/course-color";

/**
 * Colours for pictures drawn outside the browser (link previews, the tab
 * icon), where globals.css and OKLCH aren't available. The numbers repeat
 * globals.css, light mode: change a colour there and change it here.
 */

/** OKLCH → "#rrggbb", clamped to what a screen can show. */
export function oklch(l: number, c: number, h: number): string {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const channels = [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ].map((v) => {
    const x = Math.min(1, Math.max(0, v));
    const srgb = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
    return Math.round(srgb * 255)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${channels.join("")}`;
}

/** `--brand-h` and `--brand-c` of each preset, and `--brand-l` where it differs. */
const BRAND: Record<ThemePreset, { h: number; c: number; l?: number }> = {
  indigo: { h: 265, c: 0.17 },
  blue: { h: 240, c: 0.16 },
  teal: { h: 195, c: 0.12 },
  emerald: { h: 158, c: 0.13 },
  violet: { h: 300, c: 0.17 },
  rose: { h: 15, c: 0.16 },
  amber: { h: 70, c: 0.14 },
  neutral: { h: 265, c: 0, l: 0.205 },
};

export type ShareColors = {
  background: string;
  text: string;
  accent: string;
  /** Art shades 1–4. */
  art: readonly [string, string, string, string];
};

const { h, c, l = 0.52 } = BRAND[siteConfig.theme] ?? BRAND.indigo;

/** `--primary`, and the `.brand-art` shades. */
export const BRAND_COLORS: ShareColors = {
  background: oklch(0.972, Math.min(c, 0.006), h),
  text: oklch(0.145, Math.min(c, 0.006), h),
  accent: oklch(l, c, h),
  art: [oklch(0.6, c, h), oklch(0.73, c * 0.7, h), oklch(0.89, c * 0.35, h), oklch(0.4, c * 0.8, h)],
};

/** `.course-color` for one course. */
export function courseShareColors(code: string): ShareColors {
  const hue = courseHue(code);
  return {
    background: oklch(0.94, 0.04, hue),
    text: BRAND_COLORS.text,
    accent: oklch(0.42, 0.12, hue),
    art: [oklch(0.62, 0.14, hue), oklch(0.75, 0.12, hue), oklch(0.89, 0.06, hue), oklch(0.45, 0.11, hue)],
  };
}
