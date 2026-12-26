/**
 * Post-build step: writes dist/sitemap.xml and dist/robots.txt.
 *
 * When Supabase credentials and a public site URL are available at build time
 * (in the environment or in a local .env* file), the sitemap lists the home
 * page, every publicly available section page (/about, /projects …) and every
 * published project returned by the anonymous get_portfolio RPC. Otherwise it
 * falls back to a home-page-only sitemap so the build never fails because of a
 * network or configuration issue.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = process.cwd()
const distDir = resolve(root, 'dist')

function loadEnvFile(fileName) {
  const file = resolve(root, fileName)
  if (!existsSync(file)) return
  const content = readFileSync(file, 'utf8')
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(trimmed)
    if (!match) continue
    const [, key, raw] = match
    if (process.env[key] !== undefined) continue
    let value = raw.trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    process.env[key] = value
  }
}

// Lowest priority first; process.env always wins because loadEnvFile skips existing keys.
for (const fileName of ['.env', '.env.production', '.env.local', '.env.production.local']) {
  loadEnvFile(fileName)
}

const supabaseUrl = (process.env.VITE_SUPABASE_URL ?? '')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/rest\/v1$/i, '')
  .replace(/\/+$/, '')
const supabaseAnonKey = (process.env.VITE_SUPABASE_ANON_KEY ?? '').trim()
const configuredSiteUrl = (process.env.VITE_PUBLIC_SITE_URL ?? '').trim().replace(/\/+$/, '')
const pagesUrl = (process.env.CF_PAGES_URL ?? '').trim().replace(/\/+$/, '')
const siteUrl = configuredSiteUrl || pagesUrl || 'https://your-portfolio.pages.dev'

if (!configuredSiteUrl) {
  console.warn(`[postbuild] VITE_PUBLIC_SITE_URL is not set — using ${siteUrl} for canonical URLs.`)
}

function escapeXml(value) {
  return String(value).replace(/[<>&'"]/g, (char) => {
    switch (char) {
      case '<':
        return '&lt;'
      case '>':
        return '&gt;'
      case '&':
        return '&amp;'
      case "'":
        return '&apos;'
      default:
        return '&quot;'
    }
  })
}

const SECTION_ROUTES = {
  about: '/about',
  skills: '/skills',
  experience: '/experience',
  projects: '/projects',
  education: '/education',
  certifications: '/certifications',
  achievements: '/achievements',
  gallery: '/gallery',
  resume: '/resume',
  contact: '/contact',
}

function sectionHasContent(data, key) {
  switch (key) {
    case 'about':
      return Boolean(data?.about && data.about.is_published !== false)
    case 'skills':
      return Array.isArray(data?.skills) && data.skills.some((item) => item?.is_visible !== false)
    case 'experience':
      return Array.isArray(data?.experiences) && data.experiences.some((item) => item?.is_published !== false)
    case 'projects':
      return Array.isArray(data?.projects) && data.projects.some((item) => item?.is_published !== false)
    case 'education':
      return Array.isArray(data?.education) && data.education.some((item) => item?.is_published !== false)
    case 'certifications':
      return (
        Array.isArray(data?.certifications) && data.certifications.some((item) => item?.is_published !== false)
      )
    case 'achievements':
      return Array.isArray(data?.achievements) && data.achievements.some((item) => item?.is_published !== false)
    case 'gallery':
      return Array.isArray(data?.gallery_images) && data.gallery_images.some((item) => item?.is_visible !== false)
    case 'resume':
      return Boolean(data?.resume)
    case 'contact':
      return true
    default:
      return false
  }
}

function resolveAvailableSectionPaths(data) {
  if (!data || !data.profile) return []
  const settings = Array.isArray(data.section_settings) ? data.section_settings : []
  if (settings.length === 0) {
    return Object.entries(SECTION_ROUTES)
      .filter(([key]) => sectionHasContent(data, key))
      .map(([, path]) => path)
  }
  return [...settings]
    .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
    .filter((seed) => {
      const path = SECTION_ROUTES[seed?.section_key]
      if (!path || seed?.is_visible === false) return false
      return sectionHasContent(data, seed.section_key)
    })
    .map((seed) => SECTION_ROUTES[seed.section_key])
}

async function fetchPortfolio() {
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('[postbuild] Supabase env vars are not available — skipping dynamic section/project URLs.')
    return null
  }
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/get_portfolio`, {
    method: 'POST',
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ p_preview: false }),
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) {
    throw new Error(`get_portfolio returned HTTP ${response.status}`)
  }
  return response.json()
}

function buildSitemap(sectionPaths, projects) {
  const entries = [
    `<url><loc>${escapeXml(`${siteUrl}/`)}</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
    ...sectionPaths.map((path) => {
      const priority = path === '/contact' ? '0.6' : '0.7'
      return `<url><loc>${escapeXml(`${siteUrl}${path}`)}</loc><changefreq>monthly</changefreq><priority>${priority}</priority></url>`
    }),
    ...projects.map((project) => {
      const lastmod = String(project.updated_at || project.completion_date || '').slice(0, 10)
      const lastmodTag = /^\d{4}-\d{2}-\d{2}$/.test(lastmod) ? `<lastmod>${lastmod}</lastmod>` : ''
      return `<url><loc>${escapeXml(`${siteUrl}/projects/${project.slug}`)}</loc>${lastmodTag}<changefreq>monthly</changefreq><priority>0.8</priority></url>`
    }),
  ]
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map((entry) => `  ${entry}`),
    '</urlset>',
    '',
  ].join('\n')
}

function buildRobots() {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin/',
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    '',
  ].join('\n')
}

let sectionPaths = []
let projects = []
try {
  const data = await fetchPortfolio()
  if (data) {
    sectionPaths = resolveAvailableSectionPaths(data)
    const published = Array.isArray(data.projects) ? data.projects : []
    projects = published.filter(
      (project) =>
        project &&
        typeof project.slug === 'string' &&
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug) &&
        project.is_published !== false,
    )
  }
} catch (error) {
  console.warn(
    `[postbuild] Could not load portfolio content for the sitemap (${error instanceof Error ? error.message : String(error)}). Writing the home page only.`,
  )
}

const totalUrls = 1 + sectionPaths.length + projects.length
mkdirSync(distDir, { recursive: true })
writeFileSync(resolve(distDir, 'sitemap.xml'), buildSitemap(sectionPaths, projects), 'utf8')
writeFileSync(resolve(distDir, 'robots.txt'), buildRobots(), 'utf8')
console.log(
  `[postbuild] wrote dist/sitemap.xml (${totalUrls} URL${totalUrls === 1 ? '' : 's'}) and dist/robots.txt for ${siteUrl}`,
)
