import { describe, expect, it } from 'vitest'
import { safeNextPath } from '@/features/auth/guards'
import { suggestSocialIcon, isBrandIcon, DynamicIcon } from '@/lib/icons'
import { dictionaries, LANGUAGE_META } from '@/i18n/translations'

describe('safeNextPath', () => {
  it('defaults to the dashboard when no destination is supplied', () => {
    expect(safeNextPath(null)).toBe('/admin')
    expect(safeNextPath('')).toBe('/admin')
  })

  it('keeps safe dashboard destinations', () => {
    expect(safeNextPath('/admin/projects')).toBe('/admin/projects')
    expect(safeNextPath('/admin/preview?tab=1')).toBe('/admin/preview?tab=1')
  })

  it('rejects external, protocol-relative and non-admin paths', () => {
    expect(safeNextPath('https://evil.example')).toBe('/admin')
    expect(safeNextPath('//evil.example')).toBe('/admin')
    expect(safeNextPath('/\\evil.example')).toBe('/admin')
    expect(safeNextPath('/projects/demo')).toBe('/admin')
    expect(safeNextPath('/admin/login')).toBe('/admin')
    expect(safeNextPath('/administration')).toBe('/admin')
  })
})

describe('icon helpers', () => {
  it('suggests brand icons for common social platforms', () => {
    expect(suggestSocialIcon('GitHub')).toBe('github')
    expect(suggestSocialIcon('LinkedIn')).toBe('linkedin')
    expect(suggestSocialIcon('X (Twitter)')).toBe('x')
    expect(suggestSocialIcon('Instagram')).toBe('instagram')
    expect(suggestSocialIcon('YouTube')).toBe('youtube')
    expect(suggestSocialIcon('hello@example.com')).toBe('Mail')
    expect(suggestSocialIcon('Personal site')).toBe('Globe')
  })

  it('detects brand icon names case-insensitively', () => {
    expect(isBrandIcon('github')).toBe(true)
    expect(isBrandIcon('LinkedIn')).toBe(true)
    expect(isBrandIcon('Code2')).toBe(false)
    expect(isBrandIcon(null)).toBe(false)
  })

  it('exports a renderable icon component', () => {
    expect(typeof DynamicIcon).toBe('function')
  })
})

describe('translations', () => {
  it('ships English and Nepali dictionaries with identical keys', () => {
    const enKeys = Object.keys(dictionaries.en).sort()
    const neKeys = Object.keys(dictionaries.ne).sort()
    expect(neKeys).toEqual(enKeys)
    expect(enKeys.length).toBeGreaterThan(100)
  })

  it('has no empty translation values', () => {
    for (const language of ['en', 'ne'] as const) {
      for (const [key, value] of Object.entries(dictionaries[language])) {
        expect(value.trim().length, `${language}:${key}`).toBeGreaterThan(0)
      }
    }
  })

  it('exposes language metadata for both locales', () => {
    expect(LANGUAGE_META.en.locale).toBe('en-US')
    expect(LANGUAGE_META.ne.locale).toBe('ne-NP')
  })
})
