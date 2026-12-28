# Deploying to Cloudflare Pages

The app is a static single-page application (SPA). Cloudflare Pages serves the built files from `dist/` and the browser talks directly to Supabase.

> **Current deployment:** Cloudflare Pages project `portfolio` (Git-connected to `sandeshsubedi3xdezo-a11y/portfolio`, branch `main`), build command `npm run build`, output directory `dist`. Production environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_PUBLIC_SITE_URL=https://sandeshsubedi103.com.np`, `NODE_VERSION=22`. The site is reachable at `https://portfolio-ckh.pages.dev` until the custom domain `sandeshsubedi103.com.np` finishes nameserver activation.

---

## Prerequisites

1. Complete [SUPABASE_SETUP.md](../SUPABASE_SETUP.md) on your production Supabase project.
2. Push this repository to GitHub or GitLab.
3. Verify a production build locally:

   ```bash
   npm install
   npm run build
   npm run preview   # http://localhost:4173
   ```

   `npm run build` runs `tsc -b && vite build && node scripts/postbuild.mjs`.

---

## 1. Create the Pages project

1. In the [Cloudflare dashboard](https://dash.cloudflare.com/) go to **Workers & Pages → Create → Pages → Connect to Git**.
2. Authorize and select the repository.
3. Configure the build:

   | Setting | Value |
   | --- | --- |
   | Project name | e.g. `your-portfolio` (becomes `your-portfolio.pages.dev`) |
   | Production branch | `main` (or your default branch) |
   | Framework preset | `Vite` (or `None`) |
   | Build command | `npm run build` |
   | Build output directory | `dist` |
   | Root directory | leave empty / `/` |

4. Add environment variables (see next section) **before** saving and deploying.

---

## 2. Environment variables

Add these under **Settings → Variables and Secrets** for both **Production** and **Preview** environments:

| Variable | Example | Required |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | `https://abcdefghijklmnop.supabase.co` | Yes |
| `VITE_SUPABASE_ANON_KEY` | your publishable / anon key | Yes |
| `VITE_PUBLIC_SITE_URL` | `https://your-portfolio.pages.dev` (or your custom domain) | Recommended |
| `NODE_VERSION` | `22` | Recommended |

Notes:

- These are **build-time** variables. Vite inlines `VITE_*` values into the client bundle when `npm run build` runs. After changing any of them, trigger a new deployment — changing a variable alone does not rebuild existing deployments.
- **Never** add `SUPABASE_SERVICE_ROLE_KEY` or any Supabase secret key. Only the publishable/anon key belongs in this project.
- `NODE_VERSION=22` matches the supported runtime (`package.json` requires Node ≥ 20.19) and avoids surprises if Cloudflare's default Node version changes.
- Cloudflare automatically exposes `CF_PAGES_URL` during builds. If `VITE_PUBLIC_SITE_URL` is omitted, the post-build script uses `CF_PAGES_URL` (then `https://your-portfolio.pages.dev`) for sitemap/robots URLs. Set `VITE_PUBLIC_SITE_URL` explicitly once you know your final domain.
- For Preview deployments, you can set `VITE_PUBLIC_SITE_URL` to the production URL (recommended, so previews don't emit preview-specific canonical URLs) or leave it unset to let `CF_PAGES_URL` fill in.

---

## 3. What happens during the build

```text
tsc -b                                    # strict TypeScript check
vite build                                # bundles to dist/ (code-split admin + public + vendor chunks)
node scripts/postbuild.mjs                # generates dist/sitemap.xml and dist/robots.txt
```

`scripts/postbuild.mjs`:

- Reads `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_PUBLIC_SITE_URL` from the process environment (or local `.env*` files when building locally).
- Calls the public `get_portfolio` RPC anonymously and lists the home page, every publicly available section page (`/about`, `/skills`, `/experience`, `/projects`, `/education`, `/certifications`, `/achievements`, `/gallery`, `/resume`, `/contact`) and every published project as `${siteUrl}/projects/{slug}` with a `lastmod` when available. Hidden or empty sections are omitted automatically.
- Rewrites `dist/robots.txt` with the correct `Sitemap: ${siteUrl}/sitemap.xml` line and disallows `/admin`.
- Falls back to a home-page-only sitemap if credentials are missing or the request fails, logging a warning — a network hiccup never breaks the deployment.

`public/_redirects` (`/* /index.html 200`) and `public/favicon.svg` are copied into `dist/` by Vite.

---

## 4. SPA routing (deep links)

Cloudflare Pages serves matching static files and falls back according to `_redirects`:

```text
/*    /index.html    200
```

That single rule makes client-side routes work on refresh and direct navigation, including the dedicated section pages (`/about`, `/skills`, `/projects`, `/certifications`, `/contact`, …), `/projects/:slug`, `/admin`, `/admin/login`, `/admin/projects`, `/admin/preview/:section` and unknown paths (which render the custom 404 page inside the app).

> **Do not add `public/404.html`.** Cloudflare Pages prefers a top-level `404.html` over SPA fallback handling when a request does not match a file, which breaks deep links to `/projects/...` and `/admin/...`. The app handles unknown routes itself with `NotFoundPage`; keep `404.html` absent.

For other static hosts, configure an equivalent “rewrite all paths to `/index.html` with status 200” rule.

---

## 5. First deployment

1. Save the project configuration; Cloudflare clones the repo and runs `npm run build`.
2. Watch the build log for `[postbuild] wrote dist/sitemap.xml ...` and confirm the output directory is `dist`.
3. Open `https://<project>.pages.dev`:
   - The portfolio loads. Until the hero profile is published it shows the “Coming soon” screen.
   - Visit `/admin`, sign in with the administrator account from Supabase Auth, and finish publishing content.
4. (Recommended) Return to **Supabase → Authentication → URL Configuration** and add your final Pages/custom domain to the Site URL and Redirect URLs.

---

## 6. Custom domain

1. In the Pages project open **Custom domains → Set up a custom domain** and enter the domain (e.g. `www.yourname.com`).
2. Follow Cloudflare's DNS instructions (automatic if the domain is already on Cloudflare; otherwise add the CNAME record at your DNS provider).
3. Once the certificate is active, update `VITE_PUBLIC_SITE_URL` to `https://www.yourname.com` in **Settings → Variables and Secrets** and redeploy so canonical URLs, OG tags, `sitemap.xml` and `robots.txt` use the new origin.
4. Add the custom domain (and `/**`) to Supabase Auth URL Configuration.
5. Submit the new sitemap (`https://www.yourname.com/sitemap.xml`) in Google Search Console if you use it.

---

## 7. Optional: security headers

Cloudflare Pages supports a `public/_headers` file copied to `dist/_headers`. A conservative example you can add if you want extra hardening:

```text
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  X-Frame-Options: SAMEORIGIN
```

If you add a Content-Security-Policy, remember the app needs:

- `connect-src` for your Supabase project (`https://<project>.supabase.co` and `wss://<project>.supabase.co`)
- `img-src` for Supabase Storage public URLs (`https://<project>.supabase.co/storage/v1/object/public/...`), `data:` and `blob:` (upload previews)
- `style-src 'unsafe-inline'` for Tailwind/Radix inline styles, and `script-src 'unsafe-inline'` (or a hash) for the pre-paint theme script in `index.html`

Validate any CSP in a preview deployment first.

---

## 8. Alternative: direct upload with Wrangler

If you prefer deploying from your machine or another CI system:

```bash
npm ci
npm run build
npx wrangler pages deploy dist --project-name your-portfolio
```

With direct upload, environment variables used by Vite must be present **at build time** (for example in `.env.production.local` or exported in the shell). The `dist/` output includes `_redirects`, `sitemap.xml` and `robots.txt`.

---

## 9. Rollbacks and updates

- **Content changes** do not require a deployment — admins edit content in `/admin` and the public site reads it live from Supabase.
- **Frontend updates**: push to the production branch; Pages builds and deploys automatically. Pull requests/branches get preview URLs.
- **Rollback**: open **Deployments → (choose a deployment) → Rollback**. This reverts the static frontend only; database migrations and content remain unchanged. Keep database changes backward-compatible with the currently deployed frontend when possible.
- **Add a new migration in the future**: apply the new SQL file to production Supabase first (it should be additive and compatible), then deploy frontend code that uses it.

---

## 10. Post-deploy verification

- [ ] `https://<domain>/` loads with no console errors and shows published content (not “Coming soon”).
- [ ] Refresh on `/about`, `/projects`, `/projects/<slug>`, `/contact` and open `/admin/projects` directly — all return the app, not a Cloudflare 404.
- [ ] Home section previews link to the dedicated pages; header/footer navigation highlights the active page; legacy `/#about` links land on `/about`.
- [ ] A hidden or empty section (for example `/gallery` with no visible images) shows the “This section is not available yet” state rather than a broken page, while the résumé page still offers the dynamic **Download CV** whenever the hero profile is published.
- [ ] An unknown path such as `/does-not-exist` renders the custom not-found page.
- [ ] `/admin` redirects to `/admin/login` when signed out; signing in with the allow-listed account reaches the dashboard.
- [ ] `/admin/preview` and `/admin/preview/about` render drafts for the signed-in admin and stay inside preview mode when navigating; preview pages are `noindex`.
- [ ] `view-source` / page head shows the site title, description and Open Graph tags using the production URL.
- [ ] `https://<domain>/sitemap.xml` lists the home page, available section pages and published projects; `/robots.txt` points to it and disallows `/admin`.
- [ ] Contact form submission succeeds and appears in **Admin → Inbox**.
- [ ] Image uploads in the dashboard succeed (confirm Supabase Storage bucket policies).
- [ ] Theme toggle (light cream / dark forest), visitor accent switcher and language toggle behave; saved theme/accent preferences are applied before first paint (first-time visitors receive the dashboard defaults after content loads).
- [ ] **Download CV** produces a PDF from live content, and visiting the deployed site with a normal browser records a page view that appears under **Admin → Visitors** (localhost, admin, preview and bot traffic stay excluded).

If anything fails, see [TROUBLESHOOTING.md](./TROUBLESHOOTING.md).
