import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { clerkAppearance } from "@/lib/clerk-appearance";
import { siteUrl } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "AUK Maritime Hub", template: "%s | AUK Maritime Hub" },
  description:
    "AUK Maritime Hub: chartering, ports and coastal risk, planned maintenance and audits, and ship inspections from AUK Marine and Mining. Request a service anywhere in the world.",
  openGraph: {
    title: "AUK Maritime Hub",
    description: "Every maritime service, one connected hub.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <ClerkProvider appearance={clerkAppearance} signInUrl="/sign-in" signUpUrl="/sign-up">
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </ClerkProvider>
      </body>
    </html>
  );
}
