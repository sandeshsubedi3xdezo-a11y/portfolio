import { isValidHexColor, readableForeground } from './utils'

/**
 * Apply the administrator-configured brand color (and matching accessible
 * foreground) to CSS custom properties consumed by Tailwind tokens.
 */
export function applyBrandColor(color: string | null | undefined) {
  if (typeof document === 'undefined') return
  const safe = color && isValidHexColor(color) ? color : '#7a2e2a'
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
  { name: 'Oxblood', value: '#7a2e2a' },
  { name: 'Forest', value: '#2f4f3e' },
  { name: 'Navy', value: '#1f3a5f' },
  { name: 'Ink', value: '#2a2a2a' },
  { name: 'Sepia', value: '#6b4a2a' },
  { name: 'Wine', value: '#6d2339' },
  { name: 'Slate', value: '#3f4a56' },
  { name: 'Pine', value: '#1f4e52' },
] as const
