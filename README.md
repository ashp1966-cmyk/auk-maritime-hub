# AUK Maritime Hub

The public front door to AUK Marine and Mining's maritime platforms. It links to each platform, prepares service requests (as email or copy text) and introduces the planned marketplace. There is no authentication, database or payment handling yet.

## Stack

- Next.js App Router
- Tailwind v4
- Planned: Clerk (authentication) and Neon (database)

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
