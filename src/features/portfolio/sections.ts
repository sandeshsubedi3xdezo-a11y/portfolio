import type { NavigationItem, PortfolioData } from '@/types/portfolio'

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

const RENDERABLE_SECTION_KEYS = new Set([
  'about',
  'skills',
  'experience',
  'projects',
  'education',
  'certifications',
  'achievements',
  'gallery',
  'resume',
  'contact',
])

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
      return Boolean(data.resume)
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

/**
 * Element ids available on the public home page for `#anchor` links. The skip
 * target and hero are always present; other ids exist only when their section
 * actually renders. A missing profile shows the "coming soon" screen instead.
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
 * Visible navigation items whose in-page `#anchor` target exists on the home
 * page. External URLs, paths, mailto and tel links always pass through.
 */
export function filterNavigation(
  navigation: NavigationItem[],
  anchors: ReadonlySet<string>,
): NavigationItem[] {
  return [...navigation]
    .filter((item) => item.is_visible)
    .filter((item) => {
      const href = item.href.trim()
      if (!href.startsWith('#')) return true
      let id = href.slice(1)
      try {
        id = decodeURIComponent(id)
      } catch {
        // Keep the raw id if it is not valid percent-encoding.
      }
      return anchors.has(id)
    })
    .sort((a, b) => a.display_order - b.display_order)
}
