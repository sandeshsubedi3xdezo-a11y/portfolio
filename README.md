# Dynamic Portfolio

A production-ready, fully dynamic personal portfolio website with a secure admin dashboard. Every section — hero, about, skills, experience, education, certifications, projects, gallery, achievements, résumé, social links, navigation, footer and SEO settings — is managed from the browser, with no code changes needed to update content.

Built with **React 19**, **Vite**, **TypeScript**, **Tailwind CSS v4**, Radix/shadcn-style primitives and **Supabase** (Postgres + Auth + Storage + Row Level Security), designed for **Cloudflare Pages**.

The interface uses a modern editorial product design language: a warm cream canvas, forest-ink typography (Plus Jakarta Sans), a jade accent and sunny yellow highlights. The home page pairs a reference-inspired hero (organic portrait mask, hand-drawn scribble ring and accent marks — or a transparent cutout portrait when configured) with a compact preview hub, while every section lives on its own dedicated page. Light is the first-visit default, a full dark-forest theme is one click away, and visitors can switch the accent colour themselves from the header or mobile menu.

The product is white-label by design: no personal content is hardcoded in the frontend, and site name, logo, favicon, brand colour, default theme, SEO copy, contact details and footer text are all managed from **Admin → Settings**.

> **Backend setup is manual.** This repository ships the SQL migrations and documentation, but no Supabase project is provisioned for you. Follow [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) once, then copy `.env.example` to `.env.local` and run `npm run dev`.

---

## Features

### Public site

- **Home** — reference-inspired hero (organic portrait mask with fallback initials, hand-drawn scribble ring, yellow accent dashes/sparkle, large green headline, specialty chips, dark pill CTA plus round explore button, stat cards, location/socials, résumé link and a dynamic **Download CV** button; supports both the standard round photo and a transparent-background cutout portrait, with an opaque-photo fallback) followed by a compact preview hub: one card per visible section with a live excerpt and a link to its dedicated page, plus a dark contact CTA band.
- **Dedicated section pages** — `/about`, `/skills`, `/experience`, `/projects`, `/education`, `/certifications`, `/achievements`, `/gallery`, `/resume` and `/contact`. Each page has its own SEO title/description, numbered header, section content, a “Continue exploring” rail of the other available pages, and an unavailable state when a section is hidden or empty. Hiding a section removes its page, nav links and preview card together.
- **Navigation** — stored `#section` anchors (the seeded `#home`, `#about`, `#projects`, `#experience`, `#contact`) resolve automatically to their dedicated pages; external URLs, `mailto:`, `tel:` and direct paths pass through. Active state is route-aware on both public and preview routes.
- **About** — rich text, optional image and editable stat cards.
- **Skills** — grouped by category, icon (brand glyph or Lucide), optional icon image, optional proficiency bar and visibility controls.
- **Experience & Education** — rounded editorial timelines with date ranges, current-position handling, logos, descriptions, responsibilities and technologies.
- **Certifications** — cards with detail dialog, certificate preview, credential ID, verification link and featured flag.
- **Projects** — category filters, featured ordering, cover images, detail pages at `/projects/:slug` with Markdown-style rich text, screenshot gallery/lightbox, tech stack, GitHub and live links.
- **Gallery** — responsive masonry-style grid, category filters, lightbox with previous/next and zoom, lazy-loaded images.
- **Achievements & Activities** — category icons, organization, date, description and external link.
- **Résumé & dynamic CV** — **Download CV** builds a fresh PDF in the browser from live portfolio data (profile/contact, summary, experience, education/training, certifications, skills, projects, achievements), so the PDF updates whenever Admin content changes. An uploaded PDF remains available as an optional secondary résumé download.
- **Contact** — validated form (React Hook Form + Zod) that writes through a controlled, rate-limited Supabase RPC. Messages land in the admin inbox. Submissions are disabled inside preview mode.
- **Footer** — dark forest panel with dynamic copyright year, editable heading/description, quick navigation, social links and back-to-top. No admin link is exposed in the public footer.
- **Polish** — light/dark toggle with the saved theme and visitor accent applied before first paint, admin-configured default accent plus a visitor-facing accent switcher (Jade, Brick Red, Cobalt Blue, Plum, Amber, Charcoal; persisted in `localStorage`), default theme setting (light, dark or system), English + Nepali UI dictionaries (typed for completeness), dynamic SEO/Open Graph tags, JSON-LD, custom 404, sitemap and robots.
- **Privacy-friendly visitor tracking** — public page views are recorded only on the deployed site (never on localhost, admin, preview or bot traffic) without requesting browser location permission. Approximate region comes from timezone/edge country headers; raw IPs and user agents are never stored.

