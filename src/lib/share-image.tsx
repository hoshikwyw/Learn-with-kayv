import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";
import { brandIconUri, svgDataUri } from "@/lib/brand-icon-svg";
import { BRAND_COLORS, type ShareColors } from "@/lib/share-colors";
import { artTiles, TILE } from "@/lib/shape-art";

/* eslint-disable @next/next/no-img-element -- drawn to a PNG, not a page */

/** What Facebook, Messenger, Viber and the rest expect. */
export const SHARE_SIZE = { width: 1200, height: 630 };

const COLUMNS = 4;
const ROWS = 5;

/**
 * True when the picture can spell `text`. The font is Latin only, and the
 * renderer can't join up scripts like Burmese, which would come out as boxes.
 * The link card shows the same text next to the picture anyway.
 */
function canDraw(text: string): boolean {
  return /^[\u0020-\u024f\u2010-\u2026]*$/.test(text);
}

function artUri(seed: string, art: ShareColors["art"]): string {
  const tiles = artTiles(seed, COLUMNS, ROWS)
    .map(({ x, y, background, shape, fill, turn }) => {
      const ground = background
        ? `<rect width="${TILE}" height="${TILE}" fill="${art[background - 1]}" shape-rendering="crispEdges"/>`
        : "";
      const piece = shape
        ? `<path d="${shape}" fill="${art[fill - 1]}" transform="rotate(${turn} ${TILE / 2} ${TILE / 2})"/>`
        : "";
      return `<g transform="translate(${x} ${y})">${ground}${piece}</g>`;
    })
    .join("");
  const [w, h] = [COLUMNS * TILE, ROWS * TILE];
  return svgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 3}" height="${h * 3}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${art[0]}"/>${tiles}</svg>`,
  );
}

const font = (file: string) =>
  readFile(path.join(process.cwd(), "src/assets/fonts", file));

/** The picture a link to this site shows when it is shared. */
export async function shareImage({
  title,
  label,
  seed = "brand",
  colors = BRAND_COLORS,
  cacheSeconds = 3600,
}: {
  title: string;
  /** Small line above the title. */
  label?: string;
  /** Decides the pattern. */
  seed?: string;
  colors?: ShareColors;
  cacheSeconds?: number;
}): Promise<ImageResponse> {
  const [semiBold, extraBold] = await Promise.all([
    font("PlusJakartaSans-SemiBold.ttf"),
    font("PlusJakartaSans-ExtraBold.ttf"),
  ]);
  // A title it can't spell gives its place to the label.
  const heading = [title, label ?? ""].find(canDraw) ?? "";
  const small = label && label !== heading && canDraw(label) ? label : null;
  const size = heading.length <= 30 ? 76 : heading.length <= 60 ? 62 : 50;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: colors.background,
          color: colors.text,
          fontFamily: "Jakarta",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: 720,
            padding: "64px 56px 64px 72px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            <img src={brandIconUri(colors.accent)} width={52} height={52} alt="" />
            {canDraw(siteConfig.name) && (
              <div style={{ marginLeft: 16, fontSize: 34, fontWeight: 600 }}>
                {siteConfig.name}
              </div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {small && (
              <div
                style={{
                  marginBottom: 14,
                  fontSize: 32,
                  fontWeight: 600,
                  color: colors.accent,
                }}
              >
                {small}
              </div>
            )}
            {heading && (
              <div
                style={{
                  display: "block",
                  fontSize: size,
                  fontWeight: 800,
                  lineHeight: 1.1,
                  letterSpacing: "-0.03em",
                  lineClamp: 5,
                }}
              >
                {heading}
              </div>
            )}
          </div>
        </div>
        <img
          src={artUri(seed, colors.art)}
          width={480}
          height={630}
          style={{ objectFit: "cover" }}
          alt=""
        />
      </div>
    ),
    {
      ...SHARE_SIZE,
      fonts: [
        { name: "Jakarta", data: semiBold, weight: 600 },
        { name: "Jakarta", data: extraBold, weight: 800 },
      ],
      headers: {
        "Cache-Control": `public, max-age=${cacheSeconds}, s-maxage=${cacheSeconds}`,
      },
    },
  );
}

/** The brand icon on its colour, for browser tabs and phone home screens. */
export function brandIconImage(size: number, rounded: boolean): ImageResponse {
  const inner = Math.round(size * 0.7);
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          background: BRAND_COLORS.accent,
          borderRadius: rounded ? size * 0.22 : 0,
        }}
      >
        <img src={brandIconUri("#ffffff")} width={inner} height={inner} alt="" />
      </div>
    ),
    { width: size, height: size },
  );
}
