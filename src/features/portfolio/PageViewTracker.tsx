import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { isLocalHostname, isTrackablePath } from '@/lib/visitors'

function readTimezone(): string | null {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    return zone ? zone.slice(0, 64) : null
  } catch {
    return null
  }
}

function readLanguage(): string | null {
  if (typeof navigator === 'undefined' || !navigator.language) return null
  return navigator.language.slice(0, 16)
}

/** Module-level guard so React StrictMode double-effects and rapid double
 *  renders never record the same page twice. */
let lastTracked = { path: '', at: 0 }

/**
 * Records anonymous page views on the public site. No browser location
 * permission is requested and no raw IP is stored; the database derives an
 * approximate region from the browser timezone and edge country header.
 */
export function PageViewTracker() {
  const { pathname } = useLocation()

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!isTrackablePath(pathname) || isLocalHostname(window.location.hostname)) return

    const now = Date.now()
    if (lastTracked.path === pathname && now - lastTracked.at < 1500) return
    const isFirstView = lastTracked.path === ''
    lastTracked = { path: pathname, at: now }

    const referrer = isFirstView && document.referrer ? document.referrer : null
    void supabase
      .rpc('track_page_view', {
        p_path: pathname,
        p_referrer: referrer,
        p_timezone: readTimezone(),
        p_language: readLanguage(),
      })
      .then(
        () => undefined,
        () => undefined,
      )
  }, [pathname])

  return null
}
