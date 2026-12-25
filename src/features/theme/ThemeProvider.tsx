import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { ResolvedTheme, ThemePreference } from '@/types/portfolio'

const STORAGE_KEY = 'folio-theme'

interface ThemeContextValue {
  theme: ResolvedTheme
  /** True when the visitor has explicitly chosen a theme on this device. */
  hasStoredPreference: boolean
  setTheme: (theme: ResolvedTheme) => void
  toggleTheme: () => void
  /** Applies the site default only if the visitor has not chosen a theme yet. */
  applyDefaultTheme: (preference: ThemePreference) => void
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

function resolveTheme(preference: ThemePreference): ResolvedTheme {
  return preference === 'system' ? systemTheme() : preference
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ResolvedTheme>(() => readStoredTheme() ?? 'light')
  const [hasStoredPreference, setHasStoredPreference] = useState<boolean>(() => Boolean(readStoredTheme()))

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.style.colorScheme = theme
  }, [theme])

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

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, hasStoredPreference, setTheme, toggleTheme, applyDefaultTheme }),
    [theme, hasStoredPreference, setTheme, toggleTheme, applyDefaultTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>')
  return ctx
}
