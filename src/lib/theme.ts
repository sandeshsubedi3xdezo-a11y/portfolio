import { isValidHexColor, readableForeground } from './utils'

/** Default brand accent used when no valid color is configured. */
export const DEFAULT_BRAND_COLOR = '#0f6b57'

/**
 * Apply the administrator-configured brand color (and matching accessible
 * foreground) to CSS custom properties consumed by Tailwind tokens.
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

export const THEME_COLOR_PRESETS = [
  { name: 'Jade', value: '#0f6b57' },
  { name: 'Emerald', value: '#1c6b45' },
  { name: 'Teal', value: '#0f5f6b' },
  { name: 'Cobalt', value: '#1f4f8f' },
  { name: 'Plum', value: '#6b2f6f' },
  { name: 'Oxblood', value: '#7a2e2a' },
  { name: 'Amber', value: '#8a5510' },
  { name: 'Charcoal', value: '#2a2f33' },
] as const
