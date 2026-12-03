import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // "/supplier/" keeps its slash so that the public /suppliers pages stay crawlable.
      disallow: ["/admin", "/api/", "/buyer/", "/dashboard", "/documents/", "/sign-in", "/sign-up", "/supplier/"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
