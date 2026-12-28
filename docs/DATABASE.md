# Database Reference

The portfolio backend lives entirely in Supabase: PostgreSQL tables, Row Level Security, `SECURITY DEFINER` RPC functions and six Storage buckets. The frontend never uses a server of its own and never sees a `service_role` key.

- **Migrations:** `supabase/migrations/20260101000001_foundation.sql` … `20260101000012_restore_jade_defaults.sql` (apply in order — see [SUPABASE_SETUP.md](../SUPABASE_SETUP.md)). Migrations 08, 09 and 10 are earlier palette defaults kept for history; migration 10 also adds `profiles.portrait_style` and refreshes `get_portfolio`; migration 11 adds privacy-friendly visitor analytics (`page_views`, `page_view_salt` and three RPCs); migration 12 restores jade (`#0f6b57`) as the current accent default.
- **TypeScript mirror:** `src/types/portfolio.ts` and `src/features/admin/schemas.ts`.
- **Verification:** `tests/database/portfolio.test.ts` runs the real migrations on PGlite and asserts the behaviours documented here.

---

## 1. Entity relationships

```text
auth.users ──1:1── public.admin_users        (allow-list; API-inaccessible)
auth.users ──1:N── public.media.uploaded_by  (SET NULL)
auth.users ──1:N── public.resumes.uploaded_by (SET NULL)

public.about ──1:N── public.about_stats      (ON DELETE CASCADE)

public.skill_categories ──1:N── public.skills (category_id, ON DELETE SET NULL)

public.projects ──1:N── public.project_images (ON DELETE CASCADE)

public.gallery_categories ──1:N── public.gallery_images (category_id, ON DELETE SET NULL)

site_settings, profiles, about   → singleton tables (unique boolean `singleton`)
contact_messages                 → standalone inbox
social_links, achievements, experiences, education, certifications,
resumes, navigation_items, section_settings → standalone content tables
```

Files never live in Postgres. Tables store public URLs (and, for `media`, the bucket + path metadata), while the binaries live in Supabase Storage.

---

## 2. Tables

All content tables use `uuid` primary keys defaulting to `gen_random_uuid()` and `created_at` / `updated_at` timestamptz columns. `updated_at` is maintained by triggers (see §7).

### Singleton content

| Table | Key columns | Notes |
| --- | --- | --- |
| `site_settings` | `singleton` (unique), `site_name` (1–80 chars, default `'Portfolio'`), `site_logo_url`, `favicon_url`, `primary_color` (`#rrggbb`, default `#0f6b57`), `default_theme` (`light`/`dark`/`system`, default `light`), `seo_title` (≤120), `seo_description` (≤320), `og_image_url`, `contact_email`, `contact_phone`, `location`, `footer_heading`, `footer_description` | One row seeded by migration 03. Publicly readable. |
| `profiles` | `singleton` (unique), `full_name`, `professional_title`, `short_intro` (≤700), `location`, `availability_status`, `availability_label`, `typing_titles text[]`, `profile_image_url`, `portrait_style` (`photo`/`cutout`, default `photo`), `is_published` (default false) | Hero content. Public reads require `is_published = true`. `typing_titles` are displayed as a static specialties list under the professional title. `portrait_style` selects the standard round portrait or a transparent cutout in the hero portrait area; opaque images selected as cutout fall back to the round view in the UI. |
| `about` | `singleton` (unique), `heading`, `bio`, `background`, `interests text[]`, `image_url`, `is_published` (default false) | One row seeded unpublished. |
| `about_stats` | `about_id → about(id) ON DELETE CASCADE`, `label` (1–80), `value` (1–40), `display_order` | Indexed on `(about_id, display_order)`. |

### Content tables

