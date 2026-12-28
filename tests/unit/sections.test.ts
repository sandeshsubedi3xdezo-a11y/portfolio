import { describe, expect, it } from 'vitest'
import {
  filterNavigation,
  isNavigationActive,
  isSectionAvailable,
  isSectionPageKey,
  previewHref,
  resolveAnchorPath,
  resolveNavigationHref,
  resolveRenderedSections,
  resolveSectionAnchors,
  sectionHasContent,
  sectionPagePath,
  SECTION_PAGE_KEYS,
  toPublicPath,
} from '@/features/portfolio/sections'
import type {
  About,
  NavigationItem,
  PortfolioData,
  Profile,
  SectionSetting,
  Skill,
} from '@/types/portfolio'
import { EMPTY_PORTFOLIO } from '@/types/portfolio'

const profile = {
  id: 'profile-1',
  full_name: 'Test Person',
  professional_title: 'Engineer',
  short_intro: 'A short introduction for testing.',
  location: '',
  availability_status: false,
  availability_label: '',
  typing_titles: [],
  profile_image_url: null,
  portrait_style: 'photo',
  is_published: true,
} as Profile

const about = {
  id: 'about-1',
  heading: 'About',
  bio: 'A bio that is long enough.',
  background: '',
  interests: [],
  image_url: null,
  is_published: true,
} as About

const skill = (overrides: Partial<Skill> = {}): Skill => ({
  id: 'skill-1',
  category_id: null,
  name: 'TypeScript',
  icon: '',
  icon_url: null,
  proficiency: null,
  display_order: 10,
  is_visible: true,
  ...overrides,
})

const section = (overrides: Partial<SectionSetting> & Pick<SectionSetting, 'section_key'>): SectionSetting => ({
  id: `sec-${overrides.section_key}`,
  label: overrides.section_key,
  is_visible: true,
  display_order: 10,
  ...overrides,
})

const navItem = (overrides: Partial<NavigationItem> & Pick<NavigationItem, 'id' | 'href'>): NavigationItem => ({
  label: overrides.id,
  display_order: 10,
  is_visible: true,
  ...overrides,
})

function makeData(overrides: Partial<PortfolioData> = {}): PortfolioData {
  return { ...EMPTY_PORTFOLIO, profile, ...overrides }
}

