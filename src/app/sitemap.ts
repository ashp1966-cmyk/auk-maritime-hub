import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getSitemapSuppliers } from "@/lib/directory";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Read approved suppliers at request time, not at build.
  await connection();
  const suppliers = await getSitemapSuppliers();
  return [
    ...["", "/marketplace", "/join", "/suppliers", "/terms", "/privacy", "/tiers"].map((path) => ({ url: `${siteUrl}${path}` })),
    ...suppliers.map((s) => ({ url: `${siteUrl}/suppliers/${s.id}`, lastModified: s.updatedAt })),
  ];
}
