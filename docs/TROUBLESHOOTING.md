# Troubleshooting

Use this page when something does not work as expected. Each entry lists the symptom, the likely cause and the fix.

---

## Configuration & startup

### The app shows a “configuration required” screen instead of the portfolio

- **Cause:** `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` is missing or empty.
- **Fix:** Copy `.env.example` to `.env.local` in the project root, fill in both values from **Supabase → Project Settings → API**, then restart `npm run dev` (Vite only reads env files at startup). For Cloudflare Pages, add both variables to the project and redeploy — variables are baked in at build time.

### Supabase requests fail with “Invalid API key” or hit the wrong host

- Check `VITE_SUPABASE_URL` is the project base URL (`https://<ref>.supabase.co`) **without** `/rest/v1` or a trailing slash. The app strips a trailing `/rest/v1`, but a typo in the project ref will still fail.
- Use the **anon / publishable** key, not the `service_role` key and not a legacy JWT from another project.

### `npm run dev` starts on a different port

Vite is configured for port `5173`. If it is busy, Vite picks the next free port; update Supabase Auth URL settings if you rely on that origin.

---

## Login & administrator access

### “This account does not have administrator access”

The Auth user exists, but its UUID is not in `public.admin_users` (or the wrong UUID was inserted).

```sql
select u.id, u.email, a.display_name
from auth.users u
left join public.admin_users a on a.user_id = u.id
where u.email = 'you@example.com';
```

If `display_name` is null:

```sql
insert into public.admin_users (user_id, display_name)
values ('<paste-the-id-from-above>', 'Your Name')
on conflict (user_id) do nothing;
```

Sign in again. Being “authenticated” alone is never enough.

### Sign-in says invalid credentials / email not confirmed

- Verify the password in the Supabase dashboard (**Authentication → Users → user menu → Reset password** or update password).
- If the user was created without **Auto Confirm User**, confirm the email from the Users page (or delete and recreate the user with auto-confirm enabled).
- If you disabled public sign-ups (recommended), that is fine — manually created users still sign in normally.

### `/admin` redirects back to `/admin/login` even after a successful login

- The account is not an administrator, so `is_admin()` returned false and the provider immediately signed the session out. Add the user to `public.admin_users` (see above).
- A transient network error while calling `is_admin()` also prevents admin access without destroying the session; refresh once the network is back.
- If the URL was `/admin/login?next=...`, only admin paths are honored (`safeNextPath`). Anything else falls back to `/admin`.

### Logged in on one browser/device but not another

Sessions are stored per browser. Sign in on each device. Clearing site data or `localStorage` signs you out.

### A non-admin signed in through another client (e.g. Supabase JS directly) can still do damage?

No. RLS denies every write and restricted read based on `public.is_admin()`. Ensure you ran all twelve migrations, including grants and policies.

---

## Public content & preview

### The site shows “Coming soon” after logging in

The hero profile is unpublished (`profiles.is_published = false`), which is the default seed state. Open **Admin → Hero**, fill in your details and switch **Published** on. `about` must also be published for the About section to appear publicly.

### New content doesn’t appear on the public site

Check the relevant publish/visibility flag for that table:

- `is_published` — hero, about, experience, education, certifications, projects, achievements.
- `is_visible` — skill categories, skills, gallery images, social links, navigation items, sections.
- `is_active` — résumé (only one can be active).
- Contact messages are private to the signed-in admin inbox.

Use **Preview draft** (`/admin/preview` for the home page, `/admin/preview/:section` such as `/admin/preview/about` or `/admin/preview/projects` for a dedicated section page, and `/admin/preview/projects/:slug` for a project) to confirm drafts look right before publishing. A section with no published content has no public page — its URL shows the “This section is not available yet” state until you publish something in it.

### A navigation link or contact button disappeared

Navigation items with `#section` targets (for example `#projects`) resolve to that section’s dedicated page (`/projects`) and only render when the section is visible and has published content. Hidden sections and empty sections are omitted from the public site, so links pointing at them — and the header/hero “Let’s talk” button when Contact is hidden — disappear automatically. Re-enable the section, publish at least one item in it, or point the navigation item at an external URL or an explicit path (such as `/contact` or `/projects/my-project`) instead. A legacy `/#projects` link still forwards to `/projects` once the section is available.

### Preview shows some sections dimmed or with a “draft/hidden” overlay

That is intentional. Preview renders every section, including hidden or unpublished ones, dimmed so you can distinguish drafts from live content. The public site omits them.

### Preview fails with “Administrator access required” (SQLSTATE `42501`)

`get_portfolio(true)` / `get_project(slug, true)` require an administrator. Make sure you are signed in as an allow-listed user. If you call the RPC manually with `p_preview: true` while using the anon key, this error is expected.

### A published project link returns 404

