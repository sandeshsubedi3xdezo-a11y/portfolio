# Dynamic Portfolio

A production-ready, fully dynamic personal portfolio website with a secure admin dashboard. Every section — hero, about, skills, experience, education, certifications, projects, gallery, achievements, résumé, social links, navigation, footer and SEO settings — is managed from the browser, with no code changes needed to update content.

Built with **React 19**, **Vite**, **TypeScript**, **Tailwind CSS v4**, Radix/shadcn-style primitives and **Supabase** (Postgres + Auth + Storage + Row Level Security), designed for **Cloudflare Pages**.

The interface uses a classic editorial design language: warm paper surfaces, ink typography (Libre Baskerville and Source Sans 3) and an oxblood accent, with a light theme as the default.

> **Backend setup is manual.** This repository ships the SQL migrations and documentation, but no Supabase project is provisioned for you. Follow [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) once, then copy `.env.example` to `.env.local` and run `npm run dev`.

---

## Features

### Public site

- **Hero** — portrait with graceful fallback, name, professional title, optional specialties line (stored in `typing_titles`), short intro, location, availability badge, résumé download, contact CTA and social links.
- **About** — rich text, optional image and editable stat cards.
- **Skills** — grouped by category, icon (brand glyph or Lucide), optional icon image, optional proficiency bar and visibility controls.
- **Experience & Education** — editorial timelines with date ranges, current-position handling, logos, descriptions, responsibilities and technologies.
- **Certifications** — cards with detail dialog, certificate preview, credential ID, verification link and featured flag.
- **Projects** — category filters, featured ordering, cover images, detail pages at `/projects/:slug` with Markdown-style rich text, screenshot gallery/lightbox, tech stack, GitHub and live links.
- **Gallery** — responsive masonry-style grid, category filters, lightbox with previous/next and zoom, lazy-loaded images.
- **Achievements & Activities** — category icons, organization, date, description and external link.
- **Résumé** — active PDF with view and forced-download actions (managed atomically from the dashboard).
- **Contact** — validated form (React Hook Form + Zod) that writes through a controlled, rate-limited Supabase RPC. Messages land in the admin inbox.
- **Footer** — dynamic copyright year, editable heading/description, quick navigation, social links and back-to-top.
- **Polish** — light/dark toggle with the saved preference applied before first paint, editable brand colour, default theme setting (light, dark or system), English + Nepali UI dictionaries (typed for completeness), dynamic SEO/Open Graph tags, custom 404, sitemap and robots.

### Admin dashboard (`/admin`)

- Protected by Supabase Auth plus a database **admin allow-list** (`public.admin_users`). Authentication and authorization are enforced by Postgres RLS — hiding UI is never the security boundary.
- Sidebar layout with mobile sheet navigation, unread inbox badge, theme toggle and sign-out.
- Overview with live content counts, recent messages and quick links.
- Full CRUD with confirmations, loading skeletons, empty/error states, success/error toasts and publish/visibility toggles for:
  Hero, About (with stats), Skills (categories + skills), Experience, Education, Certifications, Projects (with screenshot manager), Gallery (categories + bulk photo upload), Achievements, Résumé, Social links, Inbox, Media library and Settings.
- **Website settings** — identity, branding colour, default theme, SEO/OG fields, contact details, footer copy, plus drag-and-drop ordering & visibility for sections and navigation items.
- **Media library** — XHR uploads with real progress, bucket rules enforced client-side and server-side, usage tracking (`get_media_usage`) so only unused files can be deleted, and automatic rollback of orphaned uploads.
- **Live draft preview** — `/admin/preview` and `/admin/preview/projects/:slug` render unpublished and hidden content for signed-in administrators only, with draft badges and a preview bar.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 19, React Router 7, Tailwind CSS 4, Radix primitives, Lucide icons, Sonner |
| Data | Supabase JS 2, TanStack Query 5 |
| Forms | React Hook Form 7, Zod 4 |
| Build | Vite 8, TypeScript 6, Fontsource variable fonts (Fraunces, Manrope, JetBrains Mono) |
| Tests | Vitest 5, PGlite (runs the real migrations against in-memory Postgres) |
| Hosting | Cloudflare Pages (static SPA) |

---

## Quick start

**Prerequisites:** Node.js ≥ 20.19 (Node 22 LTS recommended), npm, and a Supabase project.

1. **Set up Supabase** — follow [SUPABASE_SETUP.md](./SUPABASE_SETUP.md). In short:
   - Run the seven SQL migrations in `supabase/migrations/` in order.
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

The post-build script reads published projects from the anonymous `get_portfolio` RPC when Supabase credentials are available at build time; otherwise it falls back to a single home-page URL so the build never fails because of network or configuration issues.

---

## Routes

| Route | Description |
| --- | --- |
| `/` | Public portfolio (single page with section anchors). |
| `/projects/:slug` | Public project detail page. |
| `/admin/login` | Administrator sign-in. |
| `/admin` | Dashboard overview. |
| `/admin/hero`, `/admin/about`, `/admin/skills`, `/admin/experience`, `/admin/education`, `/admin/certifications`, `/admin/projects`, `/admin/gallery`, `/admin/achievements`, `/admin/resume`, `/admin/social-links`, `/admin/inbox`, `/admin/media`, `/admin/settings` | Content management. |
| `/admin/preview` | Live draft preview of the home page (admin only). |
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
│  │  ├─ portfolio/            # Public data hooks, sections, PortfolioSite assembly
│  │  └─ theme/                # Theme + brand colour provider
│  ├─ hooks/                   # useSeo and shared hooks
│  ├─ i18n/                    # Typed English/Nepali dictionaries + provider
│  ├─ lib/                     # env, supabase client, storage, icons, theme, utils, errors
│  ├─ pages/                   # Public pages + admin pages
│  ├─ types/                   # Shared TypeScript domain types
│  ├─ App.tsx / main.tsx       # Routing, providers, entry point
│  └─ index.css                # Tailwind v4 theme tokens and base styles
├─ supabase/migrations/        # 7 ordered SQL migrations (schema, RLS, RPCs, storage, grants)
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

- **Database tests** (`tests/database/portfolio.test.ts`) boot the real migration SQL on an in-memory PGlite database with Supabase-style `auth`/`storage` stand-ins, then verify RLS, public/admin read rules, contact rate limits, reordering, résumé activation and storage policies as different roles.
- **Unit tests** (`tests/unit/`) cover validation schemas, URL/slug/format helpers, storage bucket rules, portfolio normalization, auth redirect safety, icon suggestions and translation completeness.

---

## Deployment

The app is a static SPA built for Cloudflare Pages. Build command `npm run build`, output directory `dist`, and set the three `VITE_*` variables in the Pages project. Full instructions (including custom domains, SPA routing and post-build sitemap behaviour) are in [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).

---

## Documentation

- [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) — manual Supabase project setup, migrations, admin account, storage and auth settings.
- [docs/DATABASE.md](./docs/DATABASE.md) — schema, relationships, RLS policies, RPC reference and storage buckets.
- [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) — Cloudflare Pages deployment, environment variables and custom domains.
- [docs/TROUBLESHOOTING.md](./docs/TROUBLESHOOTING.md) — common issues and fixes (login, permissions, uploads, routing, builds).
