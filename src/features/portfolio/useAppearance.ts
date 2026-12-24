import { useEffect } from 'react'
import { useTheme } from '@/features/theme/ThemeProvider'
import { applyBrandColor, clearBrandColor } from '@/lib/theme'
import type { SiteSettings } from '@/types/portfolio'

/**
 * Applies publicly configured appearance (brand color, default theme, favicon)
 * while a public page is mounted and restores defaults when it unmounts.
 */
export function useSiteAppearance(settings: SiteSettings | null | undefined) {
  const { applyDefaultTheme: applyTheme } = useTheme()
  const color = settings?.primary_color
  const defaultTheme = settings?.default_theme
  const favicon = settings?.favicon_url

  useEffect(() => {
    if (color) applyBrandColor(color)
  }, [color])

  useEffect(() => {
    if (defaultTheme) applyTheme(defaultTheme)
  }, [defaultTheme, applyTheme])

  useEffect(() => {
    if (!favicon) return
    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!link) return
    const previous = link.getAttribute('href')
    link.setAttribute('href', favicon)
    return () => {
      if (previous) link.setAttribute('href', previous)
    }
  }, [favicon])

  useEffect(() => () => clearBrandColor(), [])
}
