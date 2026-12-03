import type { Metadata } from "next";
import { siteUrl } from "./site";

export const siteName = "AUK Maritime Hub";

const image = { url: "/brand/auk-logo-header.png", width: 309, height: 247, alt: "AUK logo" };

// Title, description, canonical address and share cards for one public page. Next.js does not merge
// openGraph or twitter between segments, so each page sets the whole of both.
export function pageMeta({
  title,
  description,
  path,
  absolute,
}: {
  title: string;
  description: string;
  path: string;
  absolute?: boolean;
}): Metadata {
  const shared = absolute ? title : `${title} | ${siteName}`;
  return {
    title: absolute ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { title: shared, description, url: path, siteName, type: "website", images: [image] },
    twitter: { card: "summary", title: shared, description, images: [image] },
  };
}

// For signed-in pages.
export const privateMetadata: Metadata = { robots: { index: false, follow: false } };

export const organisation = {
  "@type": "Organization",
  "@id": `${siteUrl}/#organisation`,
  name: "AUK Marine and Mining (Pty) Ltd",
  url: siteUrl,
  logo: `${siteUrl}${image.url}`,
  email: "info@auk-maritime.com",
  telephone: "+27670451672",
  address: {
    "@type": "PostalAddress",
    streetAddress: "104 Bellairs Manor, 120 Bellairs Drive, North Riding",
    addressLocality: "Johannesburg",
    addressCountry: "ZA",
  },
};
