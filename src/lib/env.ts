/**
 * Public runtime configuration. Vite only exposes variables prefixed with VITE_,
 * and everything here ends up in the browser bundle. Never place secrets here.
 */
function cleanSupabaseUrl(raw: string | undefined): string {
  if (!raw) return ''
  return raw
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/rest\/v1$/i, '')
    .replace(/\/+$/, '')
}

const supabaseUrl = cleanSupabaseUrl(import.meta.env.VITE_SUPABASE_URL)
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()

const configuredSiteUrl = (import.meta.env.VITE_PUBLIC_SITE_URL ?? '').trim().replace(/\/+$/, '')
const fallbackSiteUrl = typeof window !== 'undefined' ? window.location.origin : ''

export const env = {
  supabaseUrl,
  supabaseAnonKey,
  siteUrl: configuredSiteUrl || fallbackSiteUrl,
  configuredSiteUrl,
  isConfigured: Boolean(supabaseUrl && supabaseAnonKey),
} as const
