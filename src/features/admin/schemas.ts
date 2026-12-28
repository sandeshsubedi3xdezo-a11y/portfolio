import { z } from 'zod'
import { hasUnsafeUrlCharacters } from '@/lib/utils'

export const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
const HEX_REGEX = /^#[0-9a-fA-F]{6}$/
const HTTP_URL_REGEX = /^https?:\/\/[^\s]+$/i

/** True for a real calendar date formatted as YYYY-MM-DD (e.g. rejects 2026-02-31). */
export function isValidIsoDate(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  if (year < 1 || month < 1 || month > 12 || day < 1) return false
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  const daysInMonth = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  return day <= daysInMonth[month - 1]!
}

export function isSafeHref(value: string): boolean {
  const v = value.trim()
  if (!v || hasUnsafeUrlCharacters(v)) return false
  if (v.startsWith('#')) return /^#[^\s]+$/.test(v)
  if (v.startsWith('/')) return !v.startsWith('//') && !/\s/.test(v)
  if (/^https?:\/\/[^\s]+$/i.test(v)) return true
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(v)) return true
  if (/^tel:[+0-9()\-\s]{5,}$/i.test(v)) return true
  return false
}

const requiredText = (label: string, max: number, min = 1) =>
  z
    .string()
    .trim()
    .min(min, min <= 1 ? `${label} is required.` : `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be ${max} characters or fewer.`)

const optionalText = (label: string, max: number) =>
  z.string().trim().max(max, `${label} must be ${max} characters or fewer.`)

const optionalHttpUrl = (label: string) =>
  z
    .string()
    .trim()
    .max(1000, `${label} is too long.`)
    .refine((v) => v === '' || HTTP_URL_REGEX.test(v), `${label} must start with http:// or https://.`)

const requiredHttpUrl = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(2000, `${label} is too long.`)
    .refine((v) => HTTP_URL_REGEX.test(v), `${label} must start with http:// or https://.`)