### Admin dashboard (`/admin`)

- Protected by Supabase Auth plus a database **admin allow-list** (`public.admin_users`). Authentication and authorization are enforced by Postgres RLS — hiding UI is never the security boundary.
- Sidebar layout with mobile sheet navigation, unread inbox badge, theme toggle and sign-out.
- Overview with live content counts, recent messages and quick links.
- Full CRUD with confirmations, loading skeletons, empty/error states, success/error toasts and publish/visibility toggles for:
  Hero (profile photo, standard-photo / cutout presentation), About (with stats), Skills (categories + skills), Experience (logos, bullets, technologies, current role), Education, Certifications, Projects (with screenshot manager), Gallery (categories + bulk photo upload), Achievements, Résumé, Social links, Inbox, Visitors analytics, Media library and Settings.
- **Visitor analytics (`/admin/visitors`)** — 7/30/90-day views and approximate unique visitors, today/all-time totals, daily chart, top pages, traffic sources, approximate regions, devices/browsers and recent visits, with a one-click clear action. Powered by admin-only `get_visitor_stats` and `admin_clear_page_views` RPCs; the Overview dashboard also shows a 30-day visitor tile.
- **Website settings** — identity, branding colour, default theme, SEO/OG fields, contact details, footer copy, plus drag-and-drop ordering & visibility for sections and navigation items.
- **Media library** — XHR uploads with real progress, bucket rules enforced client-side and server-side, usage tracking (`get_media_usage`) so only unused files can be deleted, and automatic rollback of orphaned uploads.
- **Live draft preview** — `/admin/preview`, `/admin/preview/:section` (`/admin/preview/about` … `/admin/preview/contact`) and `/admin/preview/projects/:slug` render unpublished and hidden content for signed-in administrators only, with draft badges, a preview bar, and navigation that stays inside preview mode.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 19, React Router 7, Tailwind CSS 4, Radix primitives, Lucide icons, Sonner |
| Data | Supabase JS 2, TanStack Query 5 |
| Forms | React Hook Form 7, Zod 4 |
| Build | Vite 8, TypeScript 6, Fontsource variable font (Plus Jakarta Sans) |
| Tests | Vitest 5, PGlite (runs the real migrations against in-memory Postgres) |
| Hosting | Cloudflare Pages (static SPA) |

---

## Quick start

**Prerequisites:** Node.js ≥ 20.19 (Node 22 LTS recommended), npm, and a Supabase project.

1. **Set up Supabase** — follow [SUPABASE_SETUP.md](./SUPABASE_SETUP.md). In short:
   - Run the twelve SQL migrations in `supabase/migrations/` in order (or `supabase db push`).
   - Create an admin user in Supabase Auth.
   - Insert that user's UUID into `public.admin_users`.
2. **Configure environment**
   ```bash
   cp .env.example .env.local
   ```
   Fill in `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_PUBLIC_SITE_URL`. Only public values belong here — **never** the `service_role` key.
3. **Install and run**
   ```bash
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173` for the public site and `http://localhost:5173/admin` to sign in. New installations show a “Coming soon” page until the hero profile is published in **Admin → Hero**.

---

## Reusing this portfolio (white-label)

The frontend ships with no personal content or hardcoded identity. To launch a new client or personal brand:

1. **Provision a fresh Supabase project** and run all migrations in `supabase/migrations/` (the seed migration creates only structural defaults: five skill categories, ten section settings and five `#section` navigation links).
2. **Create the administrator** — add the Auth user and allow-list their UUID in `public.admin_users` (see [SUPABASE_SETUP.md](./SUPABASE_SETUP.md)).
3. **Brand it from Admin → Settings** — site name, logo/favicon, primary colour preset (or any 6-digit hex), default theme, SEO/OG copy, contact details and footer text. The brand colour drives buttons, links, focus rings, active nav states and icon tints through CSS variables, in both light and dark themes.
4. **Publish content** — publish the hero profile in **Admin → Hero** to take the site out of “Coming soon”, then add sections. Empty sections hide themselves automatically; every section that has published content gets a dedicated page, a home preview card and a sitemap entry.
5. **Preview before revealing** — `/admin/preview` shows the home page and `/admin/preview/:section` shows each section page with drafts and hidden rows, for signed-in admins only.
6. **Rebrand the shell if needed** — the palette, radius and shadow tokens live in `src/index.css`, the font is imported in `src/main.tsx` (`@fontsource-variable/plus-jakarta-sans`), the accent presets live in `src/lib/theme.ts`, and section routes/descriptions live in `src/features/portfolio/sections.ts` and `src/i18n/translations.ts`.

