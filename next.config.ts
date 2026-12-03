import type { NextConfig } from "next";

/**
 * Apps that read a page's title and picture without running its scripts, so
 * they need those in the first piece of HTML. Next's own list (html-bots.js)
 * plus Viber, Telegram, LINE and Zalo.
 */
const LINK_PREVIEW_BOTS =
  /Viber|TelegramBot|\bLine\/|Zalo|[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight/i;

const nextConfig: NextConfig = {
  htmlLimitedBots: LINK_PREVIEW_BOTS,
  // Read from disk when a link preview is drawn, so they must ship with it.
  outputFileTracingIncludes: {
    "/preview.png": ["./src/assets/fonts/*.ttf"],
    "/courses/[id]/preview.png": ["./src/assets/fonts/*.ttf"],
  },
  experimental: {
    serverActions: {
      // Server-action POST bodies (default 1 MB). Matches Vercel's own 4.5 MB
      // request cap — anything larger never reaches the app there anyway.
      // Per-image limits (≤ 4 MB) live in src/config/uploads.ts.
      bodySizeLimit: "4.5mb",
    },
  },
  images: {
    // Allow Vercel Blob public URLs (src/lib/storage.ts) through next/image
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
      {
        // Google avatar URLs (default for OAuth users until they upload one)
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
};

export default nextConfig;
