/**
 * Domain types mirror the PostgreSQL schema in supabase/migrations.
 * They intentionally use snake_case so rows can be passed straight to/from
 * Supabase without a lossy mapping layer.
 */

export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'
export type PortraitStyle = 'photo' | 'cutout'
export type AchievementCategory =
  | 'award'
  | 'competition'
  | 'hackathon'
  | 'leadership'
  | 'volunteering'
  | 'community'
  | 'other'

export interface AuditFields {
  created_at?: string
  updated_at?: string
}

export interface SiteSettings extends AuditFields {
  id: string
  site_name: string
  site_logo_url: string | null
  favicon_url: string | null
  primary_color: string
  default_theme: ThemePreference
  seo_title: string
  seo_description: string
  og_image_url: string | null
  contact_email: string
  contact_phone: string
  location: string
  footer_heading: string
  footer_description: string
}

export interface Profile extends AuditFields {
  id: string
  full_name: string
  professional_title: string
  short_intro: string
  location: string
  availability_status: boolean
  availability_label: string
  typing_titles: string[]
  profile_image_url: string | null
  /** How the hero portrait is staged: framed photo or freestanding cutout. */
  portrait_style: PortraitStyle
  is_published: boolean
}

export interface AboutStat extends AuditFields {
  id: string
  about_id?: string
  label: string
  value: string
  display_order: number
}

export interface About extends AuditFields {
  id: string
  heading: string
  bio: string
  background: string
  interests: string[]
  image_url: string | null
  is_published: boolean
  stats?: AboutStat[]
}

export interface SkillCategory extends AuditFields {
  id: string
  name: string
  slug: string
  description: string
  display_order: number
  is_visible: boolean
}

export interface Skill extends AuditFields {
  id: string
  category_id: string | null
  name: string
  icon: string
  icon_url: string | null
  proficiency: number | null
  display_order: number
  is_visible: boolean
}

export interface Experience extends AuditFields {
  id: string
  company_name: string
  position: string
  employment_type: string
  location: string
  start_date: string
  end_date: string | null
  is_current: boolean
  description: string
  responsibilities: string[]
  technologies: string[]
  company_logo_url: string | null
  display_order: number
  is_published: boolean
}

export interface Education extends AuditFields {
  id: string
  institution_name: string
  degree: string
  field_of_study: string
  start_date: string
  end_date: string | null
  grade: string
  description: string
  institution_logo_url: string | null
  display_order: number
  is_published: boolean
}

export interface Certification extends AuditFields {
  id: string
  title: string
  issuing_organization: string
  issue_date: string
  expiration_date: string | null
  credential_id: string
  credential_url: string
  image_url: string | null
  organization_logo_url: string | null
  description: string
  is_featured: boolean
  display_order: number
  is_published: boolean
}

export interface ProjectImage extends AuditFields {
  id: string
  project_id?: string
  image_url: string
  caption: string
  display_order: number
}

export interface Project extends AuditFields {
  id: string
  title: string
  slug: string
  short_description: string
  detailed_description: string
  cover_image_url: string | null
  technologies: string[]
  github_url: string
  live_url: string
  category: string
  completion_date: string | null
  is_featured: boolean
  display_order: number
  is_published: boolean
  images?: ProjectImage[]
}

export interface GalleryCategory extends AuditFields {
  id: string
  name: string
  slug: string
  display_order: number
}

export interface GalleryImage extends AuditFields {
  id: string
  title: string
  caption: string
  category_id: string | null
  image_url: string
  uploaded_at: string
  is_featured: boolean
  is_visible: boolean
  display_order: number
}

export interface Achievement extends AuditFields {
  id: string
  title: string
  description: string
  category: AchievementCategory
  date: string | null
  organization: string
  image_url: string | null
  external_url: string
  display_order: number
  is_published: boolean
}

export interface SocialLink extends AuditFields {
  id: string
  platform: string
  label: string
  url: string
  icon: string
  display_order: number
  is_visible: boolean
}

export interface NavigationItem extends AuditFields {
  id: string
  label: string
  href: string
  display_order: number
  is_visible: boolean
}

export interface SectionSetting extends AuditFields {
  id: string
  section_key: string
  label: string
  is_visible: boolean
  display_order: number
}

export interface ResumeRow extends AuditFields {
  id: string
  file_name: string
  file_path: string
  file_size: number
  mime_type: string
  is_active: boolean
}

export interface PortfolioResume extends ResumeRow {
  url: string
  download_url: string
}

export interface MediaItem {
  id: string
  bucket: string
  path: string
  url: string
  file_name: string
  mime_type: string
  size_bytes: number
  folder: string
  uploaded_by: string | null
  created_at: string
}

export interface ContactMessage extends AuditFields {
  id: string
  name: string
  email: string
  subject: string
  message: string
  is_read: boolean
  is_archived: boolean
}

export interface VisitorDailyPoint {
  day: string
  views: number
  visitors: number
}

export interface VisitorPathRow {
  path: string
  views: number
  visitors: number
}

export interface VisitorReferrerRow {
  source: string
  views: number
  visitors: number
}

export interface VisitorLocationRow {
  country: string
  timezone: string
  views: number
  visitors: number
}

export interface VisitorDeviceRow {
  device: string
  views: number
  visitors: number
}

export interface VisitorBrowserRow {
  browser: string
  views: number
}

export interface VisitorRecentRow {
  id: number
  viewed_at: string
  path: string
  referrer: string | null
  country: string | null
  timezone: string | null
  device: string
  browser: string | null
}

/** Response from the admin-only public.get_visitor_stats() RPC. */
export interface VisitorStats {
  days: number
  range_start: string
  range_end: string
  total_views: number
  unique_visitors: number
  views_today: number
  unique_today: number
  all_time_views: number
  daily_views: VisitorDailyPoint[]
  top_pages: VisitorPathRow[]
  top_referrers: VisitorReferrerRow[]
  locations: VisitorLocationRow[]
  devices: VisitorDeviceRow[]
  browsers: VisitorBrowserRow[]
  recent: VisitorRecentRow[]
}

/** Single payload returned by the public.get_portfolio() RPC. */
export interface PortfolioData {
  settings: SiteSettings | null
  profile: Profile | null
  about: About | null
  skill_categories: SkillCategory[]
  skills: Skill[]
  experiences: Experience[]
  education: Education[]
  certifications: Certification[]
  projects: Project[]
  gallery_categories: GalleryCategory[]
  gallery_images: GalleryImage[]
  achievements: Achievement[]
  social_links: SocialLink[]
  navigation_items: NavigationItem[]
  section_settings: SectionSetting[]
  resume: PortfolioResume | null
}

export const EMPTY_PORTFOLIO: PortfolioData = {
  settings: null,
  profile: null,
  about: null,
  skill_categories: [],
  skills: [],
  experiences: [],
  education: [],
  certifications: [],
  projects: [],
  gallery_categories: [],
  gallery_images: [],
  achievements: [],
  social_links: [],
  navigation_items: [],
  section_settings: [],
  resume: null,
}

export const ACHIEVEMENT_CATEGORIES: AchievementCategory[] = [
  'award',
  'competition',
  'hackathon',
  'leadership',
  'volunteering',
  'community',
  'other',
]

export const EMPLOYMENT_TYPES = [
  'Full-time',
  'Part-time',
  'Contract',
  'Freelance',
  'Internship',
  'Self-employed',
  'Apprenticeship',
  'Volunteer',
] as const

export interface ContactPayload {
  name: string
  email: string
  subject: string
  message: string
}
