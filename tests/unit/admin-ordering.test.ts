import { describe, expect, it } from 'vitest'
import { defaultOrderFor } from '@/features/admin/ordering'

describe('admin table ordering', () => {
  it('orders singleton tables without a display_order column by created_at', () => {
    for (const table of ['site_settings', 'profiles', 'about']) {
      const order = defaultOrderFor(table)
      expect(order).toEqual([{ column: 'created_at' }])
      expect(order.some((rule) => rule.column === 'display_order')).toBe(false)
    }
  })

  it('orders collection tables by display_order then created_at', () => {
    expect(defaultOrderFor('projects')).toEqual([
      { column: 'display_order' },
      { column: 'created_at' },
    ])
  })

  it('keeps newest-first order for inbox, media and resumes', () => {
    for (const table of ['contact_messages', 'media', 'resumes']) {
      expect(defaultOrderFor(table)).toEqual([{ column: 'created_at', ascending: false }])
    }
  })
})
