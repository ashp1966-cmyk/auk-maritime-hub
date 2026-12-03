import Link from "next/link";
import { Fragment } from "react";
import type { LegalBlock } from "@/app/content-legal";

const links: Record<string, { href: string; label: string }> = {
  "[Terms of use]": { href: "/terms", label: "Terms of use" },
  "[Privacy policy]": { href: "/privacy", label: "Privacy policy" },
  "maritimehub.auk-maritime.com/tiers": { href: "/tiers", label: "maritimehub.auk-maritime.com/tiers" },
  "https://inforegulator.org.za": { href: "https://inforegulator.org.za", label: "https://inforegulator.org.za" },
  "inforegulator.org.za": { href: "https://inforegulator.org.za", label: "inforegulator.org.za" },
  "info@auk-maritime.com": { href: "mailto:info@auk-maritime.com", label: "info@auk-maritime.com" },
};
const pattern = new RegExp(`(${Object.keys(links).map((k) => k.replace(/[.[\]/]/g, "\\$&")).join("|")})`);

// Turns the addresses and document names in the wording into links.
export function Linked({ text, newTab }: { text: string; newTab?: boolean }) {
  return text.split(pattern).map((part, index) => {
    const link = links[part];
    if (!link) return <Fragment key={index}>{part}</Fragment>;
    return (
      <Link key={index} href={link.href} target={newTab ? "_blank" : undefined} className="text-sea underline">
        {link.label}
      </Link>
    );
  });
}

export function LegalDocument({ blocks }: { blocks: LegalBlock[] }) {
  return (
    <div className="grid max-w-3xl gap-4 break-words">
      {blocks.map((block, index) => {
        if ("heading" in block) {
          return (
            <h2 key={index} className="mt-2 text-xl font-bold text-ink">
              {block.heading}
            </h2>
          );
        }
        if ("list" in block) {
          return (
            <ul key={index} className="grid list-disc gap-2 pl-5">
              {block.list.map((item) => (
                <li key={item}>
                  <Linked text={item} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index}>
            <Linked text={block.text} />
          </p>
        );
      })}
    </div>
  );
}

// Short notices shown under forms. Links open in a new tab so that nothing typed is lost.
export function Notice({ text }: { text: string }) {
  return (
    <p className="text-sm text-text-2">
      <Linked text={text} newTab />
    </p>
  );
}

export function ConsentBox({ name, text }: { name: string; text: string }) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" name={name} required className="mt-1" />
      <span>
        <Linked text={text} newTab />
      </span>
    </label>
  );
}
