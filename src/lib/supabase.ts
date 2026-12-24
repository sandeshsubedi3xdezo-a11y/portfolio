import { createClient } from '@supabase/supabase-js'
import { env } from './env'

/**
 * Browser Supabase client. Uses only the public anon/publishable key.
 * Every request is authorized by Row Level Security in PostgreSQL.
 */
export const supabase = createClient(
  env.supabaseUrl || 'https://placeholder.supabase.co',
  env.supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: 'folio-auth',
    },
  },
)

export const STORAGE_BUCKETS = [
  'profile',
  'certifications',
  'projects',
  'gallery',
  'resumes',
  'organizations',
] as const

export type StorageBucket = (typeof STORAGE_BUCKETS)[number]
