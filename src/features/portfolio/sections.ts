import type { NavigationItem, PortfolioData } from '@/types/portfolio'
import type { TranslationKey } from '@/i18n/translations'

export interface SectionSeed {
  section_key: string
  label: string
  is_visible: boolean
  display_order: number
}

export const FALLBACK_SECTIONS: SectionSeed[] = [
  { section_key: 'about', label: 'About', is_visible: true, display_order: 10 },
  { section_key: 'skills', label: 'Skills & Expertise', is_visible: true, display_order: 20 },
  { section_key: 'experience', label: 'Experience', is_visible: true, display_order: 30 },
  { section_key: 'projects', label: 'Selected Work', is_visible: true, display_order: 40 },
  { section_key: 'education', label: 'Education', is_visible: true, display_order: 50 },
  { section_key: 'certifications', label: 'Certifications', is_visible: true, display_order: 60 },
  { section_key: 'achievements', label: 'Achievements', is_visible: true, display_order: 70 },
  { section_key: 'gallery', label: 'Gallery', is_visible: true, display_order: 80 },
  { section_key: 'resume', label: 'Resume', is_visible: true, display_order: 90 },
  { section_key: 'contact', label: 'Contact', is_visible: true, display_order: 100 },
]

/** Dedicated public route for every content section. */
export const SECTION_PAGE_ROUTES = {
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
} as const

export type SectionPageKey = keyof typeof SECTION_PAGE_ROUTES
export const SECTION_PAGE_KEYS = Object.keys(SECTION_PAGE_ROUTES) as SectionPageKey[]

/** Translated short description shown under each section page title. */
export const SECTION_DESCRIPTION_KEYS: Record<SectionPageKey, TranslationKey> = {
  about: 'section.about',
  skills: 'section.skills',
  experience: 'section.experience',
  projects: 'section.projects',
  education: 'section.education',
  certifications: 'section.certifications',
  achievements: 'section.achievements',
  gallery: 'section.gallery',
  resume: 'section.resume',
  contact: 'section.contact',
}

const RENDERABLE_SECTION_KEYS = new Set<string>(SECTION_PAGE_KEYS)

export function isSectionPageKey(value: string): value is SectionPageKey {
  return Object.prototype.hasOwnProperty.call(SECTION_PAGE_ROUTES, value)
}

/** Public route for a section page, or null for unknown keys. */
export function sectionPagePath(key: string): string | null {
  return isSectionPageKey(key) ? SECTION_PAGE_ROUTES[key] : null
}

/** Prefix an internal public path with the admin preview namespace. */
export function previewHref(path: string): string {
  if (!path || path === '/') return '/admin/preview'
  if (path.startsWith('/admin')) return path
  if (!path.startsWith('/')) return path
  return `/admin/preview${path}`
}

function decodeAnchorId(target: string): string {
  const raw = target.slice(1)
  try {
    return decodeURIComponent(raw)
  } catch {
    // Keep the raw id if it is not valid percent-encoding.
    return raw
  }
}

/**
 * Resolve an in-page `#anchor` target to the dedicated page that now hosts
 * that section. Returns null when the section is not available publicly.
 */
export function resolveAnchorPath(target: string, anchors: ReadonlySet<string>): string | null {
  const id = decodeAnchorId(target)
  if (!anchors.has(id)) return null
  if (id === 'home') return '/'
  const page = sectionPagePath(id)
  if (page) return page
  return `/#${encodeURIComponent(id)}`
}

/**
 * Convert a stored navigation href into a concrete router target. In-page
 * `#section` anchors are mapped onto their dedicated pages when available;
 * external links, paths, mailto and tel links pass through untouched.
 */
export function resolveNavigationHref(href: string, anchors: ReadonlySet<string>): string | null {
  const target = href.trim()
  if (target.startsWith('#')) return resolveAnchorPath(target, anchors)
  return target
}