| Table | Columns | Constraints & indexes |
| --- | --- | --- |
| `skill_categories` | `name` (1–80), `slug` (unique, `^[a-z0-9]+(-[a-z0-9]+)*$`), `description` (≤300), `display_order`, `is_visible` | Category is visible to the public only when `is_visible`. |
| `skills` | `category_id → skill_categories(id) ON DELETE SET NULL`, `name` (1–100), `icon` (≤60), `icon_url`, `proficiency` (smallint 0–100), `display_order`, `is_visible` | Index `(category_id, display_order)`. A skill is public only when itself visible and its category is null or visible. |
| `experiences` | `company_name` (1–160), `position` (1–160), `employment_type`, `location`, `start_date` (required), `end_date`, `is_current`, `description`, `responsibilities text[]`, `technologies text[]`, `company_logo_url`, `display_order`, `is_published` | Checks: `end_date >= start_date`; `is_current` requires `end_date IS NULL`. |
| `education` | `institution_name` (1–180), `degree` (1–160), `field_of_study`, `start_date` (required), `end_date`, `grade`, `description`, `institution_logo_url`, `display_order`, `is_published` | Check: `end_date >= start_date` when present. |
| `certifications` | `title` (1–180), `issuing_organization` (1–180), `issue_date` (required), `expiration_date`, `credential_id`, `credential_url`, `image_url`, `organization_logo_url`, `description`, `is_featured`, `display_order`, `is_published` | Check: `expiration_date >= issue_date` when present. |
| `projects` | `title` (1–160), `slug` (unique, same slug regex, ≤120), `short_description` (≤360), `detailed_description`, `cover_image_url`, `technologies text[]`, `github_url`, `live_url`, `category` (≤80), `completion_date`, `is_featured`, `display_order`, `is_published` | Indexes on `(display_order, completion_date desc)` and `(category)`. |
| `project_images` | `project_id → projects(id) ON DELETE CASCADE` (required), `image_url` (required), `caption` (≤240), `display_order` | Index `(project_id, display_order)`. |
| `gallery_categories` | `name` (1–80), `slug` (unique, slug regex), `display_order` | Always public. Indexed on `(display_order)`. |
| `gallery_images` | `title` (≤140), `caption` (≤400), `category_id → gallery_categories(id) ON DELETE SET NULL`, `image_url` (required), `uploaded_at`, `is_featured`, `is_visible`, `display_order` | Indexes `(category_id, display_order)` and `(is_visible, display_order)`. |
| `achievements` | `title` (1–180), `description`, `category` in `award, competition, hackathon, leadership, volunteering, community, other`, `date`, `organization` (≤180), `image_url`, `external_url`, `display_order`, `is_published` | Index `(display_order, date desc)`. |
| `social_links` | `platform` (1–60), `label` (≤80), `url` (1–500, required), `icon` (≤60), `display_order`, `is_visible` | Public reads require `is_visible`. |
| `contact_messages` | `name` (2–120), `email` (valid email, ≤254), `subject` (2–200), `message` (10–5000), `is_read`, `is_archived` | Inbox indexes `(is_archived, is_read, created_at desc)` and `(lower(email), created_at desc)` (rate-limit lookup). Admin-only; no direct client inserts. |
| `navigation_items` | `label` (1–60), `href` (1–500), `display_order`, `is_visible` | Seeded with 5 links. Public reads require `is_visible`. |
| `section_settings` | `section_key` (unique, `^[a-z][a-z0-9_-]{1,40}$`), `label` (1–80), `is_visible`, `display_order` | Seeded with 10 sections (`about, skills, experience, projects, education, certifications, achievements, gallery, resume, contact`). Public reads require `is_visible`. |

### Media, résumés, analytics and auth

| Table | Columns | Constraints & notes |
| --- | --- | --- |
| `media` | `bucket` in (`profile`, `certifications`, `projects`, `gallery`, `resumes`, `organizations`), `path`, `url`, `file_name` (1–255), `mime_type` (≤120), `size_bytes` (≥0), `folder` (≤120), `uploaded_by → auth.users(id) ON DELETE SET NULL default auth.uid()`, `created_at` | `unique (bucket, path)`. Admin-only via RLS; no `anon` access at all. |
| `resumes` | `file_name` (1–255), `file_path` (unique), `file_size` (≥0), `mime_type` (must equal `application/pdf`), `is_active` (default false), `uploaded_by → auth.users(id) ON DELETE SET NULL default auth.uid()` | Partial unique index `resumes_single_active_idx ON (is_active) WHERE is_active = true` allows at most one active résumé. Public reads require `is_active`. |
| `page_views` | `id bigint generated always as identity`, `viewed_at` (default `now()`), `path` (≤300), `referrer_host` (host only), `country` (2-letter code), `timezone` (≤64), `language` (≤16), `device` (`desktop`/`tablet`/`mobile`), `browser`, `visitor_key` (salted MD5 hash) | Created by migration 11. Indexes on `(viewed_at desc)`, `(path)` and `(visitor_key, viewed_at desc)`. RLS enabled with **no** `anon`/`authenticated` privileges or policies — written only through `track_page_view()`, read only through admin-only `get_visitor_stats()`. Never stores raw IP addresses or user agents. |
| `page_view_salt` | `id boolean PK default true check (id)`, `salt` | Private per-install salt used by `track_page_view()` to hash visitor fingerprints. RLS enabled; no API role access. |
| `admin_users` | `user_id uuid PK → auth.users(id) ON DELETE CASCADE`, `display_name`, `created_at` | Allow-list for `public.is_admin()`. RLS enabled and **no policies or grants** for API roles — editable only from the SQL editor / service role. |

