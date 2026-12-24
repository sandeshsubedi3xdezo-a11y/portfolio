import { useQuery } from '@tanstack/react-query'
import { fetchPortfolio, fetchProjectBySlug } from './api'

export const portfolioKeys = {
  all: ['portfolio'] as const,
  portfolio: (preview: boolean) => ['portfolio', preview ? 'preview' : 'public'] as const,
  project: (slug: string, preview: boolean) => ['portfolio', 'project', slug, preview ? 'preview' : 'public'] as const,
}

/**
 * Single-request content query. RLS + the get_portfolio RPC ensure visitors
 * only receive published rows; preview mode is verified server-side.
 */
export function usePortfolio(preview = false) {
  return useQuery({
    queryKey: portfolioKeys.portfolio(preview),
    queryFn: () => fetchPortfolio(preview),
    staleTime: preview ? 0 : 30_000,
    refetchOnWindowFocus: preview,
    retry: 1,
  })
}

export function useProject(slug: string | undefined, preview = false) {
  return useQuery({
    queryKey: portfolioKeys.project(slug ?? '', preview),
    queryFn: () => fetchProjectBySlug(slug ?? '', preview),
    enabled: Boolean(slug),
    staleTime: preview ? 0 : 30_000,
    refetchOnWindowFocus: preview,
    retry: 1,
  })
}