---

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | Base URL of the Supabase project (no `/rest/v1/` suffix). |
| `VITE_SUPABASE_ANON_KEY` | Yes | Publishable / anon key. Safe in the browser; security comes from RLS. |
| `VITE_PUBLIC_SITE_URL` | Recommended | Canonical site origin used for SEO, Open Graph, `sitemap.xml` and `robots.txt`. Falls back to the build-time browser origin, then Cloudflare's `CF_PAGES_URL`, then `https://your-portfolio.pages.dev`. |

If either required value is missing, the app renders a configuration screen explaining what to add instead of crashing.

---

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server on port 5173. |
| `npm run build` | Type-check, build to `dist/`, then run `scripts/postbuild.mjs` to generate `dist/sitemap.xml` and `dist/robots.txt`. |
| `npm run preview` | Serve the production build locally on port 4173. |
| `npm run typecheck` | `tsc -b` with strict settings. |
| `npm run lint` | ESLint (flat config, TypeScript + React Hooks rules). |
| `npm test` | Run the unit + database test suites once (Vitest). |
| `npm run test:watch` | Watch mode. |

The post-build script reads the anonymous `get_portfolio` RPC when Supabase credentials are available at build time and writes the home page, every publicly available section page (`/about`, `/skills`, …, `/contact`) and every published project detail page to `dist/sitemap.xml`. Otherwise it falls back to a single home-page URL so the build never fails because of network or configuration issues.

---

## Routes

| Route | Description |
| --- | --- |
| `/` | Public home page: hero + compact previews of every available section. Legacy `/#about`-style links redirect to the matching page. |
| `/about`, `/skills`, `/experience`, `/projects`, `/education`, `/certifications`, `/achievements`, `/gallery`, `/resume`, `/contact` | Dedicated public section pages (hidden or empty sections show an unavailable state). |
| `/projects/:slug` | Public project detail page (only while the Projects section is public). |
| `/admin/login` | Administrator sign-in. |
| `/admin` | Dashboard overview. |
| `/admin/hero`, `/admin/about`, `/admin/skills`, `/admin/experience`, `/admin/education`, `/admin/certifications`, `/admin/projects`, `/admin/gallery`, `/admin/achievements`, `/admin/resume`, `/admin/social-links`, `/admin/inbox`, `/admin/visitors`, `/admin/media`, `/admin/settings` | Content management and visitor analytics. |
| `/admin/preview` | Live draft preview of the home page (admin only). |
| `/admin/preview/:section` | Live draft preview of a section page, including hidden/draft rows (admin only). |
| `/admin/preview/projects/:slug` | Live draft preview of a project (admin only). |
| `*` | Custom 404 page. |

---

## Project structure

