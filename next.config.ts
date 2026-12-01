import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
