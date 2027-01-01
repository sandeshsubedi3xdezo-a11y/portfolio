import { describe, expect, it } from 'vitest'
import {
  absoluteUrl,
  emptyToNull,
  formatBytes,
  formatDate,
  formatDateRange,
  formatYearRange,
  getInitials,
  isExternalUrl,
  isImageUrl,
  isPdfUrl,
  isSafeHttpUrl,
  isValidHexColor,
  linesToText,
  listToText,
  readableForeground,
  slugify,
  splitLines,
  splitList,
} from '@/lib/utils'

describe('text helpers', () => {
  it('splits non-empty trimmed lines', () => {
    expect(splitLines('  one  \n\n two\r\n three ')).toEqual(['one', 'two', 'three'])
    expect(splitLines(null)).toEqual([])
  })

  it('splits comma/newline lists with case-insensitive de-duplication', () => {
    expect(splitList('React, TypeScript, react\nNode, , TypeScript')).toEqual(['React', 'TypeScript', 'Node'])
    expect(splitList(undefined)).toEqual([])
  })

  it('joins arrays back into textarea and comma formats', () => {
    expect(linesToText(['a', 'b'])).toBe('a\nb')
    expect(linesToText(null)).toBe('')
    expect(listToText(['React', 'Vite'])).toBe('React, Vite')
    expect(listToText(undefined)).toBe('')
  })

  it('turns blank strings into null and trims values', () => {
    expect(emptyToNull('   ')).toBeNull()
    expect(emptyToNull('  hello ')).toBe('hello')
    expect(emptyToNull(undefined)).toBeNull()
  })

  it('builds URL-safe lowercase slugs', () => {
    expect(slugify('Café & Résumé — 2026!')).toBe('cafe-resume-2026')
    expect(slugify('  Already-Slug ')).toBe('already-slug')
    expect(slugify('!!!')).toBe('')
  })
})

describe('colour helpers', () => {
  it('validates 6-digit hex colours', () => {
    expect(isValidHexColor('#1f6b57')).toBe(true)
    expect(isValidHexColor('#FFFFFF')).toBe(true)
    expect(isValidHexColor('1f6b57')).toBe(false)
    expect(isValidHexColor('#fff')).toBe(false)
    expect(isValidHexColor('#12345g')).toBe(false)
  })

  it('picks a readable foreground for dark and light backgrounds', () => {
    expect(readableForeground('#1f6b57')).toBe('#fdfdfc')
    expect(readableForeground('#facc15')).toBe('#10130f')
    expect(readableForeground('not-a-color')).toBe('#fdfdfc')
  })
})

describe('formatting helpers', () => {
  it('formats byte counts', () => {
    expect(formatBytes(0)).toBe('0 KB')
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(1536)).toBe('1.50 KB')
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.00 MB')
    expect(formatBytes(12 * 1024 * 1024)).toBe('12.0 MB')
  })

  it('derives up to two initials from a name', () => {
    expect(getInitials('Aarav Sharma')).toBe('AS')
    expect(getInitials('  madonna ')).toBe('M')
    expect(getInitials('')).toBe('P')
    expect(getInitials(null)).toBe('P')
  })

  it('formats dates and ranges safely', () => {
    expect(formatDate('2025-03-14', 'en-US', { year: 'numeric', month: 'short' })).toBe('Mar 2025')
    expect(formatDate('not-a-date')).toBe('')
    expect(formatDate(null)).toBe('')
    expect(formatDateRange('2022-01-01', '2024-06-01', 'en-US', 'Present')).toBe('Jan 2022 — Jun 2024')
    expect(formatDateRange('2022-01-01', null, 'en-US', 'Present')).toBe('Jan 2022 — Present')
    expect(formatDateRange(null, null, 'en-US', 'Present')).toBe('Present')
  })

  it('formats compact year ranges for education milestones', () => {
    expect(formatYearRange('2022-09-01', '2026-06-30')).toBe('2022 — 2026')
    expect(formatYearRange('2019-01-01', '2019-12-31')).toBe('2019')
    expect(formatYearRange('2022-09-01', null, 'en-US', 'Present')).toBe('2022 — Present')
    expect(formatYearRange(null, null)).toBe('')
  })
})

describe('URL helpers', () => {
  it('accepts only http(s) URLs as safe links', () => {
    expect(isSafeHttpUrl('https://example.com')).toBe(true)
    expect(isSafeHttpUrl('  http://example.com/path?q=1 ')).toBe(true)
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeHttpUrl('mailto:hello@example.com')).toBe(false)
    expect(isSafeHttpUrl('https://example.com/\\evil')).toBe(false)
    expect(isSafeHttpUrl('https://example.com/\u0000')).toBe(false)
    expect(isSafeHttpUrl('')).toBe(false)
    expect(isSafeHttpUrl(null)).toBe(false)
  })

  it('classifies external links', () => {
    expect(isExternalUrl('https://example.com')).toBe(true)
    expect(isExternalUrl('//cdn.example.com/x')).toBe(true)
    expect(isExternalUrl('mailto:hello@example.com')).toBe(true)
    expect(isExternalUrl('tel:+9779800000000')).toBe(true)
    expect(isExternalUrl('/projects/demo')).toBe(false)
    expect(isExternalUrl('#about')).toBe(false)
  })

  it('resolves absolute URLs from paths without double slashes', () => {
    expect(absoluteUrl('/', 'https://folio.example')).toBe('https://folio.example/')
    expect(absoluteUrl('/projects/demo', 'https://folio.example/')).toBe('https://folio.example/projects/demo')
    expect(absoluteUrl('https://cdn.example/a.png', 'https://folio.example')).toBe('https://cdn.example/a.png')
  })

  it('detects image and PDF file URLs', () => {
    expect(isImageUrl('https://cdn.example/photo.webp?token=1')).toBe(true)
    expect(isImageUrl('https://cdn.example/doc.pdf')).toBe(false)
    expect(isPdfUrl('https://cdn.example/resume.PDF?download=cv.pdf')).toBe(true)
    expect(isPdfUrl(null)).toBe(false)
  })
})
