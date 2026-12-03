import Link from "next/link";
import { Logo } from "./logo";
import { wrap } from "./ui";

const platforms = [
  { href: "https://commercial.auk-maritime.com", label: "Chartering" },
  { href: "https://coastalrisk.auk-maritime.com", label: "Coastal risk" },
  { href: "https://audit.auk-maritime.com", label: "Audit and PMS" },
  { href: "https://inspections.auk-maritime.com", label: "Inspections" },
  { href: "https://training.auk-maritime.com", label: "Training" },
];

const linkClass = "underline-offset-2 hover:text-sky hover:underline";

export function SiteFooter() {
  return (
    <footer className="on-dark bg-ink pt-12 pb-8 text-sm text-sky-50">
      <div className={`${wrap} grid gap-8 md:grid-cols-[1.4fr_1fr_1fr]`}>
        <div className="grid content-start justify-items-start gap-3">
          <Logo />
          <p>
            <strong className="block">AUK Maritime Hub</strong>
            A service of AUK Marine and Mining (Pty) Ltd.
            <br />
            Reg. 2012/099242/07
            <br />
            104 Bellairs Manor, 120 Bellairs Drive, North Riding, Johannesburg, South Africa
          </p>
        </div>
        <div>
          <strong className="mb-2 block">Platforms</strong>
          <ul className="grid gap-1">
            {platforms.map((p) => (
              <li key={p.href}>
                <a href={p.href} target="_blank" rel="noopener" className={linkClass}>
                  {p.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <strong className="mb-2 block">Contact</strong>
          <ul className="grid gap-1">
            <li>
              <a href="mailto:info@auk-maritime.com" className={linkClass}>
                info@auk-maritime.com
              </a>
            </li>
            <li>+27 67 045 1672 (phone and WhatsApp)</li>
            <li>
              <a href="https://www.auk-maritime.com" target="_blank" rel="noopener" className={linkClass}>
                www.auk-maritime.com
              </a>
            </li>
            <li>
              <Link href="/privacy" className={linkClass}>
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/terms" className={linkClass}>
                Terms
              </Link>
            </li>
            <li>
              <Link href="/tiers" className={linkClass}>
                Verification tiers
              </Link>
            </li>
          </ul>
        </div>
        <small className="text-xs text-sky md:col-span-3">
          © 2026 AUK Marine and Mining (Pty) Ltd. All rights reserved.
        </small>
      </div>
    </footer>
  );
}
