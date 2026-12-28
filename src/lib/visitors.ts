/** Helpers shared by visitor tracking and the admin analytics page. */

const SECTION_PATHS = new Set([
  '/about',
  '/skills',
  '/experience',
  '/projects',
  '/education',
  '/certifications',
  '/achievements',
  '/gallery',
  '/resume',
  '/contact',
])

/** Only public portfolio pages are counted; never admin, preview or unknown routes. */
export function isTrackablePath(pathname: string): boolean {
  if (!pathname || pathname.startsWith('/admin')) return false
  if (pathname === '/' || SECTION_PATHS.has(pathname)) return true
  return /^\/projects\/[A-Za-z0-9][A-Za-z0-9._-]*$/.test(pathname)
}

/** Local development and loopback hosts are never counted as real visitors. */
export function isLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase()
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]'
  )
}

function regionName(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return code
  try {
    const name = new Intl.DisplayNames(['en'], { type: 'region' }).of(code)
    if (name && name !== code) return name
  } catch {
    // Older runtimes may not implement Intl.DisplayNames.
  }
  return code
}

/**
 * Turns a coarse timezone (for example Asia/Kathmandu) and optional country
 * code into a readable approximate location without any GPS permission.
 */
export function formatVisitorLocation(country?: string | null, timezone?: string | null): string {
  const code = (country ?? '').trim().toUpperCase()
  const tz = (timezone ?? '').trim()
  let city = ''
  if (tz && tz !== 'UTC') {
    const parts = tz.split('/').filter(Boolean)
    const last = parts[parts.length - 1]
    if (last && last !== tz) city = last.replace(/_/g, ' ')
  }
  const parts: string[] = []
  if (city) parts.push(city)
  if (code) {
    const name = regionName(code)
    if (!parts.some((part) => part.toLowerCase() === name.toLowerCase())) parts.push(name)
  }
  if (parts.length === 0) return tz === 'UTC' ? 'UTC' : 'Unknown'
  return parts.join(', ')
}

export function formatDeviceLabel(device?: string | null): string {
  const value = (device ?? '').trim().toLowerCase()
  if (!value) return 'Unknown'
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function formatViewWindow(days: number): string {
  if (days === 1) return 'today'
  return `last ${days} days`
}
