import Link from "next/link";
import { Suspense } from "react";
import { AuthNav } from "./auth-nav";
import { Logo } from "./logo";
import { wrap } from "./ui";

const links = [
  { href: "/#platforms", label: "Platforms" },
  { href: "/#request", label: "Request a service" },
  { href: "/marketplace", label: "Marketplace" },
  { href: "/suppliers", label: "Suppliers" },
  { href: "/#about", label: "About" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteHeader() {
  return (
    <header className="on-dark top-0 z-20 bg-ink text-sky-50 lg:sticky">
      <div className={`${wrap} flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2`}>
        <Link href="/" className="flex items-center gap-3">
          <Logo />
          <span className="text-xl font-semibold">Maritime Hub</span>
        </Link>
        <nav aria-label="Main" className="flex flex-wrap gap-x-6 gap-y-1 text-sm font-semibold">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="py-1 hover:text-sky">
              {link.label}
            </Link>
          ))}
        </nav>
        <Suspense fallback={<div className="h-8" />}>
          <AuthNav />
        </Suspense>
      </div>
    </header>
  );
}
