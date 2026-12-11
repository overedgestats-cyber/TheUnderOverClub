import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/metadata";

export default function robots(): MetadataRoute.Robots {
  return {
    // Let crawlers see noindex on auth and gated routes. Server-side access
    // checks still protect private data. Do not crawl API endpoints.
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: SITE_URL + "/sitemap.xml",
  };
}