describe('section page registry', () => {
  it('exposes a dedicated route for each content section', () => {
    expect(SECTION_PAGE_KEYS).toEqual([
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
    expect(sectionPagePath('projects')).toBe('/projects')
    expect(sectionPagePath('contact')).toBe('/contact')
    expect(sectionPagePath('mystery')).toBeNull()
    expect(isSectionPageKey('certifications')).toBe(true)
    expect(isSectionPageKey('mystery')).toBe(false)
  })
})

describe('resolveRenderedSections', () => {
  it('skips hidden, unknown and empty sections publicly but includes drafts in preview', () => {
    const data = makeData({
      section_settings: [
        section({ section_key: 'about', is_visible: false, display_order: 10 }),
        section({ section_key: 'skills', display_order: 20 }),
        section({ section_key: 'contact', display_order: 30 }),
        section({ section_key: 'mystery', display_order: 40 }),
      ],
      about,
      skills: [skill()],
    })

    expect(resolveRenderedSections(data, false).map((s) => s.section_key)).toEqual(['skills', 'contact'])
    expect(resolveRenderedSections(data, true).map((s) => s.section_key)).toEqual(['about', 'skills', 'contact'])
  })

  it('drops a section when it has no public content', () => {
    const data = makeData({
      section_settings: [
        section({ section_key: 'skills', display_order: 10 }),
        section({ section_key: 'projects', display_order: 20 }),
        section({ section_key: 'contact', display_order: 30 }),
      ],
      skills: [skill({ is_visible: false })],
    })

    expect(resolveRenderedSections(data, false).map((s) => s.section_key)).toEqual(['contact'])
    expect(resolveRenderedSections(data, true).map((s) => s.section_key)).toEqual(['skills', 'contact'])
  })

  it('falls back to default section order when no section settings exist', () => {
    const data = makeData({ about })
    expect(resolveRenderedSections(data, false).map((s) => s.section_key)).toEqual([
      'about',
      'resume',
      'contact',
    ])
    expect(sectionHasContent(data, 'contact', false)).toBe(true)
    expect(sectionHasContent(data, 'resume', false)).toBe(true)
    expect(sectionHasContent(makeData({ profile: null }), 'resume', false)).toBe(false)
  })
})

describe('isSectionAvailable', () => {
  it('reports a section page as available only when it renders publicly', () => {
    const data = makeData({
      section_settings: [
        section({ section_key: 'about', is_visible: false, display_order: 10 }),
        section({ section_key: 'skills', display_order: 20 }),
      ],
      about,
      skills: [skill()],
    })

    expect(isSectionAvailable(data, 'skills', false)).toBe(true)
    expect(isSectionAvailable(data, 'about', false)).toBe(false)
    expect(isSectionAvailable(data, 'about', true)).toBe(true)
    expect(isSectionAvailable(data, 'projects', true)).toBe(false)
    expect(isSectionAvailable(null, 'skills', false)).toBe(false)
    expect(isSectionAvailable(makeData({ profile: null }), 'skills', false)).toBe(false)
  })
})

describe('resolveSectionAnchors', () => {
  it('only exposes anchors for sections that render publicly', () => {
    const data = makeData({
      section_settings: [
        section({ section_key: 'about', is_visible: false, display_order: 10 }),
        section({ section_key: 'skills', display_order: 20 }),
        section({ section_key: 'contact', display_order: 30 }),
      ],
      about,
      skills: [skill()],
    })

    expect([...resolveSectionAnchors(data, false)].sort()).toEqual(['contact', 'home', 'main-content', 'skills'])
    expect([...resolveSectionAnchors(data, true)].sort()).toEqual([
      'about',
      'contact',
      'home',
      'main-content',
      'skills',
    ])
  })

  it('returns only the base anchors when data or profile is missing', () => {
    expect([...resolveSectionAnchors(null, false)].sort()).toEqual(['home', 'main-content'])
    expect([...resolveSectionAnchors(makeData({ profile: null }), false)].sort()).toEqual(['home', 'main-content'])
  })
})

describe('resolveAnchorPath and resolveNavigationHref', () => {
  const anchors = new Set(['home', 'main-content', 'about', 'projects', 'contact'])

  it('maps legacy #section anchors onto their dedicated pages', () => {
    expect(resolveAnchorPath('#home', anchors)).toBe('/')
    expect(resolveAnchorPath('#about', anchors)).toBe('/about')
    expect(resolveAnchorPath('#projects', anchors)).toBe('/projects')
    expect(resolveAnchorPath('#contact', anchors)).toBe('/contact')
    expect(resolveAnchorPath('#%63ontact', anchors)).toBe('/contact')
  })

  it('returns null for unavailable anchors and keeps other in-page anchors on the home page', () => {
    expect(resolveAnchorPath('#gallery', anchors)).toBeNull()
    expect(resolveAnchorPath('#explore', anchors)).toBeNull()
    expect(resolveAnchorPath('#main-content', anchors)).toBe('/#main-content')
    const withExplore = new Set([...anchors, 'explore'])
    expect(resolveAnchorPath('#explore', withExplore)).toBe('/#explore')
  })

  it('passes external, mailto, tel and path links through untouched', () => {
    expect(resolveNavigationHref('https://github.com/example', anchors)).toBe('https://github.com/example')
    expect(resolveNavigationHref('mailto:hello@example.com', anchors)).toBe('mailto:hello@example.com')
    expect(resolveNavigationHref('tel:+123', anchors)).toBe('tel:+123')
    expect(resolveNavigationHref('/credentials', anchors)).toBe('/credentials')
    expect(resolveNavigationHref('  #projects  ', anchors)).toBe('/projects')
    expect(resolveNavigationHref('  https://example.com ', anchors)).toBe('https://example.com')
  })
})

describe('filterNavigation', () => {
  it('hides invisible items and missing #anchor targets, and resolves the rest to routes', () => {
    const anchors = new Set(['home', 'main-content', 'contact'])
    const items = [
      navItem({ id: 'home', href: '#home', display_order: 20 }),
      navItem({ id: 'gallery', href: '#gallery', display_order: 10 }),
      navItem({ id: 'hidden-contact', href: '#contact', display_order: 30, is_visible: false }),
      navItem({ id: 'projects-path', href: '/projects', display_order: 40 }),
      navItem({ id: 'github', href: 'https://github.com/example', display_order: 50 }),
      navItem({ id: 'contact', href: '#contact', display_order: 5 }),
      navItem({ id: 'encoded', href: '#%63ontact', display_order: 60 }),
    ]

    const resolved = filterNavigation(items, anchors)
    expect(resolved.map((item) => item.id)).toEqual(['contact', 'home', 'projects-path', 'github', 'encoded'])
    expect(resolved.map((item) => item.href)).toEqual([
      '/contact',
      '/',
      '/projects',
      'https://github.com/example',
      '/contact',
    ])
  })
})

describe('preview helpers', () => {
  it('prefixes public paths with the admin preview namespace', () => {
    expect(previewHref('/')).toBe('/admin/preview')
    expect(previewHref('/about')).toBe('/admin/preview/about')
    expect(previewHref('/projects/demo-app')).toBe('/admin/preview/projects/demo-app')
    expect(previewHref('/admin')).toBe('/admin')
    expect(previewHref('/admin/preview')).toBe('/admin/preview')
    expect(previewHref('https://example.com')).toBe('https://example.com')
  })

  it('maps preview paths back to their public equivalents', () => {
    expect(toPublicPath('/admin/preview', true)).toBe('/')
    expect(toPublicPath('/admin/preview/', true)).toBe('/')
    expect(toPublicPath('/admin/preview/about', true)).toBe('/about')
    expect(toPublicPath('/admin/preview/projects/demo-app', true)).toBe('/projects/demo-app')
    expect(toPublicPath('/projects/demo-app', false)).toBe('/projects/demo-app')
    expect(toPublicPath('/projects/', false)).toBe('/projects')
    expect(toPublicPath('/admin/preview/about', false)).toBe('/admin/preview/about')
  })

  it('highlights the active navigation target on public and preview routes', () => {
    expect(isNavigationActive('/', '/', false)).toBe(true)
    expect(isNavigationActive('/', '/about', false)).toBe(false)
    expect(isNavigationActive('/', '/admin/preview', true)).toBe(true)
    expect(isNavigationActive('/projects', '/projects', false)).toBe(true)
    expect(isNavigationActive('/projects', '/projects/demo-app', false)).toBe(true)
    expect(isNavigationActive('/projects', '/admin/preview/projects', true)).toBe(true)
    expect(isNavigationActive('/projects', '/admin/preview/projects/demo-app', true)).toBe(true)
    expect(isNavigationActive('/projects', '/about', false)).toBe(false)
    expect(isNavigationActive('https://github.com/example', '/', false)).toBe(false)
    expect(isNavigationActive('#home', '/', false)).toBe(false)
    expect(isNavigationActive('/about#top', '/about', false)).toBe(true)
  })
})
