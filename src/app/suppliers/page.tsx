import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Disclaimer } from "@/components/disclaimer";
import { SimplePage } from "@/components/simple-page";
import { TierBadge } from "@/components/tier-badge";
import { buttonSecondary, card, field } from "@/components/ui";
import { categoryLabel } from "@/lib/categories";
import {
  filterSchema,
  getCategoryNames,
  getPlaces,
  pageSize,
  redactContacts,
  searchSuppliers,
  type Filters,
} from "@/lib/directory";
import { tiers } from "@/lib/documents";
import { countryKey, portKey } from "@/lib/ports";
import { getServiceCategories } from "@/lib/supplier-data";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Supplier directory",
  description: "Approved maritime suppliers on AUK Maritime Hub: inspections, audits, training and marine services, by country and port.",
  path: "/suppliers",
});

const label = "grid content-start gap-1 text-sm font-semibold";

function pageHref(filters: Filters, page: number) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, page })) {
    if (value && !(key === "page" && value === 1)) query.set(key, String(value));
  }
  return query.size ? `/suppliers?${query}` : "/suppliers";
}

function Select({ name, text, value, options }: { name: string; text: string; value: string; options: string[][] }) {
  return (
    <label className={label}>
      {text}
      {/* The key resets the field when the address changes. */}
      <select key={value} name={name} defaultValue={value} className={field}>
        <option value="">Any</option>
        {options.map(([id, optionLabel]) => (
          <option key={id} value={id}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

async function Directory({ searchParams }: Pick<PageProps<"/suppliers">, "searchParams">) {
  const filters = filterSchema.parse(await searchParams);
  const [{ rows, total }, categories, countries, ports] = await Promise.all([
    searchSuppliers(filters),
    getServiceCategories(),
    getPlaces("countries"),
    getPlaces("ports"),
  ]);
  const names = await getCategoryNames(rows.map((r) => r.orgId));
  const filtered = [filters.q, filters.category, filters.country, filters.port, filters.tier].some(Boolean);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  // Use the option's spelling when the address spells the same place differently.
  const match = (list: string[], value: string, key: (text: string) => string) =>
    list.find((i) => key(i) === key(value)) ?? value;

  return (
    <>
      <form action="/suppliers" className={`${card} grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3`}>
        <label className={label}>
          Search name or summary
          <input key={filters.q} name="q" type="search" maxLength={100} defaultValue={filters.q} className={field} />
        </label>
        <Select name="category" text="Category" value={filters.category} options={categories.map((c) => [c.id, categoryLabel(c)])} />
        <Select name="country" text="Country" value={match(countries, filters.country, countryKey)} options={countries.map((c) => [c, c])} />
        <Select name="port" text="Port" value={match(ports, filters.port, portKey)} options={ports.map((p) => [p, p])} />
        <Select name="tier" text="Tier" value={filters.tier} options={Object.entries(tiers)} />
        <div className="flex flex-wrap items-end gap-4">
          <button type="submit" className={buttonSecondary}>
            Apply
          </button>
          <Link href="/suppliers" className="py-3 text-sea underline">
            Clear
          </Link>
        </div>
      </form>

      <p className="text-text-2">
        {total > 0 ? (
          `${total} ${total === 1 ? "supplier" : "suppliers"}`
        ) : filtered ? (
          "No suppliers match these filters."
        ) : (
          <Link href="/sign-up" className="text-sea underline">
            No suppliers yet. Join the marketplace to be listed
          </Link>
        )}
      </p>
      <ul className="grid gap-4 lg:grid-cols-2">
        {rows.map((s) => (
          <li key={s.id} className={`${card} grid content-start gap-2 p-6`}>
            <p className="flex flex-wrap items-center gap-3">
              <Link href={`/suppliers/${s.id}`} className="text-xl font-bold break-words text-sea underline">
                {s.name}
              </Link>
              <TierBadge tier={s.tier} />
            </p>
            <p className="line-clamp-3 break-words">{redactContacts(s.summary)}</p>
            <p className="text-sm text-text-2">
              {names
                .filter((n) => n.orgId === s.orgId)
                .map((n) => n.name)
                .join(", ")}
            </p>
            <p className="text-sm text-text-2">{s.countries.join(", ")}</p>
          </li>
        ))}
      </ul>

      {(pages > 1 || filters.page > 1) && (
        <nav aria-label="Pagination" className="flex items-center gap-4">
          {filters.page > 1 && (
            <Link href={pageHref(filters, Math.min(filters.page - 1, pages))} className="text-sea underline">
              Previous
            </Link>
          )}
          <span>
            Page {filters.page} of {pages}
          </span>
          {filters.page < pages && (
            <Link href={pageHref(filters, filters.page + 1)} className="text-sea underline">
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/suppliers">) {
  return (
    <SimplePage title="Supplier directory">
      <Disclaimer kind="supplier" />
      <Suspense fallback={<p className="text-text-2">Loading</p>}>
        <Directory searchParams={searchParams} />
      </Suspense>
    </SimplePage>
  );
}
