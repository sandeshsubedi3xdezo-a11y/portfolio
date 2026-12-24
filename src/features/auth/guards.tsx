import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthProvider'
import { FullPageLoader } from '@/components/shared/States'

/**
 * Route guard for the dashboard. This is a UX convenience only — every query
 * and mutation is independently authorized by PostgreSQL RLS, so hiding the UI
 * is never the security boundary.
 */
export function RequireAdmin() {
  const { user, isAdmin, initializing } = useAuth()
  const location = useLocation()

  if (initializing) return <FullPageLoader label="Checking your session…" />
  if (!user || !isAdmin) {
    const next = `${location.pathname}${location.search}`
    const loginPath = next && next !== '/admin' ? `/admin/login?next=${encodeURIComponent(next)}` : '/admin/login'
    return <Navigate to={loginPath} replace />
  }
  return <Outlet />
}

/** Resolve a safe post-login destination (never redirect to an external origin). */
export function safeNextPath(raw: string | null): string {
  if (!raw) return '/admin'
  if (!raw.startsWith('/admin') || raw.startsWith('//') || raw.includes('\\')) return '/admin'
  const path = raw.split(/[?#]/, 1)[0]
  if (path !== '/admin' && !path.startsWith('/admin/')) return '/admin'
  if (path === '/admin/login' || path.startsWith('/admin/login/')) return '/admin'
  return raw
}
