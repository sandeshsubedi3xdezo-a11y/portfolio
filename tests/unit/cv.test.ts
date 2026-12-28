import { describe, expect, it } from 'vitest'
import { buildCvDocument, cvFileName, plainCvText, sanitizePdfText } from '@/lib/cv'
import { EMPTY_PORTFOLIO, type Experience, type PortfolioData, type Profile, type SiteSettings } from '@/types/portfolio'

const profile = {
  id: 'profile-1',
  full_name: 'Sandesh Subedi',
  professional_title: 'Product Engineer & Designer',
  short_intro: 'I design and build thoughtful digital products.',
  location: 'Kathmandu, Nepal',
  availability_status: true,
  availability_label: 'Open to work',
  typing_titles: [],
  profile_image_url: null,
  portrait_style: 'cutout',
  is_published: true,
} as Profile

const settings = {
  id: 'settings-1',
  site_name: 'Sandesh Subedi',
  primary_color: '#b4432f',
  contact_email: 'sandesh@example.com',
  contact_phone: '+977 9800000000',
  location: 'Kathmandu, Nepal',
  default_theme: 'light',
} as SiteSettings

const experience = {
  id: 'exp-1',
  position: 'Frontend Engineer',
  company_name: 'Acme Studio',
  employment_type: 'Full-time',
  location: 'Remote',
  start_date: '2024-01-01',
  end_date: null,
  is_current: true,
  description: 'Built **accessible** products for clients — with care.',
  responsibilities: ['Leading the design system\nShipping the new dashboard'],
  technologies: ['React', 'TypeScript'],
  company_logo_url: null,
  display_order: 10,
  is_published: true,
} as Experience

function makeData(overrides: Partial<PortfolioData> = {}): PortfolioData {
  return {
    ...EMPTY_PORTFOLIO,
    profile,
    settings,
    experiences: [experience],
    ...overrides,
  }
}

describe('CV text helpers', () => {
  it('maps typographic punctuation and drops unsupported scripts', () => {
    expect(sanitizePdfText('“Hello” — सन्देश • test')).toBe('"Hello" - - test')
    expect(sanitizePdfText('Résumé… café')).toBe('Résumé... café')
    expect(sanitizePdfText('   ')).toBe('')
    expect(sanitizePdfText(null)).toBe('')
  })

  it('strips lightweight markdown for plain CV copy', () => {
    const text = plainCvText('## Role\n- Built **things** with [React](https://react.dev)\n- Shipped `apps`')
    expect(text).toBe('Role\nBuilt things with React (https://react.dev)\nShipped apps')
  })

  it('builds a safe filename from the profile name', () => {
    expect(cvFileName(profile)).toBe('sandesh-subedi-cv.pdf')
    expect(cvFileName({ full_name: 'सन्देश' })).toBe('portfolio-cv.pdf')
  })
})

describe('buildCvDocument', () => {
  it('generates a real PDF from live portfolio data', async () => {
    const doc = await buildCvDocument(makeData())
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(1)
    const bytes = doc.output('arraybuffer')
    expect(bytes.byteLength).toBeGreaterThan(1000)
    const head = new TextDecoder().decode(new Uint8Array(bytes.slice(0, 5)))
    expect(head).toBe('%PDF-')
  })

  it('still renders when optional sections are empty', async () => {
    const doc = await buildCvDocument(makeData({ experiences: [] }))
    expect(doc.getNumberOfPages()).toBe(1)
  })

  it('requires a profile', async () => {
    await expect(buildCvDocument({ ...EMPTY_PORTFOLIO, profile: null })).rejects.toThrow(/profile/i)
  })
})
