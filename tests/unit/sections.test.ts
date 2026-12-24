import { describe, expect, it } from 'vitest'
import {
  filterNavigation,
  resolveRenderedSections,
  resolveSectionAnchors,
  sectionHasContent,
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
    expect(resolveRenderedSections(data, false).map((s) => s.section_key)).toEqual(['about', 'contact'])
    expect(sectionHasContent(data, 'contact', false)).toBe(true)
    expect(sectionHasContent(data, 'resume', false)).toBe(false)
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

describe('filterNavigation', () => {
  it('hides invisible items and missing #anchor targets, keeping external and path links', () => {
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

    expect(filterNavigation(items, anchors).map((item) => item.id)).toEqual([
      'contact',
      'home',
      'projects-path',
      'github',
      'encoded',
    ])
  })
})
