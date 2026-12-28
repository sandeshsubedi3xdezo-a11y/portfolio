import { describe, expect, it } from 'vitest'
import {
  formatDeviceLabel,
  formatViewWindow,
  formatVisitorLocation,
  isLocalHostname,
  isTrackablePath,
} from '@/lib/visitors'

describe('isTrackablePath', () => {
  it('tracks public pages and project detail routes only', () => {
    expect(isTrackablePath('/')).toBe(true)
    expect(isTrackablePath('/about')).toBe(true)
    expect(isTrackablePath('/contact')).toBe(true)
    expect(isTrackablePath('/projects/my-case-study')).toBe(true)
    expect(isTrackablePath('/projects/qa-project-123')).toBe(true)
  })

  it('ignores admin, preview, assets and unknown routes', () => {
    expect(isTrackablePath('')).toBe(false)
    expect(isTrackablePath('/admin')).toBe(false)
    expect(isTrackablePath('/admin/preview')).toBe(false)
    expect(isTrackablePath('/admin/visitors')).toBe(false)
    expect(isTrackablePath('/projects/foo/bar')).toBe(false)
    expect(isTrackablePath('/missing-page')).toBe(false)
    expect(isTrackablePath('/favicon.ico')).toBe(false)
  })
})

describe('isLocalHostname', () => {
  it('skips local development hosts', () => {
    expect(isLocalHostname('localhost')).toBe(true)
    expect(isLocalHostname('127.0.0.1')).toBe(true)
    expect(isLocalHostname('::1')).toBe(true)
    expect(isLocalHostname('[::1]')).toBe(true)
    expect(isLocalHostname('sandeshsubedi103.com.np')).toBe(false)
    expect(isLocalHostname('portfolio.pages.dev')).toBe(false)
  })
})

describe('formatVisitorLocation', () => {
  it('combines the timezone city with the country name', () => {
    expect(formatVisitorLocation('NP', 'Asia/Kathmandu')).toBe('Kathmandu, Nepal')
    expect(formatVisitorLocation('US', 'America/New_York')).toBe('New York, United States')
  })

  it('falls back gracefully when only one hint is available', () => {
    expect(formatVisitorLocation(null, 'Europe/London')).toBe('London')
    expect(formatVisitorLocation('IN', null)).toBe('India')
    expect(formatVisitorLocation('', 'UTC')).toBe('UTC')
    expect(formatVisitorLocation(null, null)).toBe('Unknown')
    expect(formatVisitorLocation('GB', 'Europe/London')).toBe('London, United Kingdom')
  })
})

describe('labels', () => {
  it('formats devices and view windows for the dashboard', () => {
    expect(formatDeviceLabel('mobile')).toBe('Mobile')
    expect(formatDeviceLabel('desktop')).toBe('Desktop')
    expect(formatDeviceLabel('')).toBe('Unknown')
    expect(formatViewWindow(1)).toBe('today')
    expect(formatViewWindow(30)).toBe('last 30 days')
  })
})