---

## 3. Storage buckets

Created and configured by migration 06 (`storage.buckets` upsert + policies on `storage.objects`).

| Bucket | Public read | Size limit | MIME types |
| --- | --- | --- | --- |
| `profile` | Yes | 5 MB | `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/avif` |
| `certifications` | Yes | 10 MB | images above + `application/pdf` |
| `projects` | Yes | 5 MB | images above |
| `gallery` | Yes | 5 MB | images above |
| `resumes` | Yes | 10 MB | `application/pdf` only |
| `organizations` | Yes | 5 MB | images above |

Policies on `storage.objects`:

- `SELECT` for `anon, authenticated` on objects in these six buckets (public delivery).
- `INSERT`, `UPDATE`, `DELETE` for `authenticated` only when `public.is_admin()` is true and the bucket is one of the six.

Client-side upload rules (`BUCKET_RULES` in `src/lib/storage.ts`) mirror the size/MIME limits so bad files are rejected early. `removeUploadedMedia()` (also in `src/lib/storage.ts`) rolls back both the stored object and its `media` row when a content insert fails after upload (gallery, project screenshots and résumé uploads).

---

## 4. Functions (RPC reference)

All functions are `SECURITY DEFINER` with `search_path = ''`. Execute grants are defined in migration 07, with analytics grants in migration 11.

