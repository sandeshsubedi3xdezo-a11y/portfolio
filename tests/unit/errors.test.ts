import { describe, expect, it } from 'vitest'
import { getErrorMessage } from '@/lib/errors'

describe('getErrorMessage', () => {
  it('maps network, auth and rate-limit failures to friendly text', () => {
    expect(getErrorMessage({ message: 'TypeError: Failed to fetch' })).toMatch(/reach the server/i)
    expect(getErrorMessage({ message: 'Invalid login credentials', status: 400 })).toMatch(/Incorrect email or password/)
    expect(getErrorMessage({ message: 'Too many messages sent recently.', code: 'P0001' })).toMatch(/too many/i)
    expect(getErrorMessage({ message: 'rate limit exceeded', status: 429 })).toMatch(/too many/i)
  })

  it('maps permissions, duplicates and foreign-key errors', () => {
    expect(getErrorMessage({ message: 'new row violates row-level security policy', code: '42501' })).toMatch(
      /do not have permission/i,
    )
    expect(getErrorMessage({ message: 'duplicate key value violates unique constraint "projects_slug_key"', code: '23505' })).toMatch(
      /slug is already in use/i,
    )
    expect(getErrorMessage({ message: 'duplicate key value violates unique constraint "resumes_single_active_idx"', code: '23505' })).toMatch(
      /Another resume is already active/i,
    )
    expect(getErrorMessage({ message: 'violates foreign key constraint', code: '23503' })).toMatch(
      /still linked to other content/i,
    )
  })

  it('does not leak raw database or policy details for check-constraint and unknown server errors', () => {
    const check = getErrorMessage({
      message: 'new row for relation "profiles" violates check constraint "profiles_full_name_check"',
      code: '23514',
    })
    expect(check).toMatch(/review your input/i)
    expect(check).not.toMatch(/profiles_full_name_check|relation "profiles"/)

    const unknown = getErrorMessage({
      message: 'relation "public.secret_table" does not exist',
      code: '42P01',
      details: 'internal details',
    })
    expect(unknown).toBe('Something went wrong. Please try again.')
    expect(unknown).not.toMatch(/secret_table|42P01/)
  })

  it('keeps short client-side validation messages intact', () => {
    expect(getErrorMessage(new Error('Only PDF files are allowed here.'))).toBe('Only PDF files are allowed here.')
    expect(getErrorMessage('Upload cancelled')).toBe('Upload cancelled')
    expect(getErrorMessage(new Error('relation "hidden" does not exist'))).toBe('Something went wrong. Please try again.')
    expect(getErrorMessage('')).toBe('Something went wrong. Please try again.')
    expect(getErrorMessage(null)).toBe('Something went wrong. Please try again.')
  })
})
