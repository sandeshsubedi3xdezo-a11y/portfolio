import { useMutation, useQuery, useQueryClient, type QueryClient, type QueryKey } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { ContactMessage, MediaItem, VisitorStats } from '@/types/portfolio'
import { defaultOrderFor, type OrderRule } from './ordering'

export type { OrderRule }

export const adminKeys = {
  all: ['admin'] as const,
  table: (table: string) => ['admin', 'table', table] as const,
  stats: ['admin', 'stats'] as const,
  mediaUsage: ['admin', 'media-usage'] as const,
  visitors: (days: number) => ['admin', 'visitors', days] as const,
}

export function invalidatePortfolio(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ['portfolio'] })
}

export function invalidateAdmin(queryClient: QueryClient, table?: string) {
  if (table) {
    void queryClient.invalidateQueries({ queryKey: adminKeys.table(table) })
  } else {
    void queryClient.invalidateQueries({ queryKey: adminKeys.all })
  }
  void queryClient.invalidateQueries({ queryKey: adminKeys.stats })
  void queryClient.invalidateQueries({ queryKey: ['admin', 'unread-count'] })
  invalidatePortfolio(queryClient)
}

/** Fetch all rows of an admin-managed table (RLS rejects non-admins). */
export function useAdminRows<T>(table: string, order?: OrderRule[]) {
  return useQuery({
    queryKey: adminKeys.table(table) as QueryKey,
    queryFn: async (): Promise<T[]> => {
      let query = supabase.from(table).select('*')
      for (const rule of order ?? defaultOrderFor(table)) {
        query = query.order(rule.column, { ascending: rule.ascending ?? true })
      }
      const { data, error } = await query
      if (error) throw error
      return (data ?? []) as T[]
    },
    staleTime: 15_000,
  })
}

export interface SaveRowInput {
  id?: string
  values: Record<string, unknown>
}

/** Insert or update one row and refresh both the dashboard and preview queries. */
export function useSaveRow<T = Record<string, unknown>>(table: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, values }: SaveRowInput): Promise<T> => {
      const base = id
        ? supabase.from(table).update(values).eq('id', id)
        : supabase.from(table).insert(values)
      const { data, error } = await base.select().single()
      if (error) throw error
      return data as T
    },
    onSuccess: () => invalidateAdmin(queryClient, table),
  })
}

/** Delete one row by id. Throws if RLS hid the row or it was already removed. */
export function useDeleteRow(table: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const { data, error } = await supabase.from(table).delete().eq('id', id).select('id')
      if (error) throw error
      if (!data || data.length === 0) {
        throw new Error('The item was not found or you do not have permission to delete it.')
      }
    },
    onSuccess: () => {
      invalidateAdmin(queryClient, table)
      void queryClient.invalidateQueries({ queryKey: adminKeys.mediaUsage })
    },
  })
}

export interface ReorderInput {
  table: string
  ids: string[]
}

/**
 * Optimistically reorder rows with the admin_reorder RPC and roll back on error.
 * Only allow-listed tables are accepted by the database function.
 */
export function useReorderRows(table: string) {
  const queryClient = useQueryClient()
  const key = adminKeys.table(table)

  return useMutation({
    mutationFn: async ({ table: tableName, ids }: ReorderInput): Promise<void> => {
      const { error } = await supabase.rpc('admin_reorder', { p_table: tableName, p_ids: ids })
      if (error) throw error
    },
    onMutate: async ({ ids }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<Array<Record<string, unknown>>>(key)
      if (previous) {
        const byId = new globalThis.Map(previous.map((row) => [String(row.id), row]))
        const moved: Array<Record<string, unknown>> = []
        ids.forEach((id, index) => {
          const row = byId.get(id)
          if (row) moved.push({ ...row, display_order: (index + 1) * 10 })
        })
        const remaining = previous.filter((row) => !ids.includes(String(row.id)))
        queryClient.setQueryData(key, [...moved, ...remaining])
      }
      return { previous }
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous)
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: key })
      invalidatePortfolio(queryClient)
    },
  })
}

/* -------------------------------------------------------------------------- */
/* Overview statistics                                                        */
/* -------------------------------------------------------------------------- */
export interface AdminStats {
  projects: number
  publishedProjects: number
  certifications: number
  experiences: number
  galleryImages: number
  messages: number
  unreadMessages: number
  skills: number
  recentMessages: ContactMessage[]
}

async function headCount(table: string, filters?: (q: any) => any): Promise<number> {
  let query = supabase.from(table).select('id', { count: 'exact', head: true })
  if (filters) query = filters(query)
  const { count, error } = await query
  if (error) throw error
  return count ?? 0
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const [
    projects,
    publishedProjects,
    certifications,
    experiences,
    galleryImages,
    messages,
    unreadMessages,
    skills,
    recent,
  ] = await Promise.all([
    headCount('projects'),
    headCount('projects', (q) => q.eq('is_published', true)),
    headCount('certifications'),
    headCount('experiences'),
    headCount('gallery_images'),
    headCount('contact_messages'),
    headCount('contact_messages', (q) => q.eq('is_read', false).eq('is_archived', false)),
    headCount('skills'),
    supabase.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(5),
  ])
  if (recent.error) throw recent.error
  return {
    projects,
    publishedProjects,
    certifications,
    experiences,
    galleryImages,
    messages,
    unreadMessages,
    skills,
    recentMessages: (recent.data ?? []) as ContactMessage[],
  }
}

export function useAdminStats() {
  return useQuery({
    queryKey: adminKeys.stats,
    queryFn: fetchAdminStats,
    staleTime: 10_000,
  })
}

export function useUnreadCount() {
  return useQuery({
    queryKey: ['admin', 'unread-count'],
    queryFn: async () => {
      const { count, error } = await supabase
        .from('contact_messages')
        .select('id', { count: 'exact', head: true })
        .eq('is_read', false)
        .eq('is_archived', false)
      if (error) throw error
      return count ?? 0
    },
    staleTime: 15_000,
  })
}

/* -------------------------------------------------------------------------- */
/* Media usage                                                                */
/* -------------------------------------------------------------------------- */
export interface MediaUsageRow {
  media_id: string
  usage_count: number
}

export function useMediaUsage() {
  return useQuery({
    queryKey: adminKeys.mediaUsage,
    queryFn: async (): Promise<Record<string, number>> => {
      const { data, error } = await supabase.rpc('get_media_usage')
      if (error) throw error
      const rows = (data ?? []) as MediaUsageRow[]
      const map: Record<string, number> = {}
      for (const row of rows) map[row.media_id] = Number(row.usage_count)
      return map
    },
    staleTime: 5_000,
  })
}

/* -------------------------------------------------------------------------- */
/* Visitor analytics                                                          */
/* -------------------------------------------------------------------------- */
export function useVisitorStats(days: number) {
  return useQuery({
    queryKey: adminKeys.visitors(days),
    queryFn: async (): Promise<VisitorStats> => {
      const { data, error } = await supabase.rpc('get_visitor_stats', { p_days: days })
      if (error) throw error
      if (!data) throw new Error('Visitor statistics are unavailable right now.')
      return data as VisitorStats
    },
    staleTime: 30_000,
  })
}

export function useClearVisitorStats() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (): Promise<number> => {
      const { data, error } = await supabase.rpc('admin_clear_page_views')
      if (error) throw error
      return Number(data ?? 0)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'visitors'] })
    },
  })
}

export type { MediaItem }