| Function | Signature | Execute allowed | Behaviour |
| --- | --- | --- | --- |
| `is_admin()` | `() → boolean` (stable) | `anon`, `authenticated`, `service_role` | True when `auth.uid()` exists in `public.admin_users`. Returns false for anonymous callers. |
| `get_portfolio(p_preview boolean default false)` | `→ jsonb` (stable) | `anon`, `authenticated`, `service_role` | Returns the entire site payload in one request: `settings`, `profile`, `about` (with `stats`), `skill_categories`, `skills`, `experiences`, `education`, `certifications`, `projects` (with `images`), `gallery_categories`, `gallery_images`, `achievements`, `social_links`, `navigation_items`, `section_settings`, `resume`. All collections are ordered by `display_order, created_at` (or documented fallbacks). Public calls filter to published/visible rows; `profile` / `about` return `null` until published. `p_preview = true` includes drafts and requires an administrator, otherwise raises SQLSTATE `42501`. In preview mode the résumé includes inactive rows (active first). |
| `get_project(p_slug text, p_preview boolean default false)` | `→ jsonb` (stable) | `anon`, `authenticated`, `service_role` | Returns one project (public columns + ordered `images`). Unpublished slugs return `null` unless `p_preview = true` as an administrator (else `42501`). |
| `submit_contact_message(p_name, p_email, p_subject, p_message)` | `(text, text, text, text) → uuid` (volatile) | `anon`, `authenticated`, `service_role` | The only write path for contact messages. Trims inputs, lowercases email, enforces name 2–120, valid email ≤254, subject 2–200, message 10–5000, and limits each email to **3 messages per 15 minutes** (raises `P0001` on the 4th). Returns the new message id. |
| `admin_reorder(p_table text, p_ids uuid[])` | `→ void` (volatile) | `authenticated`, `service_role` | Administrator only (else `42501`). Accepts a whitelisted table name and assigns `display_order = i * 10` to the supplied ids in order. Allow-list: `about_stats`, `skill_categories`, `skills`, `experiences`, `education`, `certifications`, `projects`, `project_images`, `gallery_categories`, `gallery_images`, `achievements`, `social_links`, `navigation_items`, `section_settings`. Unknown tables raise `22023`. |
| `admin_activate_resume(p_id uuid)` | `→ void` (volatile) | `authenticated`, `service_role` | Administrator only. Atomically deactivates the currently active résumé and activates `p_id` (raises `P0002` when missing, `42501` when not admin). Preserves the single-active unique index. |
| `get_media_usage()` | `→ table(media_id uuid, usage_count bigint)` (stable) | `authenticated`, `service_role` | Administrator only. Counts references to each `media` row's URL (or path for résumés) across profile, about, site settings, skills, experiences, education, certifications, projects, project images, gallery images, achievements and résumés. |
| `track_page_view(p_path, p_referrer, p_timezone, p_language)` | `(text, text, text, text) → void` (volatile) | `anon`, `authenticated`, `service_role` | The only public write path for analytics. Trims the path and ignores invalid paths, `/admin%` routes, obvious bots/headless browsers, and visitors exceeding **120 views per hour**. Keeps only the referrer host (dropping self and localhost referrers), normalizes timezone/language, derives device and browser family from the request user agent, accepts a 2-letter edge country header when present, and stores a salted MD5 visitor hash for approximate unique counts. Raw IPs and user agents are discarded. |
| `get_visitor_stats(p_days integer default 30)` | `→ jsonb` (stable) | `authenticated`, `service_role` | Administrator only (else `42501`). Clamps `p_days` to 1–365 and returns totals, unique visitors, today's counts, all-time views, a UTC daily series, top pages, referrers, approximate locations (country/timezone), devices, browsers and the latest 30 recent visits without exposing visitor hashes. |
| `admin_clear_page_views()` | `→ bigint` (volatile) | `authenticated`, `service_role` | Administrator only (else `42501`). Deletes every row in `public.page_views` and returns the deleted count. |

> **Why RPCs instead of many round trips?** The public site fetches once via `get_portfolio` and project pages via `get_project`, keeping the page fast and consistent. Admin CRUD uses direct table access protected by RLS.

---

## 5. Row Level Security

RLS is enabled on every table. Policies are defined in `20260101000004_rls.sql`.

### Public (`anon`) and any signed-in user

| Table | Public read condition |
| --- | --- |
| `site_settings` | all rows |
| `profiles` | `is_published` |
| `about` | `is_published` |
| `about_stats` | parent `about.is_published` |
| `skill_categories` | `is_visible` |
| `skills` | `is_visible` |
| `experiences`, `education`, `certifications`, `achievements` | `is_published` |
| `projects` | `is_published` |
| `project_images` | parent `projects.is_published` |
| `gallery_categories` | all rows |
| `gallery_images` | `is_visible` |
| `social_links`, `navigation_items`, `section_settings` | `is_visible` |
| `resumes` | `is_active` |
| `contact_messages`, `media`, `admin_users`, `page_views`, `page_view_salt` | no access |

### Administrators (`public.is_admin()`)

- Every content table has an `ALL` policy for `authenticated` guarded by `public.is_admin()` (using and with check), enabling create/update/delete from the dashboard.
- `contact_messages`: `SELECT`, `UPDATE`, `DELETE` policies for administrators. There is deliberately **no `INSERT` policy** — inserts happen only through `submit_contact_message()`.
- `media`: `ALL` policy for administrators; no `anon` grants.
- `admin_users`: no policies at all; plus `REVOKE ALL` in migration 07. `is_admin()` reads it via `SECURITY DEFINER`.
- `page_views` and `page_view_salt`: no RLS policies and no `anon`/`authenticated` table privileges. Aggregated reads and clearing happen only through `get_visitor_stats()` / `admin_clear_page_views()`, which check `public.is_admin()` internally; `track_page_view()` is the sole insert path for visitors.

Because policies are permissive, an administrator's own authenticated requests satisfy both the admin policy and any public policy. Everyone else only ever sees published/visible rows.

### Grants (migrations 07 and 11)

