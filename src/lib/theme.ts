import type { TranslationKey } from '@/i18n/translations'
import { isValidHexColor, readableForeground } from './utils'

/** Editorial brick accent used when no valid color is configured. */
export const DEFAULT_BRAND_COLOR = '#b4432f'

export interface BrandColorPreset {
  id: 'brick' | 'cobalt' | 'forest' | 'plum' | 'amber' | 'ink'
  name: string
  value: string
  labelKey: TranslationKey
}

/** Curated accent choices shared by the visitor switcher and admin settings. */
export const BRAND_COLOR_PRESETS: readonly BrandColorPreset[] = [
  { id: 'brick', name: 'Brick Red', value: '#b4432f', labelKey: 'accent.brick' },
  { id: 'cobalt', name: 'Cobalt Blue', value: '#2f5688', labelKey: 'accent.cobalt' },
  { id: 'forest', name: 'Forest Green', value: '#2f6148', labelKey: 'accent.forest' },
  { id: 'plum', name: 'Plum', value: '#6b3f68', labelKey: 'accent.plum' },
  { id: 'amber', name: 'Amber', value: '#96621a', labelKey: 'accent.amber' },
  { id: 'ink', name: 'Charcoal', value: '#2b2a27', labelKey: 'accent.ink' },
] as const

/** Backwards-compatible alias used by the admin settings screen. */
export const THEME_COLOR_PRESETS = BRAND_COLOR_PRESETS

/**
 * Apply the administrator-configured (or visitor-selected) brand color and a
 * matching accessible foreground to the CSS custom properties consumed by
 * Tailwind tokens. Invalid values fall back to the editorial default.
 */
export function applyBrandColor(color: string | null | undefined) {
  if (typeof document === 'undefined') return
  const safe = color && isValidHexColor(color) ? color : DEFAULT_BRAND_COLOR
  const root = document.documentElement
  root.style.setProperty('--primary', safe)
  root.style.setProperty('--primary-foreground', readableForeground(safe))
}

export function clearBrandColor() {
  if (typeof document === 'undefined') return
  document.documentElement.style.removeProperty('--primary')
  document.documentElement.style.removeProperty('--primary-foreground')
}

/** Normalize a stored accent value, returning null for anything unsafe. */
export function normalizeAccentColor(value: string | null | undefined): string | null {
  if (!value) return null
  const trimmed = value.trim()
  if (!isValidHexColor(trimmed)) return null
  return trimmed.toLowerCase()
}
