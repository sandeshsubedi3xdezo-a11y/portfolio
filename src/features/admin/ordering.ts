export interface OrderRule {
  column: string
  ascending?: boolean
}

const DEFAULT_ORDERS: Record<string, OrderRule[]> = {
  // Singleton tables have no display_order column.
  site_settings: [{ column: 'created_at' }],
  profiles: [{ column: 'created_at' }],
  about: [{ column: 'created_at' }],
  contact_messages: [{ column: 'created_at', ascending: false }],
  media: [{ column: 'created_at', ascending: false }],
  resumes: [{ column: 'created_at', ascending: false }],
  gallery_categories: [{ column: 'display_order' }, { column: 'created_at' }],
}

/** Columns used when the admin table view requests rows without an explicit order. */
export function defaultOrderFor(table: string): OrderRule[] {
  return DEFAULT_ORDERS[table] ?? [{ column: 'display_order' }, { column: 'created_at' }]
}
