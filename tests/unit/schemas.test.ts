import { describe, expect, it } from 'vitest'
import {
  aboutSchema,
  achievementSchema,
  buildContactSchema,
  certificationSchema,
  educationSchema,
  experienceSchema,
  galleryImageSchema,
  isSafeHref,
  isValidIsoDate,
  navigationItemSchema,
  profileSchema,
  projectSchema,
  sectionSettingSchema,
  settingsSchema,
  skillCategorySchema,
  skillSchema,
  slugSchema,
  socialLinkSchema,
} from '@/features/admin/schemas'

const validProfile = {
  full_name: 'Aarav Sharma',
  professional_title: 'Product Engineer',
  short_intro: 'I build thoughtful, fast web products for real people.',
  location: 'Kathmandu, Nepal',
  availability_status: true,
  availability_label: 'Open to work',
  typing_titles: 'Product Engineer\nDesign Engineer',
  profile_image_url: '',
  portrait_style: 'photo',
  is_published: true,
}

describe('safe href validation', () => {
  it('allows anchors, internal paths, http(s), mailto and tel links', () => {
    for (const href of ['#projects', '/projects/demo', 'https://example.com', 'mailto:hi@example.com', 'tel:+9779800000000']) {
      expect(isSafeHref(href), href).toBe(true)
    }
  })

  it('rejects scripts, protocol-relative URLs and empty values', () => {
    for (const href of ['', '#', '//evil.example', 'javascript:alert(1)', 'data:text/html,hi', 'ftp://example.com']) {
      expect(isSafeHref(href), href).toBe(false)
    }
  })

  it('rejects backslash tricks, control characters and whitespace in paths and anchors', () => {
    for (const href of [
      '/\\evil.example',
      '/\\/evil.example',
      'https://example.com/\\evil',
      '#bad anchor',
      '/path with space',
      '/\u0000evil',
      'https://example.com/\u0007',
    ]) {
      expect(isSafeHref(href), href).toBe(false)
    }
  })
})

describe('calendar date validation', () => {
  it('accepts real dates including leap days and rejects impossible ones', () => {
    expect(isValidIsoDate('2024-02-29')).toBe(true)
    expect(isValidIsoDate('2026-02-28')).toBe(true)
    expect(isValidIsoDate('2026-02-31')).toBe(false)
    expect(isValidIsoDate('2025-02-29')).toBe(false)
    expect(isValidIsoDate('2026-04-31')).toBe(false)
    expect(isValidIsoDate('2026-13-01')).toBe(false)
    expect(isValidIsoDate('2026-00-10')).toBe(false)
    expect(isValidIsoDate('2026-1-1')).toBe(false)
  })

  it('rejects impossible dates in timeline and content schemas', () => {
    const experience = {
      company_name: 'Acme',
      position: 'Engineer',
      employment_type: '',
      location: '',
      start_date: '2026-02-31',
      end_date: '',
      is_current: true,
      description: '',
      responsibilities: '',
      technologies: '',
      company_logo_url: '',
      is_published: true,
    }
    const badStart = experienceSchema.safeParse(experience)
    expect(badStart.success).toBe(false)
    expect(badStart.error?.issues.some((issue) => issue.path.includes('start_date'))).toBe(true)

    const badEnd = experienceSchema.safeParse({ ...experience, start_date: '2024-01-01', end_date: '2025-02-29' })
    expect(badEnd.success).toBe(false)
    expect(badEnd.error?.issues.some((issue) => issue.path.includes('end_date'))).toBe(true)

    const goodLeap = experienceSchema.safeParse({ ...experience, start_date: '2024-01-01', end_date: '2024-02-29' })
    expect(goodLeap.success).toBe(true)

    const project = {
      title: 'Portfolio',
      slug: 'portfolio',
      short_description: 'A dynamic portfolio website.',
      detailed_description: 'A longer story about the project.',
      cover_image_url: '',
      technologies: '',
      github_url: '',
      live_url: '',
      category: '',
      completion_date: '2026-04-31',
      is_featured: false,
      is_published: true,
    }
    expect(projectSchema.safeParse(project).success).toBe(false)
    expect(projectSchema.safeParse({ ...project, completion_date: '2026-04-30' }).success).toBe(true)
  })
})

