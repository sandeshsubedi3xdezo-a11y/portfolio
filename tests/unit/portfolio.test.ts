import { describe, expect, it } from 'vitest'
import { normalizePortfolio, normalizeProject } from '@/features/portfolio/api'
import { EMPTY_PORTFOLIO } from '@/types/portfolio'

describe('normalizePortfolio', () => {
  it('returns empty collections when the RPC payload is empty', () => {
    const result = normalizePortfolio(null)
    expect(result.profile).toBeNull()
    expect(result.settings).toBeNull()
    expect(result.projects).toEqual([])
    expect(result.skills).toEqual([])
    expect(result.resume).toBeNull()
    expect(result.section_settings).toEqual([])
  })

  it('fills missing collections and about stats', () => {
    const result = normalizePortfolio({
      settings: { id: 's1', site_name: 'Portfolio' },
      profile: { id: 'p1', full_name: 'Aarav' },
      about: { id: 'a1', bio: 'Hello' },
      projects: [{ id: 'pr1', slug: 'demo' }],
    })
    expect(result.settings?.site_name).toBe('Portfolio')
    expect(result.profile?.full_name).toBe('Aarav')
    expect(result.about?.stats).toEqual([])
    expect(result.projects[0]?.images).toEqual([])
    expect(result.experiences).toEqual([])
    expect(result.gallery_images).toEqual([])
    expect(EMPTY_PORTFOLIO.social_links).toEqual([])
  })

  it('keeps existing about stats and project images untouched', () => {
    const stats = [{ id: 'st1', label: 'Years', value: '5', display_order: 10 }]
    const images = [{ id: 'pi1', image_url: 'https://cdn.example/a.png', caption: '', display_order: 10 }]
    const result = normalizePortfolio({
      about: { id: 'a1', bio: 'Hello', stats },
      projects: [{ id: 'pr1', slug: 'demo', images }],
    })
    expect(result.about?.stats).toEqual(stats)
    expect(result.projects[0]?.images).toEqual(images)
  })

  it('maps an active resume row to public and download URLs', () => {
    const result = normalizePortfolio({
      resume: {
        id: 'r1',
        file_name: 'Aarav-CV.pdf',
        file_path: 'documents/Aarav-CV.pdf',
        file_size: 1024,
        mime_type: 'application/pdf',
        is_active: true,
      },
    })
    expect(result.resume?.file_name).toBe('Aarav-CV.pdf')
    expect(result.resume?.url).toContain('/storage/v1/object/public/resumes/documents/Aarav-CV.pdf')
    expect(result.resume?.download_url).toContain('download=')
    expect('downloadUrl' in (result.resume ?? {})).toBe(false)
  })
})

describe('normalizeProject', () => {
  it('returns null for a missing project', () => {
    expect(normalizeProject(null)).toBeNull()
  })

  it('defaults images to an empty array', () => {
    const project = normalizeProject({ id: 'p1', slug: 'demo', title: 'Demo' })
    expect(project).toMatchObject({ id: 'p1', slug: 'demo', images: [] })
  })

  it('preserves screenshots when present', () => {
    const images = [{ id: 'i1', image_url: 'https://cdn.example/a.png', caption: 'Home', display_order: 10 }]
    const project = normalizeProject({ id: 'p1', slug: 'demo', images })
    expect(project?.images).toEqual(images)
  })
})
