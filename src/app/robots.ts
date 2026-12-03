import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/page-metadata";

/** Keeps crawlers to the public site. Privacy comes from sign-in, not this. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/teacher", "/student", "/profile", "/api/"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
