import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Split textarea input into trimmed, non-empty lines. */
export function splitLines(value: string | null | undefined): string[] {
  return (value ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

/**
 * Split comma and/or newline separated values into a unique list.
 * Used for interests, technologies and similar tag-like fields.
 */
export function splitList(value: string | null | undefined): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const part of (value ?? '').split(/[\n,]+/)) {
    const item = part.trim()
    if (!item) continue
    const key = item.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }
  return out
}

export function linesToText(values: string[] | null | undefined): string {
  return (values ?? []).join('\n')
}

export function listToText(values: string[] | null | undefined): string {
  return (values ?? []).join(', ')
}

export function emptyToNull(value: string | null | undefined): string | null {
  const trimmed = (value ?? '').trim()
  return trimmed === '' ? null : trimmed
}

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 100)
}

export function isValidHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value)
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ]
}

/** Pick a readable foreground (near-black or white) for an arbitrary hex color. */
export function readableForeground(hex: string): string {
  if (!isValidHexColor(hex)) return '#fdfdfc'
  const [r, g, b] = hexToRgb(hex)
  const toLinear = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
  return luminance > 0.52 ? '#10130f' : '#fdfdfc'
}

export function formatDate(
  value: string | null | undefined,
  locale = 'en-US',
  options: Intl.DateTimeFormatOptions = { month: 'short', year: 'numeric' },
): string {
  if (!value) return ''
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00`)
    : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(locale, options).format(date)
}

export function formatDateRange(
  start: string | null | undefined,
  end: string | null | undefined,
  locale: string,
  presentLabel: string,
  options: Intl.DateTimeFormatOptions = { month: 'short', year: 'numeric' },
): string {
  const from = formatDate(start, locale, options)
  const to = end ? formatDate(end, locale, options) : presentLabel
  if (from && to) return `${from} — ${to}`
  return from || to
}

/** Compact year-only ranges for education milestones ("2022 — 2026", "2019"). */
export function formatYearRange(
  start: string | null | undefined,
  end: string | null | undefined,
  locale = 'en-US',
  presentLabel = '',
): string {
  const from = formatDate(start, locale, { year: 'numeric' })
  const to = end ? formatDate(end, locale, { year: 'numeric' }) : presentLabel
  if (from && to && from !== to) return `${from} — ${to}`
  return from || to
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '0 KB'
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / 1024 ** i
  return `${value.toFixed(i === 0 ? 0 : value >= 10 ? 1 : 2)} ${units[i]}`
}

export function getInitials(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'P'
  return words
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}

export function isExternalUrl(href: string): boolean {
  return /^(https?:)?\/\//i.test(href) || href.startsWith('mailto:') || href.startsWith('tel:')
}

/** True when a URL or path contains a backslash or ASCII control character. */
export function hasUnsafeUrlCharacters(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)
    if (code <= 0x1f || code === 0x7f || code === 0x5c) return true
  }
  return false
}

/** Returns true for http(s) URLs only — used before rendering user-supplied links. */
export function isSafeHttpUrl(value: string | null | undefined): boolean {
  if (!value) return false
  const v = value.trim()
  if (hasUnsafeUrlCharacters(v)) return false
  return /^https?:\/\/[^\s]+$/i.test(v)
}

export function absoluteUrl(path: string, siteUrl: string): string {
  if (isSafeHttpUrl(path)) return path
  const base = siteUrl.replace(/\/+$/, '')
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

export function isImageUrl(url: string | null | undefined): boolean {
  if (!url) return false
  const clean = url.split('?')[0].toLowerCase()
  return /\.(png|jpe?g|webp|gif|avif|svg)$/.test(clean)
}

export function isPdfUrl(url: string | null | undefined): boolean {
  if (!url) return false
  return url.split('?')[0].toLowerCase().endsWith('.pdf')
}

/** Small delay helper for UI polish (never required for correctness). */
export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}
