export interface AppErrorLike {
  message?: string
  code?: string
  details?: string
  hint?: string
  status?: number
  statusCode?: number | string
}

const GENERIC = 'Something went wrong. Please try again.'
const NETWORK = 'We could not reach the server. Check your internet connection and try again.'
const RATE_LIMIT = 'Too many attempts. Please wait a moment and try again.'
const PERMISSION =
  'You do not have permission to perform this action. Make sure this account is an administrator.'
const DATE_MESSAGE = 'Please check the dates: the end date must be on or after the start date.'
const LENGTH_MESSAGE = 'Some fields are outside the allowed length. Please review your input.'
const INVALID_FIELDS = 'Some fields contain invalid values. Please review your input.'

const INTERNAL_PATTERN =
  /\b(relation|constraint|column|schema|syntax error|violates|row-level security|permission denied|duplicate key|invalid input syntax|SQLSTATE|PGRST\d*)\b/i

/**
 * Client-thrown errors contain short, human-readable sentences; unexpected
 * server/database errors are replaced so internal table or policy details are
 * never shown in the UI.
 */
function safeClientMessage(raw: string, fromServer: boolean): string {
  if (!raw) return GENERIC
  if (fromServer || INTERNAL_PATTERN.test(raw)) return GENERIC
  if (raw.length > 300 || /[\r\n]/.test(raw)) return GENERIC
  return raw
}

/**
 * Turn Supabase / Postgres / network errors into messages that are useful to
 * the person using the dashboard, without leaking implementation details.
 */
export function getErrorMessage(error: unknown): string {
  if (!error) return GENERIC
  if (typeof error === 'string') return safeClientMessage(error.trim(), false)

  const e = error as AppErrorLike
  const raw = (e.message ?? '').trim()
  const code = e.code ?? ''
  const status = e.status ?? e.statusCode
  const fromServer = Boolean(
    code || status !== undefined || e.details || e.hint || (typeof status === 'number' && status >= 500),
  )

  if (/failed to fetch|networkerror|load failed|network error/i.test(raw)) {
    return NETWORK
  }
  if (/invalid login credentials/i.test(raw)) {
    return 'Incorrect email or password. Please try again.'
  }
  if (/email not confirmed/i.test(raw)) {
    return 'This account has not been confirmed yet. Confirm the email from Supabase Auth first.'
  }
  if (/rate limit|too many requests|\btoo many\b/i.test(raw) || String(status) === '429') {
    return RATE_LIMIT
  }
  if (code === '42501' || /row-level security|permission denied|administrator access required/i.test(raw)) {
    return PERMISSION
  }
  if (code === '23505' || /duplicate key/i.test(raw)) {
    if (/slug/i.test(raw)) return 'That slug is already in use. Choose a different one.'
    if (/resumes_single_active_idx|is_active/i.test(raw)) return 'Another resume is already active. Refresh and try again.'
    return 'A record with those details already exists.'
  }
  if (code === '23503' || /foreign key/i.test(raw)) {
    return 'This item is still linked to other content and cannot be changed.'
  }
  if (code === '23502' || /null value in column/i.test(raw)) {
    return 'Some required fields are missing. Please review your input.'
  }
  if (code === '22001' || /value too long for type/i.test(raw)) {
    return LENGTH_MESSAGE
  }
  if (code === '22007' || code === '22008' || /invalid input syntax for type (date|timestamp)/i.test(raw)) {
    return DATE_MESSAGE
  }
  if (code === '22023' || /^please (enter|check)/i.test(raw)) {
    if (/^please (enter|check)/i.test(raw) && raw.length <= 200 && !/[\r\n]/.test(raw)) return raw
    if (/date/i.test(raw)) return DATE_MESSAGE
    return INVALID_FIELDS
  }
  if (code === '23514' || /violates check constraint/i.test(raw)) {
    if (/date/i.test(raw)) return DATE_MESSAGE
    if (/profiles|about|max|length/i.test(raw)) return LENGTH_MESSAGE
    return INVALID_FIELDS
  }
  if (code === 'PGRST116') {
    return 'That record could not be found. It may have been deleted.'
  }
  if (code === 'P0002') {
    return 'That record could not be found. It may have been deleted.'
  }
  if (/bucket not found/i.test(raw)) {
    return 'Storage bucket not found. Run the Supabase setup migrations first.'
  }
  if (/payload too large|exceeded the maximum allowed size/i.test(raw)) {
    return 'That file is too large for this storage bucket.'
  }
  if (/mime type.*not supported/i.test(raw)) {
    return 'That file type is not allowed for this upload.'
  }
  if (/already exists/i.test(raw)) {
    return 'That file or record already exists.'
  }
  if (/jwt|not authenticated|session/i.test(raw) && /expired|invalid/i.test(raw)) {
    return 'Your session has expired. Please sign in again.'
  }

  return safeClientMessage(raw, fromServer || (typeof status === 'number' && status >= 500))
}

export function logError(scope: string, error: unknown) {
  if (import.meta.env.DEV) {
    console.error(`[${scope}]`, error)
  }
}