```text
.
├─ public/                     # Static assets copied to dist (favicon, _redirects, robots/sitemap fallbacks)
├─ docs/                       # Database, deployment and troubleshooting guides
├─ scripts/postbuild.mjs       # Writes dist/sitemap.xml and dist/robots.txt
├─ src/
│  ├─ components/
│  │  ├─ shared/               # Loaders, states, lightbox, error boundary, confirm dialog
│  │  └─ ui/                   # Radix-based UI primitives
│  ├─ features/
│  │  ├─ admin/                # Schemas, API hooks, admin helpers (sortable lists, uploaders, dialogs)
│  │  ├─ auth/                 # AuthProvider, route guard, safe redirect helper
│  │  ├─ portfolio/            # Public data hooks, section route registry, PortfolioShell, HeroSection, HomePreviews, PageViewTracker, section renderer
│  │  └─ theme/                # Theme, brand colour and visitor accent provider
│  ├─ hooks/                   # useSeo and shared hooks
│  ├─ i18n/                    # Typed English/Nepali dictionaries + provider
│  ├─ lib/                     # env, supabase client, storage, icons, theme, cv, visitors, utils, errors
│  ├─ pages/                   # HomePage, SectionPage, ProjectDetailPage, admin pages + previews
│  ├─ types/                   # Shared TypeScript domain types
│  ├─ App.tsx / main.tsx       # Routing, providers, entry point
│  └─ index.css                # Tailwind v4 theme tokens (cream/jade + dark forest), component classes
├─ supabase/migrations/        # 12 ordered SQL migrations (schema, seed, RLS, RPCs, storage, grants, defaults, analytics)
├─ tests/                      # Vitest unit tests + PGlite database tests
├─ .env.example
├─ SUPABASE_SETUP.md
└─ docs/
   ├─ DATABASE.md
   ├─ DEPLOYMENT.md
   └─ TROUBLESHOOTING.md
```

---

## Security model

- **Authentication** — Supabase Auth (email + password). Only users manually present in `public.admin_users` are administrators.
- **Authorization** — `public.is_admin()` is evaluated inside RLS policies, Storage policies and RPCs. The `admin_users` table is not exposed to API roles at all; it can only be edited from the SQL editor or with the service-role key.
- **Public reads** — anonymous visitors can read only published/visible rows through RLS. The `get_portfolio` and `get_project` RPCs return the same filtered data, and require an administrator to request `p_preview = true`.
- **Contact form** — `contact_messages` has no direct insert grant for `anon` or `authenticated`. The only write path is `public.submit_contact_message(...)`, which validates lengths, normalizes the email and limits each email to 3 messages per 15 minutes. The UI also includes a hidden honeypot field that silently discards bot submissions, and sending is disabled inside `/admin/preview`.
- **Visitor analytics privacy** — `page_views` and `page_view_salt` have RLS enabled with no direct `anon` or `authenticated` access. Public pages write only through `track_page_view(...)`, which ignores `/admin` routes, bots and bursts, discards raw IPs/user agents and keeps a salted hash solely for approximate unique counts. Statistics and clearing are restricted to administrators via `get_visitor_stats()` and `admin_clear_page_views()`. No browser location permission is ever requested.
- **Storage** — all six buckets are public-read because images and the résumé are served directly to visitors. Writes/updates/deletes are restricted to administrators. **Do not upload private or sensitive documents.**
- **No secrets in the client** — only the publishable/anon key and project URL are bundled. Never define a `VITE_` variable containing the `service_role` key.
- **Résumé invariant** — at most one active résumé is possible (partial unique index). `admin_activate_resume` swaps the active row atomically.
- **Ordering** — `admin_reorder` accepts only a whitelisted table name and re-numbers `display_order` in steps of 10.

See [docs/DATABASE.md](./docs/DATABASE.md) for the complete table, policy and function reference.

---

## Testing

```bash
npm test
```

- **Database tests** (`tests/database/portfolio.test.ts`) boot the real migration SQL on an in-memory PGlite database with Supabase-style `auth`/`storage` stand-ins, then verify RLS, public/admin read rules, contact rate limits, reordering, résumé activation, visitor tracking privacy/limits and storage policies as different roles.
- **Unit tests** (`tests/unit/`) cover validation schemas, URL/slug/format helpers, storage bucket rules, portfolio normalization, auth redirect safety, icon suggestions, translation completeness, the multi-page section registry (route resolution, `#anchor` → page mapping, preview paths and active navigation state), generated CV formatting/sanitisation and visitor analytics helpers.

---

## Deployment

The app is a static SPA built for Cloudflare Pages. Build command `npm run build`, output directory `dist`, and set the three `VITE_*` variables in the Pages project. Full instructions (including custom domains, SPA routing and post-build sitemap behaviour) are in [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).

---

## Documentation

- [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) — manual Supabase project setup, migrations, admin account, storage and auth settings.
- [docs/DATABASE.md](./docs/DATABASE.md) — schema, relationships, RLS policies, RPC reference and storage buckets.
- [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) — Cloudflare Pages deployment, environment variables and custom domains.
- [docs/TROUBLESHOOTING.md](./docs/TROUBLESHOOTING.md) — common issues and fixes (login, permissions, uploads, routing, builds).
