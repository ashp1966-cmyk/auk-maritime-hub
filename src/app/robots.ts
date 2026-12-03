import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// A crawler with its own group ignores the "*" group, so the named AI crawlers share these rules.
// "/supplier/" keeps its slash so that the public /suppliers pages stay crawlable.
const disallow = ["/accept", "/admin", "/api/", "/buyer/", "/dashboard", "/documents/", "/sign-in", "/sign-up", "/supplier/"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: ["*", "GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "CCBot"].map((userAgent) => ({
      userAgent,
      allow: "/",
      disallow,
    })),
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
