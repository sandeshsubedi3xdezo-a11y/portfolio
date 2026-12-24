import { isValidHexColor, readableForeground } from './utils'

/**
 * Apply the administrator-configured brand color (and matching accessible
 * foreground) to CSS custom properties consumed by Tailwind tokens.
 */
export function applyBrandColor(color: string | null | undefined) {
  if (typeof document === 'undefined') return
  const safe = color && isValidHexColor(color) ? color : '#1f6b57'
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
  { name: 'Forest', value: '#1f6b57' },
  { name: 'Ink', value: '#2563eb' },
  { name: 'Ember', value: '#c2410c' },
  { name: 'Plum', value: '#7c3aed' },
  { name: 'Rose', value: '#be123c' },
  { name: 'Teal', value: '#0f766e' },
  { name: 'Amber', value: '#b45309' },
  { name: 'Graphite', value: '#334155' },
] as const