describe('hero, about and skills schemas', () => {
  it('accepts a valid profile and flags invalid optional URLs', () => {
    expect(profileSchema.safeParse(validProfile).success).toBe(true)
    expect(profileSchema.safeParse({ ...validProfile, profile_image_url: 'javascript:alert(1)' }).success).toBe(false)
    expect(profileSchema.safeParse({ ...validProfile, portrait_style: 'cutout' }).success).toBe(true)
    expect(profileSchema.safeParse({ ...validProfile, portrait_style: 'sticker' }).success).toBe(false)
    expect(profileSchema.safeParse({ ...validProfile, short_intro: 'too short' }).success).toBe(false)
  })

  it('validates about copy', () => {
    expect(aboutSchema.safeParse({ heading: 'About me', bio: 'A sufficiently long bio about my work.', background: '', interests: 'Design, Music', image_url: '', is_published: true }).success).toBe(true)
    expect(aboutSchema.safeParse({ heading: '', bio: 'short', background: '', interests: '', image_url: '', is_published: true }).success).toBe(false)
  })

  it('validates slugs, categories and skill proficiency', () => {
    expect(slugSchema.safeParse('my-project-2').success).toBe(true)
    expect(slugSchema.safeParse('My Project').success).toBe(false)
    expect(slugSchema.safeParse('double--dash').success).toBe(false)
    expect(skillCategorySchema.safeParse({ name: 'Tools', slug: 'tools', description: '', is_visible: true }).success).toBe(true)
    expect(skillSchema.safeParse({ name: 'TypeScript', category_id: '', icon: 'Code2', icon_url: '', proficiency: '90', is_visible: true }).success).toBe(true)
    expect(skillSchema.safeParse({ name: 'TypeScript', category_id: '', icon: '', icon_url: '', proficiency: '101', is_visible: true }).success).toBe(false)
    expect(skillSchema.safeParse({ name: 'TypeScript', category_id: '', icon: '', icon_url: '', proficiency: '8.5', is_visible: true }).success).toBe(false)
  })
})

describe('timeline schemas', () => {
  it('requires start dates and orders end dates after start dates', () => {
    const base = {
      company_name: 'Acme',
      position: 'Engineer',
      employment_type: 'Full-time',
      location: '',
      start_date: '2023-01-01',
      end_date: '2024-01-01',
      is_current: false,
      description: '',
      responsibilities: '',
      technologies: '',
      company_logo_url: '',
      is_published: true,
    }
    expect(experienceSchema.safeParse(base).success).toBe(true)
    const reversed = experienceSchema.safeParse({ ...base, end_date: '2022-01-01' })
    expect(reversed.success).toBe(false)
    expect(reversed.error?.issues.some((issue) => /end date/i.test(issue.message))).toBe(true)

    expect(
      educationSchema.safeParse({
        institution_name: 'Tribhuvan University',
        degree: 'BSc Computer Science',
        field_of_study: 'Computer Science',
        start_date: '2018-08-01',
        end_date: '2022-06-01',
        grade: '',
        description: '',
        institution_logo_url: '',
        is_published: true,
      }).success,
    ).toBe(true)

    expect(
      certificationSchema.safeParse({
        title: 'AWS Solutions Architect',
        issuing_organization: 'Amazon Web Services',
        issue_date: '2024-05-01',
        expiration_date: '2027-05-01',
        credential_id: 'ABC123',
        credential_url: 'https://aws.example/verify',
        image_url: '',
        organization_logo_url: '',
        description: '',
        is_featured: true,
        is_published: true,
      }).success,
    ).toBe(true)
  })
})

