import { supabase } from '@/lib/supabase'
import { buildResumeUrls } from '@/lib/storage'
import { EMPTY_PORTFOLIO, type PortfolioData, type PortfolioResume, type Project, type ProjectImage, type ResumeRow } from '@/types/portfolio'

/** Merge the RPC payload with empty defaults so components never see undefined arrays. */
export function normalizePortfolio(raw: unknown): PortfolioData {
  const data = (raw ?? {}) as Partial<PortfolioData>
  const resumeRow = (data.resume ?? null) as ResumeRow | null
  const resume: PortfolioResume | null = resumeRow
    ? (() => {
        const { url, downloadUrl } = buildResumeUrls(resumeRow.file_path, resumeRow.file_name)
        return { ...resumeRow, url, download_url: downloadUrl }
      })()
    : null

  return {
    ...EMPTY_PORTFOLIO,
    settings: data.settings ?? null,
    profile: data.profile
      ? { ...data.profile, portrait_style: data.profile.portrait_style === 'cutout' ? 'cutout' : 'photo' }
      : null,
    about: data.about ? { ...data.about, stats: data.about.stats ?? [] } : null,
    skill_categories: data.skill_categories ?? [],
    skills: data.skills ?? [],
    experiences: data.experiences ?? [],
    education: data.education ?? [],
    certifications: data.certifications ?? [],
    projects: (data.projects ?? []).map((project) => ({ ...project, images: project.images ?? [] })),
    gallery_categories: data.gallery_categories ?? [],
    gallery_images: data.gallery_images ?? [],
    achievements: data.achievements ?? [],
    social_links: data.social_links ?? [],
    navigation_items: data.navigation_items ?? [],
    section_settings: data.section_settings ?? [],
    resume,
  }
}

export async function fetchPortfolio(preview = false): Promise<PortfolioData> {
  const { data, error } = await supabase.rpc('get_portfolio', { p_preview: preview })
  if (error) throw error
  return normalizePortfolio(data)
}

export interface ProjectWithImages extends Project {
  images: ProjectImage[]
}

export function normalizeProject(raw: unknown): ProjectWithImages | null {
  if (!raw) return null
  const project = raw as Project
  return { ...project, images: project.images ?? [] }
}

export async function fetchProjectBySlug(slug: string, preview = false): Promise<ProjectWithImages | null> {
  const { data, error } = await supabase.rpc('get_project', { p_slug: slug, p_preview: preview })
  if (error) throw error
  return normalizeProject(data)
}