export function sectionHasContent(data: PortfolioData, key: string, preview: boolean): boolean {
  switch (key) {
    case 'about':
      return Boolean(data.about && (preview || data.about.is_published))
    case 'skills':
      return data.skills.some((skill) => preview || skill.is_visible)
    case 'experience':
      return data.experiences.some((item) => preview || item.is_published)
    case 'projects':
      return data.projects.some((item) => preview || item.is_published)
    case 'education':
      return data.education.some((item) => preview || item.is_published)
    case 'certifications':
      return data.certifications.some((item) => preview || item.is_published)
    case 'achievements':
      return data.achievements.some((item) => preview || item.is_published)
    case 'gallery':
      return data.gallery_images.some((item) => preview || item.is_visible)
    case 'resume':
      // The live CV is generated from the profile payload, so it is available
      // whenever a profile exists; an uploaded PDF is optional.
      return Boolean(data.profile)
    case 'contact':
      return true
    default:
      return false
  }
}

/** Ordered sections that actually render for the given data and preview mode. */
export function resolveRenderedSections(data: PortfolioData, preview: boolean): SectionSeed[] {
  const seeds =
    data.section_settings.length > 0
      ? [...data.section_settings].sort((a, b) => a.display_order - b.display_order)
      : FALLBACK_SECTIONS
  return seeds.filter((seed) => {
    if (!RENDERABLE_SECTION_KEYS.has(seed.section_key)) return false
    if (!preview && !seed.is_visible) return false
    return sectionHasContent(data, seed.section_key, preview)
  })
}

/** True when a dedicated section page should render for this visitor. */
export function isSectionAvailable(
  data: PortfolioData | null | undefined,
  key: string,
  preview: boolean,
): boolean {
  if (!data || !data.profile) return false
  return resolveRenderedSections(data, preview).some((section) => section.section_key === key)
}

/**
 * Section ids available to navigation for the given data. `home` and
 * `main-content` always exist; the remaining ids exist only when that section
 * renders publicly (or as a draft in preview mode).
 */
export function resolveSectionAnchors(data: PortfolioData | null | undefined, preview: boolean): Set<string> {
  const anchors = new Set<string>(['home', 'main-content'])
  if (!data || !data.profile) return anchors
  for (const section of resolveRenderedSections(data, preview)) {
    anchors.add(section.section_key)
  }
  return anchors
}

/**
 * Visible navigation items whose `#anchor` target is available, with in-page
 * anchors resolved to their dedicated routes. External URLs, paths, mailto
 * and tel links always pass through.
 */
export function filterNavigation(
  navigation: NavigationItem[],
  anchors: ReadonlySet<string>,
): NavigationItem[] {
  return [...navigation]
    .filter((item) => item.is_visible)
    .map((item) => {
      const href = resolveNavigationHref(item.href, anchors)
      return href === null ? null : { ...item, href }
    })
    .filter((item): item is NavigationItem => item !== null)
    .sort((a, b) => a.display_order - b.display_order)
}

function stripQueryAndHash(value: string): string {
  return value.split(/[?#]/, 1)[0] ?? value
}

function normalizePath(value: string): string {
  const clean = stripQueryAndHash(value).replace(/\/+$/, '')
  return clean === '' ? '/' : clean
}

/** Map `/admin/preview/...` paths onto their public equivalents for nav state. */
export function toPublicPath(pathname: string, preview = false): string {
  const normalized = normalizePath(pathname)
  if (!preview) return normalized
  if (normalized === '/admin/preview') return '/'
  if (normalized.startsWith('/admin/preview/')) return normalizePath(normalized.slice('/admin/preview'.length))
  return normalized
}

/** Whether a resolved navigation target should be highlighted for the current route. */
export function isNavigationActive(href: string, pathname: string, preview = false): boolean {
  const target = href.trim()
  if (!target.startsWith('/') || target.startsWith('//')) return false
  const targetPath = normalizePath(target)
  const current = toPublicPath(pathname, preview)
  if (targetPath === '/') return current === '/'
  return current === targetPath || current.startsWith(`${targetPath}/`)
}
