import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { applyBrandColor, clearBrandColor, normalizeAccentColor } from '@/lib/theme'
import type { ResolvedTheme, ThemePreference } from '@/types/portfolio'

const STORAGE_KEY = 'folio-theme'
const ACCENT_STORAGE_KEY = 'folio-accent'

interface ThemeContextValue {
  theme: ResolvedTheme
  /** True when the visitor has explicitly chosen a theme on this device. */
  hasStoredPreference: boolean
  setTheme: (theme: ResolvedTheme) => void
  toggleTheme: () => void
  /** Applies the site default only if the visitor has not chosen a theme yet. */
  applyDefaultTheme: (preference: ThemePreference) => void
  /** Visitor-selected accent override; null means the administrator default applies. */
  accentOverride: string | null
  /** Choose a visitor accent color, or pass null to return to the site default. */
  setAccentOverride: (color: string | null) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function systemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function readStoredTheme(): ResolvedTheme | null {
  if (typeof window === 'undefined') return null
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    return saved === 'light' || saved === 'dark' ? saved : null
  } catch {
    return null
  }
}

function readStoredAccent(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return normalizeAccentColor(window.localStorage.getItem(ACCENT_STORAGE_KEY))
  } catch {
    return null
  }
}

function resolveTheme(preference: ThemePreference): ResolvedTheme {
  return preference === 'system' ? systemTheme() : preference
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ResolvedTheme>(() => readStoredTheme() ?? 'light')
  const [hasStoredPreference, setHasStoredPreference] = useState<boolean>(() => Boolean(readStoredTheme()))
  const [accentOverride, setAccentOverrideState] = useState<string | null>(() => readStoredAccent())

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.style.colorScheme = theme
  }, [theme])

  // Re-apply a stored visitor accent on mount (for example on admin pages,
  // which do not mount the public appearance hook).
  useEffect(() => {
    if (accentOverride) applyBrandColor(accentOverride)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial hydration only
  }, [])

  const setTheme = useCallback((next: ResolvedTheme) => {
    setThemeState(next)
    setHasStoredPreference(true)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Non-fatal: theme still updates for the current page view.
    }
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }, [setTheme, theme])

  const applyDefaultTheme = useCallback(
    (preference: ThemePreference) => {
      if (hasStoredPreference) return
      setThemeState(resolveTheme(preference))
    },
    [hasStoredPreference],
  )

  const setAccentOverride = useCallback((color: string | null) => {
    const next = normalizeAccentColor(color)
    setAccentOverrideState(next)
    try {
      if (next) window.localStorage.setItem(ACCENT_STORAGE_KEY, next)
      else window.localStorage.removeItem(ACCENT_STORAGE_KEY)
    } catch {
      // Non-fatal: the accent still applies for the current page view.
    }
    // Update immediately. On public pages the appearance effect then resolves
    // the administrator default when the override is cleared.
    if (next) applyBrandColor(next)
    else clearBrandColor()
  }, [])

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      hasStoredPreference,
      setTheme,
      toggleTheme,
      applyDefaultTheme,
      accentOverride,
      setAccentOverride,
    }),
    [theme, hasStoredPreference, setTheme, toggleTheme, applyDefaultTheme, accentOverride, setAccentOverride],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>')
  return ctx
}
