# AUK Maritime Hub

The public front door to AUK Marine and Mining's maritime platforms. It links to each platform, prepares service requests (as email or copy text) and introduces the planned marketplace. Marketplace accounts use Clerk and Neon: suppliers onboard and platform admins vet them. There is no public directory, quoting or payment handling yet.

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
```

Supplier documents use a **private** Vercel Blob store: set `BLOB_READ_WRITE_TOKEN`. Without it the app shows "Uploads not configured".

In Clerk: enable Organizations with membership optional. A platform admin has `{"role": "admin"}` in user public metadata.