- `SELECT` on publicly readable tables granted to `anon, authenticated` (combined with RLS).
- `INSERT, UPDATE, DELETE` on admin-managed tables granted to `authenticated` (combined with `is_admin()` RLS).
- `contact_messages`: `SELECT, UPDATE, DELETE` granted to `authenticated`; `anon` and direct inserts revoked.
- `media`: all privileges revoked from `anon, authenticated`, then `SELECT, INSERT, UPDATE, DELETE` granted to `authenticated` (RLS restricts to admins).
- `admin_users`: all revoked from `anon, authenticated`.
- `page_views` and `page_view_salt`: all privileges revoked from `public, anon, authenticated`; granted only to `service_role` (migration 11). Function `EXECUTE` on `track_page_view` is granted to `anon, authenticated, service_role`; `get_visitor_stats` and `admin_clear_page_views` are revoked from `anon` and granted only to `authenticated, service_role`.
- `service_role`: all privileges for trusted server-side tooling only.
- Function `EXECUTE` grants per the RPC table above.

---

## 6. Ordering & publication model

- **Ordering:** every sortable table has `display_order integer not null default 0`. Lists are ordered by `(display_order, created_at)`. Dashboard drag-and-drop / up-down controls call `admin_reorder`, which renumbers the supplied ids `10, 20, 30, …`.
- **Publication flags:**
  - `is_published` — used by `profiles`, `about`, `experiences`, `education`, `certifications`, `projects`, `achievements`.
  - `is_visible` — used by `skill_categories`, `skills`, `gallery_images`, `social_links`, `navigation_items`, `section_settings`.
  - `is_active` — used by `resumes` (single active row).
  - `contact_messages` uses `is_read` and `is_archived` inbox flags instead.
- **Draft preview:** `get_portfolio(true)` and `get_project(slug, true)` are administrator-only and return every row regardless of flags so the dashboard preview matches what publishing would reveal.

---

## 7. Triggers

`set_updated_at()` (defined in migration 01) is attached as a `BEFORE UPDATE` trigger to: `site_settings`, `profiles`, `about`, `about_stats`, `skill_categories`, `skills`, `experiences`, `education`, `certifications`, `projects`, `project_images`, `gallery_categories`, `gallery_images`, `achievements`, `social_links`, `contact_messages`, `navigation_items`, `section_settings`, `resumes`.

`media` uses `created_at` only (no `updated_at` column).

---

## 8. Common queries

```sql
-- Make a user an administrator (SQL editor only)
insert into public.admin_users (user_id, display_name)
values ('<auth-user-uuid>', 'Your Name')
on conflict (user_id) do nothing;

-- Revoke administrator access
delete from public.admin_users where user_id = '<auth-user-uuid>';

-- Publish the hero so the public site replaces the "Coming soon" screen
update public.profiles set is_published = true where singleton;

-- Check unread messages
select count(*) from public.contact_messages where not is_read and not is_archived;

-- Verify the single-active résumé invariant
select id, file_name, is_active from public.resumes order by created_at desc;

-- Clear collected visitor analytics (admin dashboard also exposes this action)
select public.admin_clear_page_views();
```

---

## 9. Testing the database locally

`tests/database/portfolio.test.ts` uses `@electric-sql/pglite` (`tests/helpers/pglite.ts`) to execute the twelve migration files against an in-memory Postgres with small `auth`/`storage` stand-ins (including an `auth.uid()` shim that can switch roles between `anon`, `authenticated`, and `service_role`).

The 14 database tests cover:

- All required tables exist and structural seeds are present.
- Unpublished/hidden content is invisible to visitors.
- Writes from `anon` and non-admin authenticated users are rejected by RLS.
- Administrators can manage draft content.
- Contact messages and `admin_users` are never exposed to visitors.
- `get_portfolio` and `get_project` filter correctly and restrict previews to admins (`42501`).
- Contact validation and per-email rate limiting.
- `admin_reorder` allow-list and admin-only access.
- Storage write policies for admins only.
- `get_media_usage` admin-only access and counts.
- Single-active-résumé constraint and atomic `admin_activate_resume`.
- Visitor analytics: anonymous tracking, bot/admin/path filtering, referrer-host-only storage, hashed visitor keys, admin-only stats, no hash leakage and clearing.

Run everything with `npm test`.