describe('projects, gallery and content schemas', () => {
  it('validates project fields', () => {
    const project = {
      title: 'Portfolio',
      slug: 'portfolio',
      short_description: 'A dynamic portfolio website.',
      detailed_description: '## Overview\nA longer story about the project.',
      cover_image_url: '',
      technologies: 'React, Vite',
      github_url: 'https://github.com/example/portfolio',
      live_url: '',
      category: 'Web',
      completion_date: '2025-02-01',
      is_featured: true,
      is_published: true,
    }
    expect(projectSchema.safeParse(project).success).toBe(true)
    expect(projectSchema.safeParse({ ...project, github_url: 'github.com/example' }).success).toBe(false)
    expect(projectSchema.safeParse({ ...project, slug: 'Bad Slug' }).success).toBe(false)
  })

  it('requires gallery image URLs and validates achievements', () => {
    expect(
      galleryImageSchema.safeParse({
        title: 'Sunset',
        caption: '',
        category_id: '',
        image_url: 'https://cdn.example/sunset.jpg',
        is_featured: false,
        is_visible: true,
      }).success,
    ).toBe(true)
    expect(
      galleryImageSchema.safeParse({ title: '', caption: '', category_id: '', image_url: '', is_featured: false, is_visible: true }).success,
    ).toBe(false)

    expect(
      achievementSchema.safeParse({
        title: 'Hackathon winner',
        description: '',
        category: 'hackathon',
        date: '2025-04-12',
        organization: 'Hackathon Nepal',
        image_url: '',
        external_url: '',
        is_published: true,
      }).success,
    ).toBe(true)
    expect(
      achievementSchema.safeParse({
        title: 'Hackathon winner',
        description: '',
        category: 'unknown',
        date: '',
        organization: '',
        image_url: '',
        external_url: '',
        is_published: true,
      }).success,
    ).toBe(false)
  })

  it('validates social, navigation and section settings', () => {
    expect(socialLinkSchema.safeParse({ platform: 'GitHub', label: '@me', url: 'https://github.com/me', icon: 'github', is_visible: true }).success).toBe(true)
    expect(socialLinkSchema.safeParse({ platform: 'GitHub', label: '', url: 'javascript:alert(1)', icon: '', is_visible: true }).success).toBe(false)
    expect(navigationItemSchema.safeParse({ label: 'Work', href: '#projects', is_visible: true }).success).toBe(true)
    expect(navigationItemSchema.safeParse({ label: 'Evil', href: 'javascript:alert(1)', is_visible: true }).success).toBe(false)
    expect(sectionSettingSchema.safeParse({ label: 'Selected Work', is_visible: true }).success).toBe(true)
    expect(sectionSettingSchema.safeParse({ label: '', is_visible: true }).success).toBe(false)
  })
})

describe('website settings and contact form schemas', () => {
  it('validates settings fields and hex colours', () => {
    const settings = {
      site_name: 'Aarav Sharma',
      site_logo_url: '',
      favicon_url: '',
      primary_color: '#1f6b57',
      default_theme: 'dark',
      seo_title: 'Aarav Sharma — Product Engineer',
      seo_description: 'I design and build thoughtful digital products.',
      og_image_url: '',
      contact_email: 'hello@example.com',
      contact_phone: '',
      location: 'Kathmandu, Nepal',
      footer_heading: 'Let’s build something thoughtful.',
      footer_description: '',
    }
    expect(settingsSchema.safeParse(settings).success).toBe(true)
    expect(settingsSchema.safeParse({ ...settings, primary_color: 'blue' }).success).toBe(false)
    expect(settingsSchema.safeParse({ ...settings, contact_email: 'not-an-email' }).success).toBe(false)
    expect(settingsSchema.safeParse({ ...settings, default_theme: 'sepia' }).success).toBe(false)
  })

  it('builds a contact schema with localized messages and optional honeypot', () => {
    const schema = buildContactSchema({ name: 'name err', email: 'email err', subject: 'subject err', message: 'message err' })
    const ok = schema.safeParse({
      name: 'Jane Doe',
      email: 'jane@example.com',
      subject: 'Project enquiry',
      message: 'I would love to work with you on a new project.',
    })
    expect(ok.success).toBe(true)

    const bad = schema.safeParse({ name: 'J', email: 'nope', subject: 'x', message: 'short' })
    expect(bad.success).toBe(false)
    const messages = bad.error?.issues.map((issue) => issue.message) ?? []
    expect(messages).toContain('name err')
    expect(messages).toContain('email err')
    expect(messages).toContain('subject err')
    expect(messages).toContain('message err')
  })
})