- Confirm `is_published` is true and the slug is correct and lowercase (`my-project`, not `My Project`).
- On Cloudflare Pages, ensure `public/_redirects` (copied to `dist/_redirects`) exists and that no `public/404.html` is present, otherwise deep links break (see [DEPLOYMENT.md](./DEPLOYMENT.md#4-spa-routing-deep-links)).

---

## Contact form

### “Too many messages sent recently” / RPC error on submit

`submit_contact_message` allows **3 messages per email address per 15 minutes**. Wait a few minutes or use another email while testing. Inbox messages count against the limit even if they are read/archived.

### Contact form fails with a “function not found” or schema-cache error

Migration 05 (API functions) or migration 07 (grants) was not applied. Re-run them in order in the SQL editor. If the Supabase API caches the schema, wait a moment or reload the API schema in **Project Settings → API**.

### The contact form does not appear inside `/admin/preview`

That is intentional. Preview mode replaces the form with a notice so test submissions can never be written to the real inbox. Open the public site (not `/admin/preview`) to test the live form.

### Messages never appear in Admin → Inbox

- Confirm the insert really happened: `select * from public.contact_messages order by created_at desc limit 5;`
- Check the Inbox filters — read/archived messages may be filtered out.
- Confirm you are signed in as an administrator (RLS hides the inbox from everyone else).

---

## Media & uploads

### Upload fails immediately with a type or size message

Client and server enforce the same limits:

| Bucket | Limit | Allowed types |
| --- | --- | --- |
| `profile`, `projects`, `gallery`, `organizations` | 5 MB | JPEG, PNG, WebP, GIF, AVIF |
| `certifications` | 10 MB | images above + PDF |
| `resumes` | 10 MB | PDF only |

Convert large PNG screenshots to WebP/JPEG or resize them. File extensions disguised as images are rejected by MIME type checks.

### Upload reaches 100% then fails with “new row violates row-level security policy” / permission denied

- Migration 06 (storage buckets + policies) or migration 04/07 was not fully applied.
- You are signed in, but not as an administrator. Every storage write and `media` insert checks `public.is_admin()`.
- Check **Storage → Policies** and **Storage → Buckets** in Supabase. Re-run migration 06 if the buckets exist but the policies are missing (drop conflicting policy names first if needed).

### Upload fails with “Bucket not found”

Migration 06 did not create the buckets. Run it, or create the six buckets manually with the exact names and limits from [SUPABASE_SETUP.md](./SUPABASE_SETUP.md#6-storage-buckets).

### Upload progress stays at 0% or throws “Network error while uploading”

Large files on a slow or interrupted connection can trigger this. Retry on a stable network. Confirm the Supabase URL is correct and that browser extensions or corporate proxies are not blocking `PUT` requests to `https://<ref>.supabase.co/storage/v1/object/...`.

### “File uploaded but its metadata could not be saved”

The object reached Storage but inserting into `public.media` failed (usually RLS/grants or a duplicate `(bucket, path)`). The uploader attempts to remove the stored object automatically. Verify migrations 04, 06 and 07; try again with a fresh filename.

### The delete button in the media library is disabled

The media library only deletes **unused** files. `get_media_usage()` counts references across content tables:

- **In use** — remove or replace the references first, then refresh the page.
- **Checking usage…** — the usage query has not finished or failed. Retry; if it fails repeatedly, confirm `get_media_usage` exists and you are an administrator.
- **Résumé files** — managed from **Admin → Résumé**, which deletes the résumé record and the stored PDF together.

### Résumé upload/activation problems

- The primary **Download CV** PDF is generated in the browser from live website content, so it works even without uploading a PDF.
- Uploaded secondary résumé PDFs must be `application/pdf` and up to 10 MB.
- Activating a newer résumé calls `admin_activate_resume`, which atomically sets the previous one inactive. If it fails with “Resume not found”, refresh and retry.
- Only the active uploaded résumé is visible publicly.

---

## Visitor analytics

### Visitors page shows no data or missing visits

- Analytics only record on the deployed public site with a normal browser. Visits on `localhost` / `127.0.0.1`, `/admin` routes (including preview), bots, headless browsers and paths outside the public portfolio routes are skipped by design.
- Confirm migration 11 (`20260101000011_visitor_analytics.sql`) is applied and that no browser extension is blocking Supabase requests.
- No browser location permission is ever requested; approximate regions come only from the visitor's timezone and, when supplied by the edge proxy, a country header. Raw IP addresses are never stored, so existing rows cannot be retroactively geolocated.

---

## Theme, language & appearance

### Brand colour or default theme changes don’t stick

Changes apply after saving **Admin → Settings** and invalidating the portfolio query. A visitor who manually toggled the theme keeps their local preference (`localStorage['folio-theme']`), and a visitor-chosen accent is stored in `localStorage['folio-accent']`; the admin defaults only apply to first-time visitors. To re-test default behaviour, clear those keys in DevTools → Application → Local Storage.

### A dark/light flash on first paint

The inline script in `index.html` sets the theme class before React mounts. If a custom Content Security Policy blocks inline scripts, add its hash or `'unsafe-inline'` for `script-src` (see [DEPLOYMENT.md](./DEPLOYMENT.md#7-optional-security-headers)).

### Language toggle shows English text in some places

UI labels come from `src/i18n/translations.ts` (`en` and `ne`); content you author in the dashboard (bio, project descriptions, section labels) is not translated automatically — write content in the language(s) you want visitors to read. If you add a new UI key, TypeScript requires it in both dictionaries.

### An icon appears as a generic sparkle or globe

Unknown icon names fall back gracefully. Use the icon pickers in the dashboard, which offer brand glyphs (GitHub, LinkedIn, X, etc.) and a curated Lucide set from `src/lib/icons.tsx`. If an uploaded image fails to load, the UI falls back to the icon or initials.

---

## SEO, sitemap & robots

### `dist/sitemap.xml` only lists the home page

Expected when Supabase env vars are unavailable at build time, the RPC call fails, or nothing is published yet (unpublished profile, no visible/non-empty sections, no published projects). Check the build log for a `[postbuild]` warning. Ensure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` exist in the Pages build environment, then redeploy. The sitemap includes the home page, each publicly available section page (`/about`, `/skills`, …, `/contact`) and every project with `is_published = true`; hidden or empty sections are intentionally left out.

### Sitemap/robots URLs point to `your-portfolio.pages.dev` or a preview URL

Set `VITE_PUBLIC_SITE_URL` to your production origin (custom domain, no trailing slash) in the build environment and redeploy. The post-build script uses it for both files.

### `robots.txt` still shows the placeholder

`public/robots.txt` is only a source fallback; the build overwrites `dist/robots.txt` with the correct sitemap URL. If you are inspecting the repo copy rather than `dist/`, that is expected.

### Open Graph preview images are missing in social shares

- Set `site_settings.og_image_url` in **Admin → Settings** to an absolute public image URL (for example from the Media library).
- Make sure `VITE_PUBLIC_SITE_URL` is the final public origin; OG URLs are built from it.
- Social platforms cache previews — re-scrape or wait after changing metadata.

---

## Build, tests & deployment

### `npm run build` fails with TypeScript errors

Run `npm run typecheck` to see the full list. Common causes: stale local edits, or dependencies installed with an older lockfile — remove `node_modules` and run `npm ci`. Node must be ≥ 20.19; use Node 22.

### Cloudflare Pages build fails on `tsc` or uses an old Node version

Set `NODE_VERSION=22` in the Pages project's environment variables and redeploy. Also confirm the build command is `npm run build`, the output directory is `dist`, and the root directory is the repository root (where `package.json` lives).

### `npm test` fails to start PGlite or times out

The database tests run real migrations in an in-memory Postgres (WASM). On restricted machines, antivirus or proxy tools may block WASM loading. Ensure Node 20.19+ / 22 is used and run `npm test` again; the suite needs no network or Supabase credentials.

### Cloudflare Pages shows “404 Not Found” on refresh for `/admin` or `/projects/...`

`_redirects` is missing from `dist/`. Confirm `public/_redirects` exists with `/* /index.html 200`, rebuild, and inspect `dist/_redirects`. Also delete any `public/404.html` — it overrides SPA routing on Cloudflare Pages.

### A dashboard change does not show up for visitors

Public data is cached by TanStack Query for 30 seconds per browser tab (`staleTime: 30_000`). Refresh or wait 30 seconds. The admin mutations invalidate both admin queries and the public portfolio query immediately in the admin's own tab. Also double-check the item is published/visible.

### A new Supabase migration needs to be deployed

Apply the SQL to production first (additive and compatible with the current frontend), then deploy the frontend that depends on it. Rollbacks in Cloudflare Pages revert only static files, not database changes.

---

## Quick diagnostic SQL

Run these in the Supabase SQL editor when something seems off:

```sql
-- Who are the administrators?
select u.email, a.display_name, a.created_at
from public.admin_users a
join auth.users u on u.id = a.user_id
order by a.created_at;

-- Is the hero published? (public site replaces "Coming soon" when true)
select id, full_name, is_published from public.profiles;

-- Which sections/nav items are visible?
select section_key, label, is_visible, display_order from public.section_settings order by display_order;
select label, href, is_visible, display_order from public.navigation_items order by display_order;

-- Recent messages and total counts
select name, email, subject, is_read, is_archived, created_at
from public.contact_messages order by created_at desc limit 10;

-- Active résumé
select file_name, file_path, is_active, created_at from public.resumes order by created_at desc;

-- Visitor analytics totals
select count(*) as views, count(distinct visitor_key) as approximate_unique_visitors,
       max(viewed_at) as latest_view
from public.page_views;
```

`get_media_usage()`, `admin_reorder()`, `get_visitor_stats()` and `admin_clear_page_views()` check `public.is_admin()` using `auth.uid()`, so they cannot be tested from the SQL editor (which has no JWT). Call them from the dashboard or a client signed in as an administrator.

For setup steps see [SUPABASE_SETUP.md](../SUPABASE_SETUP.md); for schema details see [DATABASE.md](./DATABASE.md); for deployment see [DEPLOYMENT.md](./DEPLOYMENT.md).
