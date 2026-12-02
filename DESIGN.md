# AUK Brand Kit (master)

Master design system for every AUK product. Structure follows `Design-System-Elements-Checklist.md` (sections 1 to 12). Every chat, Claude Code session and repo follows this file when building or rebranding UI, documents, decks, flyers or emails.

**Status key:** `LOCKED` = confirmed. `CURRENT` = in use today, not yet formally approved. `PROPOSED` = suggested default, confirm. `TBC` = unknown; ask Ashwani, never guess. Anything unconfirmed is a **flagged substitution**, not a fact.

## 0. Rules for any chat using this kit

1. Never invent brand values. Ask for `TBC` items once, in one short list.
2. Never edit `design/` (designers' repo). This master is copied into each repo as `DESIGN.md`.
3. Product-specific needs go in a short "Product overrides" section of that repo's `DESIGN.md`. Never fork colours, fonts, logo or tone.
4. If the current UI disagrees with this kit, flag it before changing anything.
5. When delivering UI, list the kit tokens used and every substitution made.

## 1. Brand foundations

| Element | Expected value / rule |
| --- | --- |
| Company | AUK Marine and Mining (Pty) Ltd, reg. no. 2012/099242/07 (`LOCKED`) |
| Address | 104 Bellairs Manor, 120 Bellairs Drive, North Riding, Johannesburg (`LOCKED`; matches training site). Do not use Walsingham Road (outdated third-party listings) |
| Contact | info@auk-maritime.com, ashwani@auk-maritime.com, +27 67 045 1672; product emails per product, e.g. training@auk-maritime.com (`LOCKED`) |
| Logo, primary lockup | `public/brand/auk-logo-header.png`, rendered `h-12 w-auto rounded-md bg-white` (white tile on dark header) (`CURRENT`); master file `public/brand/auk-logo-master.png`; min size `TBC`; clear space `TBC`. No vector or transparent version exists yet |
| Logo, alt versions | white / mono / icon-only: `TBC` |
| Logo placement | top-left in header, repeated in footer; never stretch, recolour, rotate or place on busy imagery (`PROPOSED`) |
| Brand mark / signature shape | `TBC` |
| Tagline / voice line | company line "Complete Maritime and Supply Chain Solutions" on public listings (`TBC` as official); training site headline "Train with people who've actually done it." (`CURRENT`, product-level) |
| Tone of voice | practical, authoritative, plain, practitioner-led, regulation-aware (`CURRENT` from site, confirm). Sentence case. South African / UK spelling (`PROPOSED`). Banned: "guaranteed", "world-class", hype superlatives |
| Emoji / punctuation | no emoji in product UI, documents or certificates (`PROPOSED`); checkmarks as icons only |

## 2. Colour

Source: AUK Marine Training code (`brand/tokens.css`, `brand/tailwind-preset.js`), the reference implementation. Token names below are the ones already in code; use them in every product (CSS variables `--auk-*`, Tailwind keys without the prefix). Status: **`LOCKED`**, approved by Ashwani on 28 Oct 2026. Palette is taken from the AUK logo (black ink, dark red hull stroke, pale blue wash) plus `--auk-sea`, a deeper blue derived from the wash for links and focus. Greys and status colours use the training values. Applies to all AUK products; navy, teal and warm off-white from the inspections platform are retired.

| Token | Hex | Usage rule |
| --- | --- | --- |
| `--auk-ink` (masterbrand 1) | `#0B0B10` | headings, header and footer background, dark button |
| `--auk-ink-2` | `#1B1B24` | dark button hover |
| `--auk-sky-50` (masterbrand 2, canvas) | `#EEF6FC` | page background |
| `--auk-surface` | `#FFFFFF` | cards, inputs |
| `--auk-oxblood` (accent 1, action) | `#5A1A1F` | primary buttons, logo underline |
| `--auk-oxblood-2` | `#3E0F13` | primary hover / pressed |
| `--auk-oxblood-3` | `#7A2A30` | decorative accent on dark backgrounds only |
| `--auk-sea` (accent 2) | `#1F5F8B` | links, focus ring, info |
| `--auk-sky` | `#D1E8F7` | badge background, selected rows |
| `--auk-text` | `#14141A` | body text |
| `--auk-text-2` | `#4B5563` | muted text |
| `--auk-border` | `#D5DDE5` | hairlines, card and input borders |
| `--auk-success` | `#1E7A4C` | status only |
| `--auk-warning` | `#B45309` | status only |
| `--auk-danger` | `#C62828` | status only |
| Chart palette | `TBC` | data viz only |
| Contrast rule | min 4.5:1 body text (WCAG AA) (`PROPOSED`); light text on ink or oxblood, dark text on sky-50 or white |

Rule: no hard-coded hex in components; use tokens only. No Tailwind grey, slate, red, amber or green for brand surfaces or status.

**Migration map for platforms still on other colours**

| Old colour | Replace with |
| --- | --- |
| navy `#0A1628`, `#1A2533` | `--auk-ink` `#0B0B10` |
| teal `#1BA5C0`, `#4ABFDA`, `#0E7490`, `#1A7A8F` | `--auk-sea` `#1F5F8B` (accents, links); `--auk-sky` `#D1E8F7` (tints) |
| warm background `#F4F2EE` | `--auk-sky-50` `#EEF6FC` |
| `#6B7280`, Tailwind gray-500/600 | `--auk-text-2` `#4B5563` |
| `#E5E7EB`, `#D1D5DB`, Tailwind gray-200/300 | `--auk-border` `#D5DDE5` |
| `#DC2626`, `#C62828`, Tailwind red | `--auk-danger` `#C62828` |
| `#D97706`, `#92400E`, Tailwind amber | `--auk-warning` `#B45309` |
| `#059669`, `#065F46`, Tailwind green / emerald | `--auk-success` `#1E7A4C` |
| `#0369A1`, `#2563EB`, Tailwind blue (info) | `--auk-sea` `#1F5F8B` |
| shadcn grey defaults (`--primary`, `--background`, etc.) | map `--primary` to oxblood, `--background` to sky-50, `--foreground` to text, `--ring` to sea |

## 3. Typography

| Role | Font family | Weight | Size | Notes |
| --- | --- | --- | --- | --- |
| Display / H1 | sans (below) | `TBC` | Tailwind `text-3xl` as used (`CURRENT`) | sentence case |
| H2 / sub-head | sans | `TBC` | `text-xl` | |
| Eyebrow / label | sans | `TBC` | `text-xs` | tracking `TBC`; e.g. "Practitioner-led training" |
| Body | sans | 400 | `text-base` (16 px) | line-height 1.5 (`PROPOSED`) |
| Caption / legal | sans; legal page headings use serif | | `text-xs` / `text-sm` | min 12 px |
| Sans (app default) | `ui-sans-serif, system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif` (`CURRENT`) | | | |
| Serif | `Georgia, "Times New Roman", serif`; `font-serif` used 86 times in training pages, not only legal headings (`CURRENT`; decide role, see section 15) | | | |
| Fallback | the stacks above; no webfonts are loaded today | | | |

Rules: system fonts only until a licensed or web font is chosen; maximum two families. Certificates: see section 10.

## 4. Layout and spacing

- Grid: 12 columns, 24 px gutter, 16 px mobile outer margin (`PROPOSED`)
- Spacing scale: 4, 8, 12, 16, 24, 32, 48 px (`PROPOSED`)
- Section-break device: `TBC`
- Corner radius: 6 px (`--auk-radius-sm`: buttons, inputs, badges, logo tile); 12 px (`--auk-radius-md`: cards) (`CURRENT`)
- Border weights: hairline 1 px in `--auk-border`; strong `TBC`
- Shadow: `--auk-shadow: 0 1px 2px rgba(11,11,16,.08)` (`CURRENT`); use the token, not Tailwind `shadow-sm`
- Blur / transparency: none in UI chrome (`PROPOSED`)
- Breakpoints: 640 / 1024 / 1280 (`PROPOSED`)

## 5. Imagery

- Photography: real maritime, port, mining and training settings; real people and equipment; no stock handshakes or generic office shots (`PROPOSED`)
- Treatment: `TBC`
- Watermark / draft convention: `TBC`
- Background patterns: `TBC`

## 6. Iconography

- Style: line icons, consistent stroke weight (`PROPOSED`); one colour from tokens
- Source: Lucide as default substitute (`PROPOSED`); flag every substitution
- Forbidden: emoji, mixed icon sets

## 7. Motion

- Durations 150 to 250 ms, ease-out (`PROPOSED`)
- Hover / press: colour or opacity shift only; no scale jumps
- Disallowed: bounce, spring, staggered cascades

## 8. Component inventory

| Component | Variants / states | Expected values |
| --- | --- | --- |
| Button | primary, secondary, ghost, destructive; default / hover / active / disabled | one primary per view; radius per section 4; colours `TBC` |
| Card | default, with icon, with image | border, radius per section 4; course cards show category, title, provider, duration, price (current LMS pattern) |
| Nav header | default | logo left, product name next to logo (e.g. "AUK Marine / Training"), links, sign-in right |
| Footer | standard | logo, descriptor line, address, product email, Terms and Privacy links (current LMS pattern); company name and reg. no. on legal pages |
| Table | default | header on neutral, numbers right-aligned, no zebra unless dense |
| Form input | default / focus / error | visible focus ring, label above, error text under field |
| Badge / tag | category, status | token colours only |
| Stat callout | number + label | e.g. "800+ Learners trained nationally"; source or basis stated |
| Pull quote | | `TBC` |

## 9. Slide / deck elements

| Slide type | Required elements |
| --- | --- |
| Title | logo, headline, subhead, date, presenter |
| Section divider | number, title, brand background |
| Contents | numbered list, current section highlighted |
| Content (text) | eyebrow, headline, body, optional image |
| Content (chart / data) | chart, source line, callout number |
| Stat callout | big number, label, source |
| Comparison | column headers, divider rule |
| Image / full-bleed | crop rule, caption placement |
| Contact / end | logo, contact details, legal line |

Visual values follow sections 2 to 4. Template files `TBC`.

## 10. Document elements (print / long-form, certificates, proposals)

- Cover, contents, section header, body (1 column default), figure with caption, table, footnote / legal, back cover
- Margins 20 mm; header carries logo; footer carries product name, page number, contact line (`PROPOSED`)
- Certificates: AUK logo (`public/cert/auk-logo.png`), learner name, course, date, unique certificate number, verification link and QR, signature, company stamp, ship background, accreditation marks where applicable (`TBC` exact marks)
- Certificate colours (`CURRENT`): frame and headings `#0B0B10` ink; border `#5A1A1F` oxblood; verification line `#1F5F8B` sea; muted text `#555555`; rules `#7A7A7A`
- Certificate fonts: PDF uses Times Roman and Helvetica (built-ins); HTML template uses Century Gothic, Questrial, Trebuchet MS, Segoe UI. These do not match the app (see section 15)
- Certificate sizes (pt): title 25, learner name 24 (shrinks to 20 or 17 for long names), course 18, lead line 14, number 13, signatory 12.5, company and dates 12, established and registration lines 10.5, small print 8.5 and 7.5

## 11. Marketing / web elements

Header / nav, hero (eyebrow, headline with one emphasised phrase, two buttons, three tick-point proof line), category grid, featured cards, stat band, CTA band, footer, forms. Reference: current hero on training.auk-maritime.com.

## 12. Sources and governance

- **Used so far:** live training.auk-maritime.com page text; company records
- **Missing:** colour hexes, font files, alt logo files, icon set decision, photography library, designers' approved values
- **Flagged substitutions:** everything marked `PROPOSED` or `TBC`
- **Where assets go:** `public/brand/` for logos; `public/fonts/`; `public/icons/`
- **Owner:** Ashwani approves; designers (AukM-Tech repo) supply assets

## 13. AUK-wide additions (not in the checklist)

**Product family naming:** `AUK` + one capitalised word on its own subdomain: AUKPILOT, AUKWEALTH, AUKGUARD, AUKBERTH, AUKPORT, AUKAUDIT, AUKMIND, AUKYIELD; descriptive names: AUK Training / LMS, Vessel Commercial Manager, Ship Inspection Platform, AUK Supply Chain Manager. Confirm final names (`TBC`).

**Regulated products** (AUKWEALTH FAIS advice, safety, certification): factual tone, required disclaimers, no persuasion language.

## 14. Open items (fill once, then lock)

1. ~~Colour palette~~ Done: locked 28 Oct 2026 (section 2)
2. Choose a web font or confirm system fonts (section 3)
3. Vector or transparent logo, alternates, min size, clear space (section 1)
4. Official tagline
5. Section-break device, strong border (section 4)
6. Icon set decision (section 6)
7. Final product names (section 13)
8. Chart palette (section 2)

## 15. Discrepancies found in AUK Marine Training (fix when rebranding)

1. `--auk-border` is defined but components use Tailwind gray-200 and gray-300.
2. Body background and text colours are hard-coded hex instead of tokens.
3. Footer uses Tailwind slate-400 and slate-200, not brand tokens.
4. Components use Tailwind `shadow-sm`, not `--auk-shadow`.
5. Certificate HTML template names ink `--navy` and oxblood `--navy-light`; the colours are not navy. Rename to the kit tokens.
6. Certificate fonts (Times / Century Gothic) differ from app fonts (system sans).
7. `app/globals.css` duplicates `brand/tokens.css` and `brand/components.css`; keep one source.
8. The repo's `DESIGN.md` is stale (says no token file exists, but `brand/tokens.css` and `brand/tailwind-preset.js` do).
9. No favicon, SVG logo or app icon exists.
10. Muted text and borders use Tailwind greys (gray-400 102 uses, gray-500 78, gray-600 23; borders gray-300 51, gray-200 21, gray-100 22), not `--auk-text-2` or `--auk-border`.
11. Status colours in pages are Tailwind defaults (red, amber, green, blue, teal), not `--auk-danger`, `--auk-warning`, `--auk-success`. Teal appears once and has no brand role.
12. Radius is mixed: `rounded-md` 44 uses (6 px), `rounded` 34 (4 px), `rounded-full` 29, `rounded-lg` 17 (8 px), `rounded-xl` 11 (12 px). The two-size rule (6 px and 12 px) is not followed.
13. `font-serif` is used 86 times, so serif is a real part of the look. Decide: serif for display headings (keep, document it) or system sans only.
14. No custom type scale; Tailwind defaults apply, mostly `text-xs` (172 uses) and `text-sm` (142).
15. Brand tokens `oxblood-3`, success, warning and danger class names are defined but unused.
16. Platforms read so far: training and inspections. Feasibility, wealth, audit and others still to compare before the palette is locked.

## 16. Platform comparison (as found in code)

| | AUK Marine Training | Ship Inspection Platform |
| --- | --- | --- |
| Dark brand colour | ink `#0B0B10` | navy `#0A1628`, `#1A2533` |
| Action / accent | oxblood `#5A1A1F` buttons; sea blue `#1F5F8B` links | teal `#1BA5C0` header border and accents; `#4ABFDA` active nav; `#0E7490`, `#1A7A8F` |
| Page background | `#EEF6FC` (cool sky) | `#F4F2EE` (warm off-white) |
| Muted text / border | Tailwind greys | `#6B7280`, `#9CA3AF`, `#E5E7EB`, `#D1D5DB` (Tailwind greys as hex) |
| Status colours | Tailwind red / amber / green / blue | `#DC2626`, `#D97706`, `#059669`, `#0369A1` (Tailwind palette as hex) |
| Font | system sans, Georgia serif (86 uses) | Geist (loaded), `system-ui` overrides in 11 places, no serif |
| Radius | 6 / 12 px tokens, mixed in pages | `--radius` 10 px, plus inline 5, 6, 7, 10, 20 px |
| Logo file | `public/brand/auk-logo-header.png` | `public/auk-logo.png` |
| Token system | custom `brand/tokens.css` + Tailwind preset | unmodified shadcn grey defaults; real colours are inline hex |
| Design submodule used? | not checked | declared in `.gitmodules`, referenced nowhere in `src/` |

**Conclusion:** the two platforms do not share a palette. Navy/teal/warm-white and ink/oxblood/sky are different brand looks. Extraction cannot decide between them; Ashwani must choose the master palette (open item 1).

### Extra discrepancies in Ship Inspection Platform

- CSS variables and theme tokens are untouched shadcn defaults; the real identity lives in inline `style={{}}` hex in 18 files.
- `html` font-size is 120%, scaling every rem size.
- `--font-sans` is self-referential and `--font-mono` points to a font never loaded; Geist is applied via `className` on `<body>`, so `font-sans` and `font-heading` do not resolve to it.
- Dark mode block exists but is never switched on.
- Five unused create-next-app SVGs in `public/`.
- `design/` submodule contains only the blank checklist template, not brand tokens.