const requiredDate = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required (YYYY-MM-DD).`)
    .refine(isValidIsoDate, `${label} must be a valid date (YYYY-MM-DD).`)

const optionalDate = (label: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === '' || isValidIsoDate(v), `${label} must be a valid date (YYYY-MM-DD).`)

export const slugSchema = z
  .string()
  .trim()
  .min(2, 'Slug must be at least 2 characters.')
  .max(100, 'Slug must be 100 characters or fewer.')
  .regex(SLUG_REGEX, 'Use lowercase letters, numbers and single hyphens only (e.g. my-project).')

function addDateOrderIssue(
  data: { start_date?: string; issue_date?: string; end_date?: string; expiration_date?: string },
  ctx: z.RefinementCtx,
) {
  const start = data.start_date ?? data.issue_date
  const endField = data.end_date !== undefined ? 'end_date' : 'expiration_date'
  const end = data.end_date ?? data.expiration_date
  if (start && end && end < start) {
    ctx.addIssue({
      code: 'custom',
      path: [endField],
      message: 'The end date must be on or after the start date.',
    })
  }
}

/* -------------------------------------------------------------------------- */
/* Hero profile                                                               */
/* -------------------------------------------------------------------------- */
export const profileSchema = z.object({
  full_name: requiredText('Full name', 120, 2),
  professional_title: requiredText('Professional title', 160, 2),
  short_intro: requiredText('Short introduction', 700, 20),
  location: optionalText('Location', 160),
  availability_status: z.boolean(),
  availability_label: optionalText('Availability label', 120),
  typing_titles: optionalText('Typing titles', 600),
  profile_image_url: optionalHttpUrl('Profile image'),
  portrait_style: z.enum(['photo', 'cutout']),
  is_published: z.boolean(),
})
export type ProfileFormValues = z.infer<typeof profileSchema>

/* -------------------------------------------------------------------------- */
/* About                                                                      */
/* -------------------------------------------------------------------------- */
export const aboutSchema = z.object({
  heading: optionalText('Heading', 240),
  bio: requiredText('Bio', 8000, 20),
  background: optionalText('Professional background', 5000),
  interests: optionalText('Interests', 1000),
  image_url: optionalHttpUrl('About photo'),
  is_published: z.boolean(),
})
export type AboutFormValues = z.infer<typeof aboutSchema>

export const statSchema = z.object({
  label: requiredText('Label', 80),
  value: requiredText('Value', 40),
})
export type StatFormValues = z.infer<typeof statSchema>

/* -------------------------------------------------------------------------- */
/* Skills                                                                     */
/* -------------------------------------------------------------------------- */
export const skillCategorySchema = z.object({
  name: requiredText('Category name', 80, 2),
  slug: slugSchema,
  description: optionalText('Description', 300),
  is_visible: z.boolean(),
})
export type SkillCategoryFormValues = z.infer<typeof skillCategorySchema>

export const skillSchema = z.object({
  name: requiredText('Skill name', 100),
  category_id: optionalText('Category', 64),
  icon: optionalText('Icon', 60),
  icon_url: optionalHttpUrl('Icon image'),
  proficiency: z
    .string()
    .trim()
    .refine((v) => {
      if (v === '') return true
      const n = Number(v)
      return Number.isInteger(n) && n >= 0 && n <= 100
    }, 'Proficiency must be a whole number from 0 to 100, or left empty.'),
  is_visible: z.boolean(),
})
export type SkillFormValues = z.infer<typeof skillSchema>

/* -------------------------------------------------------------------------- */
/* Experience & education                                                     */
/* -------------------------------------------------------------------------- */
export const experienceSchema = z
  .object({
    company_name: requiredText('Company name', 160),
    position: requiredText('Position', 160),
    employment_type: optionalText('Employment type', 80),
    location: optionalText('Location', 160),
    start_date: requiredDate('Start date'),
    end_date: optionalDate('End date'),
    is_current: z.boolean(),
    description: optionalText('Description', 5000),
    responsibilities: optionalText('Responsibilities', 6000),
    technologies: optionalText('Technologies', 1500),
    company_logo_url: optionalHttpUrl('Company logo'),
    is_published: z.boolean(),
  })
  .superRefine(addDateOrderIssue)
export type ExperienceFormValues = z.infer<typeof experienceSchema>

export const educationSchema = z
  .object({
    institution_name: requiredText('Institution name', 180),
    degree: requiredText('Degree', 160),
    field_of_study: optionalText('Field of study', 160),
    start_date: requiredDate('Start date'),
    end_date: optionalDate('End date'),
    grade: optionalText('Grade', 80),
    description: optionalText('Description', 4000),
    institution_logo_url: optionalHttpUrl('Institution logo'),
    is_published: z.boolean(),
  })
  .superRefine(addDateOrderIssue)
export type EducationFormValues = z.infer<typeof educationSchema>

/* -------------------------------------------------------------------------- */
/* Certifications                                                             */
/* -------------------------------------------------------------------------- */
export const certificationSchema = z
  .object({
    title: requiredText('Certification title', 180),
    issuing_organization: requiredText('Issuing organization', 180),
    issue_date: requiredDate('Issue date'),
    expiration_date: optionalDate('Expiration date'),
    credential_id: optionalText('Credential ID', 160),
    credential_url: optionalHttpUrl('Verification URL'),
    image_url: optionalHttpUrl('Certificate image or PDF'),
    organization_logo_url: optionalHttpUrl('Organization logo'),
    description: optionalText('Description', 4000),
    is_featured: z.boolean(),
    is_published: z.boolean(),
  })
  .superRefine(addDateOrderIssue)
export type CertificationFormValues = z.infer<typeof certificationSchema>

/* -------------------------------------------------------------------------- */
/* Projects                                                                   */
/* -------------------------------------------------------------------------- */
export const projectSchema = z.object({
  title: requiredText('Project title', 160),
  slug: slugSchema,
  short_description: requiredText('Short description', 360, 10),
  detailed_description: requiredText('Detailed description', 20000, 20),
  cover_image_url: optionalHttpUrl('Cover image'),
  technologies: optionalText('Technologies', 1500),
  github_url: optionalHttpUrl('GitHub URL'),
  live_url: optionalHttpUrl('Live demo URL'),
  category: optionalText('Category', 80),
  completion_date: optionalDate('Completion date'),
  is_featured: z.boolean(),
  is_published: z.boolean(),
})
export type ProjectFormValues = z.infer<typeof projectSchema>

/* -------------------------------------------------------------------------- */
/* Gallery                                                                    */
/* -------------------------------------------------------------------------- */
export const galleryCategorySchema = z.object({
  name: requiredText('Category name', 80, 2),
  slug: slugSchema,
})
export type GalleryCategoryFormValues = z.infer<typeof galleryCategorySchema>

export const galleryImageSchema = z.object({
  title: optionalText('Title', 140),
  caption: optionalText('Caption', 400),
  category_id: optionalText('Category', 64),
  image_url: requiredHttpUrl('Image'),
  is_featured: z.boolean(),
  is_visible: z.boolean(),
})
export type GalleryImageFormValues = z.infer<typeof galleryImageSchema>

/* -------------------------------------------------------------------------- */
/* Achievements & social links                                                */
/* -------------------------------------------------------------------------- */
export const achievementSchema = z.object({
  title: requiredText('Title', 180),
  description: optionalText('Description', 5000),
  category: z.enum(['award', 'competition', 'hackathon', 'leadership', 'volunteering', 'community', 'other']),
  date: optionalDate('Date'),
  organization: optionalText('Organization', 180),
  image_url: optionalHttpUrl('Image'),
  external_url: optionalHttpUrl('External link'),
  is_published: z.boolean(),
})
export type AchievementFormValues = z.infer<typeof achievementSchema>

export const socialLinkSchema = z.object({
  platform: requiredText('Platform', 60),
  label: optionalText('Label', 80),
  url: requiredHttpUrl('URL'),
  icon: optionalText('Icon', 60),
  is_visible: z.boolean(),
})
export type SocialLinkFormValues = z.infer<typeof socialLinkSchema>

/* -------------------------------------------------------------------------- */
/* Navigation & sections                                                      */
/* -------------------------------------------------------------------------- */
export const navigationItemSchema = z.object({
  label: requiredText('Label', 60),
  href: z
    .string()
    .trim()
    .min(1, 'Link target is required.')
    .max(500, 'Link target is too long.')
    .refine(isSafeHref, 'Use #section, /page, https://…, mailto:… or tel:….'),
  is_visible: z.boolean(),
})
export type NavigationItemFormValues = z.infer<typeof navigationItemSchema>

export const sectionSettingSchema = z.object({
  label: requiredText('Section label', 80),
  is_visible: z.boolean(),
})
export type SectionSettingFormValues = z.infer<typeof sectionSettingSchema>

/* -------------------------------------------------------------------------- */
/* Website settings (all tabs share one form)                                 */
/* -------------------------------------------------------------------------- */
export const settingsSchema = z.object({
  site_name: requiredText('Website name', 80, 1),
  site_logo_url: optionalHttpUrl('Logo'),
  favicon_url: optionalHttpUrl('Favicon'),
  primary_color: z.string().trim().regex(HEX_REGEX, 'Use a 6-digit hex color such as #b4432f.'),
  default_theme: z.enum(['light', 'dark', 'system']),
  seo_title: optionalText('SEO title', 120),
  seo_description: optionalText('SEO description', 320),
  og_image_url: optionalHttpUrl('Open Graph image'),
  contact_email: z
    .string()
    .trim()
    .max(254, 'Email is too long.')
    .refine((v) => v === '' || EMAIL_REGEX.test(v), 'Enter a valid email address.'),
  contact_phone: optionalText('Phone', 60),
  location: optionalText('Location', 160),
  footer_heading: optionalText('Footer heading', 160),
  footer_description: optionalText('Footer description', 1000),
})
export type SettingsFormValues = z.infer<typeof settingsSchema>

/* -------------------------------------------------------------------------- */
/* Contact form                                                               */
/* -------------------------------------------------------------------------- */
export interface ContactValidationMessages {
  name: string
  email: string
  subject: string
  message: string
}

export function buildContactSchema(messages: ContactValidationMessages) {
  return z.object({
    name: z.string().trim().min(2, messages.name).max(120, messages.name),
    email: z
      .string()
      .trim()
      .min(1, messages.email)
      .max(254, messages.email)
      .refine((v) => EMAIL_REGEX.test(v), messages.email),
    subject: z.string().trim().min(2, messages.subject).max(200, messages.subject),
    message: z.string().trim().min(10, messages.message).max(5000, messages.message),
    // Honeypot: real visitors never fill this hidden field.
    website: z.string().max(200).optional(),
  })
}

export type ContactFormValues = z.infer<ReturnType<typeof buildContactSchema>>
