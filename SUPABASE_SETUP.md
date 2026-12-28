# Supabase Setup Guide

This guide walks through every manual step required to connect the portfolio to a fresh Supabase project. Nothing here is automated by the app — you only need to do it once.

**Time required:** ~10 minutes.

---

## 1. Create a Supabase project

1. Sign in at [supabase.com/dashboard](https://supabase.com/dashboard) and click **New project**.
2. Choose an organization, a project name (for example `portfolio-prod`), a strong database password and the region closest to your visitors.
3. Wait for provisioning to finish.

You now have a project with Postgres, Auth, Storage and a REST API. The frontend talks to these directly using the public URL + anon/publishable key.

---

## 2. Run the database migrations

The repository contains twelve ordered migration files in `supabase/migrations/`:

| Order | File | What it creates |
| --- | --- | --- |
| 01 | `20260101000001_foundation.sql` | `admin_users` allow-list, `is_admin()`, shared `updated_at` trigger helper |
| 02 | `20260101000002_schema.sql` | All portfolio content tables, constraints, indexes, triggers |
| 03 | `20260101000003_seed_defaults.sql` | Singleton rows and default sections, navigation and skill categories |
| 04 | `20260101000004_rls.sql` | Row Level Security policies for every table |
| 05 | `20260101000005_api_functions.sql` | Public and admin RPC functions |
| 06 | `20260101000006_storage.sql` | Six storage buckets and their policies |
| 07 | `20260101000007_grants.sql` | Explicit role grants for `anon`, `authenticated`, `service_role` |
| 08 | `20260101000008_classic_defaults.sql` | Intermediate palette defaults from an earlier template release (kept for migration history) |
| 09 | `20260101000009_jade_defaults.sql` | Intermediate palette defaults from an earlier template release (kept for migration history) |
| 10 | `20260101000010_editorial_defaults.sql` | Intermediate defaults from an earlier template release: brick accent (`#b4432f`), light theme, `profiles.portrait_style` (`photo` / `cutout`) and refreshed `get_portfolio` (kept for migration history) |
| 11 | `20260101000011_visitor_analytics.sql` | Privacy-friendly visitor analytics: `page_views` and private salt table, `track_page_view`, `get_visitor_stats`, `admin_clear_page_views` |
| 12 | `20260101000012_restore_jade_defaults.sql` | Current defaults: restores jade accent (`#0f6b57`), migrating installs still on the brick default |

### Option A — SQL Editor (recommended, no tooling needed)

1. In the Supabase dashboard open **SQL Editor → New query**.
2. Paste the full contents of `20260101000001_foundation.sql` and click **Run**.
3. Repeat, in order, for migrations **02 → 12**.

Notes:

- Run the files **one at a time and in order**. The migrations are written to be run once against an empty project; re-running migration 02 or the policy statements in 04/06 will fail because the objects already exist.
- A warning that a statement “will create a policy with RLS enabled” (or similar) is expected — proceed.
- Do not wrap migration 06 in a transaction; it inserts into `storage.buckets` and creates policies on `storage.objects`.
- If you need to start over, the cleanest path is creating a new Supabase project (or dropping and recreating the `public` schema, the six storage buckets, and their policies).

### Option B — Supabase CLI

If your team already uses the Supabase CLI:

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

This repository does not ship a `supabase/config.toml`, so run `npx supabase init` first if your CLI version requires one. The CLI applies the same twelve files in filename order.

### Verify the migrations succeeded

Run this in the SQL Editor:

```sql
select
  (select count(*) from public.site_settings)   as site_settings,   -- 1
  (select count(*) from public.profiles)        as profiles,        -- 1 (unpublished)
  (select count(*) from public.about)           as about,           -- 1 (unpublished)
  (select count(*) from public.section_settings) as sections,       -- 10
  (select count(*) from public.navigation_items) as navigation,     -- 5
  (select count(*) from public.skill_categories) as skill_categories; -- 5
```

The seeded rows are structural defaults only: no bio, portrait, projects or résumé are inserted. The default brand colour is jade (`#0f6b57`) with light as the first-visit theme, and the hero portrait style defaults to `photo` (switch to `cutout` for a transparent-background PNG/WebP in the hero portrait area). The seeded navigation links use `#home`, `#about`, `#projects`, `#experience` and `#contact`; the app resolves each `#section` anchor to its dedicated page (`/`, `/about`, `/projects`, `/experience`, `/contact`). Until you publish the hero profile, the public site shows a **“Coming soon”** screen. Visitor analytics are stored in `public.page_views` with no raw IP addresses and no browser location prompt; localhost, admin, preview and bot traffic is ignored.

> `pgcrypto` is not required — the schema uses Postgres' built-in `gen_random_uuid()`.

---

## 3. Create the administrator account

The portfolio has **no public sign-up flow**. Administrators are Supabase Auth users who are also listed in `public.admin_users`.

1. Open **Authentication → Users → Add user → Create new user**.
2. Enter an email address and a strong password.
3. Enable **Auto Confirm User** (so you can sign in immediately without clicking an email confirmation link).
4. Click **Create user**.

You can create additional administrators later the same way. Never share administrator credentials, and do not turn on public sign-ups as a way to add admins — use the allow-list below.

### Harden email auth (recommended)

In **Authentication → Providers → Email** (wording varies slightly by dashboard version):

- Keep **Enable Email provider** on (password sign-in is used).
- Turn **Allow new users to sign up** off. New users can still be created manually from the Users page, and your existing admin accounts continue to work.

---

## 4. Add the user to the admin allow-list

Being authenticated is not enough to manage content — the user's UUID must exist in `public.admin_users`. This table is intentionally inaccessible through the API (`anon` and `authenticated` have no privileges on it), so it can only be edited in the SQL Editor or with the service-role key.

1. Copy the user's **UID** from **Authentication → Users** (the UUID column), or look it up:

   ```sql
   select id, email from auth.users where email = 'you@example.com';
   ```

2. Insert the allow-list row:

   ```sql
   insert into public.admin_users (user_id, display_name)
   values ('00000000-0000-0000-0000-000000000000', 'Your Name')
   on conflict (user_id) do update set display_name = excluded.display_name;
   ```

   Replace the UUID with the real one.

3. Verify the join:

   ```sql
   select u.email, a.display_name, a.created_at
   from public.admin_users a
   join auth.users u on u.id = a.user_id;
   ```

To revoke dashboard access later:

```sql
delete from public.admin_users where user_id = '<uuid>';
```

Revocation takes effect immediately because `public.is_admin()` is evaluated on every request. You can also delete or ban the Auth user in the dashboard.

> **Why this matters:** an authenticated user who is *not* in `admin_users` can read nothing extra and write nothing. On successful sign-in the app checks `is_admin()` and signs such users straight back out.

---

## 5. Configure Auth URL settings

In **Authentication → URL Configuration**:

- **Site URL** — your production site origin, for example `https://your-portfolio.pages.dev` (use `http://localhost:5173` while developing if you prefer).
- **Redirect URLs** — add:
  - `http://localhost:5173/**`
  - `https://your-portfolio.pages.dev/**`
  - `https://your-custom-domain.com/**` (if you attach a custom domain)

Password sign-in does not require a redirect URL, but setting these keeps password-reset emails and any future magic-link/OTP flows working correctly. This app does not currently implement a self-service password reset; reset passwords from the Users page of the Supabase dashboard if needed.

---

## 6. Storage buckets

Migration 06 creates all six buckets and their policies automatically. Confirm them under **Storage → Buckets**:

| Bucket | Public read | Max file size | Allowed MIME types |
| --- | --- | --- | --- |
| `profile` | Yes | 5 MB | JPEG, PNG, WebP, GIF, AVIF |
| `certifications` | Yes | 10 MB | JPEG, PNG, WebP, GIF, AVIF, PDF |
| `projects` | Yes | 5 MB | JPEG, PNG, WebP, GIF, AVIF |
| `gallery` | Yes | 5 MB | JPEG, PNG, WebP, GIF, AVIF |
| `resumes` | Yes | 10 MB | PDF only |
| `organizations` | Yes | 5 MB | JPEG, PNG, WebP, GIF, AVIF |

The same limits are mirrored in the client (`src/lib/storage.ts`) so oversized or wrong-type files are rejected before uploading.

**About public buckets:** portfolio images and the résumé must be publicly loadable by any visitor, so buckets are public-read. Uploads, overwrites and deletes are restricted to administrators by Storage policies. Never upload private, confidential or sensitive documents — anyone with the file URL can read them.

If the migration created the buckets but you prefer to inspect policies, open **Storage → Policies** and confirm four policies covering all six buckets: public `SELECT`, and admin-only `INSERT`, `UPDATE`, `DELETE`.

---

## 7. Copy API credentials into the frontend

In the Supabase dashboard open **Project Settings → API** (or the **Connect** dialog):

- **Project URL** — e.g. `https://abcdefghijklmnop.supabase.co`
- **Publishable key / anon public key** — the public client key

Create `.env.local` from the template:

```bash
cp .env.example .env.local
```

Then fill in:

```dotenv
VITE_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable-or-anon-key>
VITE_PUBLIC_SITE_URL=http://localhost:5173
```

Rules:

- Use the **base** project URL — do not append `/rest/v1/`.
- Use the **anon / publishable** key only. **Never** put the `service_role` / secret key in `.env.local`, in any `VITE_` variable, or in Cloudflare Pages — it bypasses every RLS policy and would be exposed in the browser bundle.
- `VITE_PUBLIC_SITE_URL` is what canonical links, Open Graph URLs, `sitemap.xml` and `robots.txt` use. Set it to your production origin for production builds.

---

## 8. First login and content checklist

Start the dev server (`npm run dev`) and visit `http://localhost:5173/admin`:

1. Sign in with the administrator email and password from step 3.
2. You should land on the dashboard overview. If sign-in fails with “This account does not have administrator access”, the allow-list row from step 4 is missing or has the wrong UUID.
3. Complete the site before sharing it:
   - **Settings → Branding & SEO** — site name, logo, true brand colour (presets include Jade, Brick Red, Cobalt Blue, Plum, Amber and Charcoal), default theme, SEO title/description, Open Graph image, contact details, footer copy.
   - **Hero** — name, title, intro, location, availability, typing titles, profile photo upload, portrait presentation (**Standard photo — round portrait** or **Cutout — transparent PNG/WebP in the hero portrait area**; opaque photos fall back gracefully), then switch **Published** on. This removes the “Coming soon” screen.
   - **About** — bio, heading, image, stats, then publish.
   - **Résumé** — an optional uploaded PDF appears alongside the dynamic **Download CV** PDF that is generated in the browser from your live website content. Upload a PDF if you want a secondary résumé download, then activate it.
   - **Skills / Experience / Education / Certifications / Projects / Gallery / Achievements / Social links** — add content and publish or make visible.
   - **Settings → Sections & navigation** — reorder, rename or hide sections and nav items. Each visible, non-empty section gets its own page (`/about`, `/skills`, `/experience`, `/projects`, `/education`, `/certifications`, `/achievements`, `/gallery`, `/resume`, `/contact`) plus a preview card on the home page.
4. Use **Preview draft** in the dashboard header to see unpublished and hidden content exactly as it will appear — the home page (`/admin/preview`), each section page (`/admin/preview/about`, `/admin/preview/projects`, …) and project detail pages (`/admin/preview/projects/<slug>`).
5. Send a test message from the public contact form (`/contact`) and confirm it appears in **Admin → Inbox**. Contact submissions are intentionally disabled inside preview mode.
6. Open **Admin → Visitors** after visiting the deployed public site to see page views, approximate regions (timezone/edge country only — no location permission prompt) and traffic sources. Localhost visits are intentionally not recorded.

---

## 9. Security verification checklist

Run through this list before going live:

- [ ] Migrations 01–12 applied in order without errors.
- [ ] Admin user created in **Authentication → Users** and added to `public.admin_users`.
- [ ] Public sign-ups disabled under Authentication → Providers → Email.
- [ ] No `service_role` / secret key appears anywhere in `.env.local`, source code or host environment variables.
- [ ] `contact_messages` inserts only happen through the contact form RPC (`submit_contact_message`); direct table inserts by `anon` are denied by grants + RLS.
- [ ] `page_views` and `page_view_salt` are inaccessible directly to `anon` / `authenticated`; only `track_page_view` accepts public writes and `get_visitor_stats` / `admin_clear_page_views` require an administrator. No raw IPs are stored.
- [ ] Storage buckets are understood to be public-read; nothing private is uploaded.
- [ ] Visiting `/admin` while signed out redirects to `/admin/login`.
- [ ] Signed in as a non-admin Auth user (optional test): the app signs you out and RLS returns no admin data.
- [ ] Auth URL configuration includes your production origin and localhost for development.

### What to do if you suspect a key leaked

The publishable/anon key is designed to be public and is safe **as long as RLS is enabled** (the migrations do that). If a `service_role` key was ever exposed, immediately rotate it in **Project Settings → API → JWT keys / API keys**, update any server-side consumers, and review Auth users and database activity.

---

## 10. Optional: run tests without touching Supabase

`npm test` executes the migration SQL against an in-memory PGlite database (with Supabase-like `auth`/`storage` stand-ins), so you can validate schema, RLS and RPC behaviour locally before or after applying migrations. No Supabase credentials are needed for tests.

For schema details and the complete RPC/RLS reference, see [docs/DATABASE.md](./docs/DATABASE.md).
