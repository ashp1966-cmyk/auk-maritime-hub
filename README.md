# AUK Maritime Hub

The public front door to AUK Marine and Mining's maritime platforms. It links to each platform, prepares service requests (as email or copy text) and introduces the planned marketplace. Marketplace accounts use Clerk and Neon: suppliers onboard and platform admins vet them. Approved suppliers appear in a public directory, and buyers post requests for quote (RFQs), suppliers quote, the two sides message each other and buyers award. Contracts and payment stay off the platform.

## Stack

- Next.js App Router
- Tailwind v4
- Clerk (authentication), Neon (database), Vercel Blob (private documents)

## Run

```bash
npm install
npm run dev     # http://localhost:3000
npm run lint
npm run build
npm run start   # serve the production build
```

## Branch rule

Work on `phase2`. `main` auto-deploys, so never push to it directly.

## Brand rule

Follow `DESIGN.md`. Never edit `design/` (the designers' repo).

## Login and database

Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` and `DATABASE_URL` in `.env.local` (and in Vercel).

```bash
npm run db:generate  # new migration from src/db/schema.ts
npm run db:migrate   # apply migrations in drizzle/
npm run db:seed      # categories, safe to re-run
npm run db:seed:demo # dev only: 4 "[DEMO]" suppliers, needs ALLOW_DEMO_SEED=1, never on main
```

Supplier documents use a **private** Vercel Blob store: set `BLOB_READ_WRITE_TOKEN`. Without it the app shows "Uploads not configured".

Set `NEXT_PUBLIC_SITE_URL` to the public origin (used by the sitemap, robots.txt and canonical links).

Email goes through Resend: set `RESEND_API_KEY`, and optionally `EMAIL_FROM` (default `AUK Maritime Hub <onboarding@resend.dev>`, which only delivers to the Resend account owner). Without a key, sends are skipped and logged in `audit_log`.

`ALLOW_DB_CHECK=1 npm run check:db` runs the database-level checks. Development database only.

The port register is `src/lib/ports.ts` (reference data, no database table). After changing the service categories in `src/db/categories-seed.ts`, run `npm run db:seed`.

`npm run build:map` regenerates `src/components/africa-geometry.ts` for the coverage map on the home page. It needs no database. Map data: [Natural Earth](https://www.naturalearthdata.com/) (public domain), via the `world-atlas` package.

In Clerk: enable Organizations with membership optional. A platform admin has `{"role": "admin"}` in user public metadata.
