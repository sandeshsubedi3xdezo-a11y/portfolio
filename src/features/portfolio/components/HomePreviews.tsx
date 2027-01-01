import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Download,
  FileText,
  GraduationCap,
  Star,
  Trophy,
} from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import type { TranslationKey } from '@/i18n/translations'
import { DynamicIcon } from '@/lib/icons'
import { cn, formatBytes, formatDate, formatDateRange, formatYearRange, isPdfUrl } from '@/lib/utils'
import { Reveal } from '@/components/shared/States'
import { buttonVariants } from '@/components/ui/button'
import type { AchievementCategory, PortfolioData, Project } from '@/types/portfolio'
import {
  isSectionPageKey,
  previewHref,
  SECTION_DESCRIPTION_KEYS,
  sectionPagePath,
  type SectionSeed,
} from '../sections'
import { DownloadCvButton } from './DownloadCvButton'
import { NavTarget } from './NavTarget'
import { ProjectMockup } from './ProjectMockup'

interface HomePreviewsProps {
  data: PortfolioData
  sections: SectionSeed[]
  preview?: boolean
}

const SECTION_SPANS: Record<string, string> = {
  about: 'md:col-span-1 lg:col-span-3',
  skills: 'md:col-span-1 lg:col-span-3',
  experience: 'md:col-span-1 lg:col-span-2',
  projects: 'md:col-span-2 lg:col-span-4',
  education: 'md:col-span-1 lg:col-span-2',
  certifications: 'md:col-span-1 lg:col-span-2',
  achievements: 'md:col-span-1 lg:col-span-2',
  gallery: 'md:col-span-2 lg:col-span-4',
  resume: 'md:col-span-1 lg:col-span-4',
}

const ACHIEVEMENT_LABELS: Record<AchievementCategory, TranslationKey> = {
  award: 'achievements.award',
  competition: 'achievements.competition',
  hackathon: 'achievements.hackathon',
  leadership: 'achievements.leadership',
  volunteering: 'achievements.volunteering',
  community: 'achievements.community',
  other: 'achievements.other',
}

function plainExcerpt(text: string | null | undefined, max = 220): string {
  const clean = (text ?? '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^[-*•]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
  return clean.length > max ? `${clean.slice(0, max).trimEnd()}…` : clean
}

function PreviewCard({
  section,
  index,
  preview,
  children,
}: {
  section: SectionSeed
  index: number
  preview: boolean
  children: ReactNode
}) {
  const { t } = useI18n()
  const path = sectionPagePath(section.section_key)
  if (!path) return null
  const to = preview ? previewHref(path) : path
  const descKey = isSectionPageKey(section.section_key) ? SECTION_DESCRIPTION_KEYS[section.section_key] : null
  const hidden = preview && !section.is_visible

  return (
    <Reveal
      className={cn('h-full', SECTION_SPANS[section.section_key] ?? 'md:col-span-1 lg:col-span-2')}
      delay={Math.min(index * 45, 220)}
    >
      <article
        className={cn(
          'group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card p-5 transition-[translate,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-primary/45 focus-within:border-primary/45 sm:p-6',
          hidden && 'border-dashed opacity-70',
        )}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-primary transition-transform duration-500 ease-out group-hover:scale-x-100 group-focus-within:scale-x-100"
        />
        <Link
          to={to}
          aria-label={`${t('home.openPage')}: ${section.label}`}
          className="absolute inset-0 z-[1] rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        />

        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 font-mono text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              <span className="transition-colors duration-300 group-hover:text-primary-ink">
                {String(index).padStart(2, '0')}
              </span>
              <span aria-hidden="true" className="text-muted-foreground/40">
                /
              </span>
              <span className="truncate">{t('section.index')}</span>
              {hidden ? (
                <span className="rounded border border-warning/40 px-1.5 py-0.5 text-[0.56rem] tracking-[0.1em] text-warning">
                  Hidden
                </span>
              ) : null}
            </p>
            <h3 className="mt-2.5 font-display text-[1.45rem] font-bold leading-tight tracking-[-0.02em] text-foreground transition-colors duration-300 group-hover:text-primary-ink sm:text-[1.55rem]">
              {section.label}
            </h3>
          </div>
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-[translate,background-color,border-color,color] duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground"
          >
            <ArrowUpRight className="size-4" />
          </span>
        </div>

        <div className="mt-5 flex-1">{children}</div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
          <span className="line-clamp-1 text-xs leading-relaxed text-muted-foreground">
            {descKey ? t(descKey) : ''}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-foreground underline-offset-4 transition-colors duration-300 group-hover:text-primary-ink">
            {t('home.openPage')}
            <ArrowRight
              className="size-3.5 transition-transform duration-300 ease-out group-hover:translate-x-1"
              aria-hidden="true"
            />
          </span>
        </div>
      </article>
    </Reveal>
  )
}

function AboutPreview({ data, preview }: { data: PortfolioData; preview: boolean }) {
  const about = data.about
  if (!about) return null
  const bio = plainExcerpt(about.bio, 230)
  const heading = about.heading?.trim()
  const interests = about.interests.slice(0, 5)

  return (
    <div className="grid gap-4">
      {heading ? (
        <p className="font-display text-[1.02rem] font-bold leading-snug tracking-[-0.01em] text-foreground">
          {heading}
        </p>
      ) : null}
      {bio ? <p className="line-clamp-4 text-sm leading-[1.65] text-muted-foreground">{bio}</p> : null}
      {preview && !about.is_published ? (
        <span className="w-fit rounded border border-warning/40 px-2 py-0.5 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.1em] text-warning">
          Draft
        </span>
      ) : null}
      {interests.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5 pt-1">
          {interests.map((interest, i) => (
            <li
              key={`${interest}-${i}`}
              className="rounded-md border border-border bg-background px-2.5 py-1 text-[0.72rem] font-medium text-muted-foreground"
            >
              {interest}
            </li>
          ))}
        </ul>
      ) : null}
      {!heading && !bio && interests.length === 0 ? (
        <p className="text-sm leading-relaxed text-muted-foreground">A little context about who I am and how I work.</p>
      ) : null}
    </div>
  )
}

function SkillsPreview({ data, preview }: { data: PortfolioData; preview: boolean }) {
  const skills = useMemo(
    () =>
      data.skills
        .filter((skill) => preview || skill.is_visible)
        .sort((a, b) => a.display_order - b.display_order),
    [data.skills, preview],
  )
  if (skills.length === 0) return null
  const shown = skills.slice(0, 9)
  return (
    <ul className="flex flex-wrap gap-1.5">
      {shown.map((skill) => (
        <li
          key={skill.id}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground',
            preview && !skill.is_visible && 'border-dashed opacity-70',
          )}
        >
          <DynamicIcon name={skill.icon || 'sparkles'} className="size-3.5 text-muted-foreground" />
          {skill.name}
        </li>
      ))}
      {skills.length > shown.length ? (
        <li className="inline-flex items-center rounded-md border border-border px-2.5 py-1.5 font-mono text-[0.68rem] font-semibold text-muted-foreground">
          +{skills.length - shown.length}
        </li>
      ) : null}
    </ul>
  )
}

function ProjectTile({
  project,
  preview,
  projectHref,
}: {
  project: Project
  preview: boolean
  projectHref: (slug: string) => string
}) {
  const { t } = useI18n()
  const [failedCover, setFailedCover] = useState(false)
  const showCover = Boolean(project.cover_image_url && !failedCover)

  return (
    <Link
      to={projectHref(project.slug)}
      className={cn(
        'group/tile relative z-10 flex flex-col overflow-hidden rounded-lg border border-border bg-background transition-colors duration-200 hover:border-foreground/30',
        preview && !project.is_published && 'border-dashed',
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-muted">
        {showCover ? (
          <img
            src={project.cover_image_url!}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setFailedCover(true)}
            className="size-full object-cover transition-transform duration-500 group-hover/tile:scale-[1.03]"
          />
        ) : (
          <ProjectMockup hint={project.slug} label={project.title} />
        )}
        {project.is_featured ? (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md border border-border bg-background/95 px-2 py-0.5 font-mono text-[0.56rem] font-semibold uppercase tracking-[0.08em] text-foreground">
            <Star className="size-2.5" aria-hidden="true" />
            {t('projects.featured')}
          </span>
        ) : null}
        {preview && !project.is_published ? (
          <span className="absolute right-2 top-2 rounded-md border border-warning/40 bg-background/95 px-2 py-0.5 font-mono text-[0.56rem] font-semibold uppercase tracking-[0.08em] text-warning">
            Draft
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-3.5">
        {project.category ? (
          <p className="font-mono text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {project.category}
          </p>
        ) : null}
        <h4 className="mt-1 font-display text-[1.02rem] font-bold leading-snug tracking-[-0.01em] text-foreground">
          {project.title}
        </h4>
        <p className="mt-1.5 line-clamp-2 text-xs leading-[1.6] text-muted-foreground">{project.short_description}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
          {project.technologies.slice(0, 3).map((tech) => (
            <span key={tech} className="font-mono text-[0.6rem] text-muted-foreground">
              {tech}
            </span>
          ))}
        </div>
      </div>
    </Link>
  )
}

function ProjectsPreview({
  data,
  preview,
  projectHref,
}: {
  data: PortfolioData
  preview: boolean
  projectHref: (slug: string) => string
}) {
  const projects = useMemo(
    () =>
      data.projects
        .filter((project) => preview || project.is_published)
        .sort(
          (a, b) =>
            Number(b.is_featured) - Number(a.is_featured) || a.display_order - b.display_order,
        )
        .slice(0, 2),
    [data.projects, preview],
  )
  if (projects.length === 0) return null

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {projects.map((project) => (
        <ProjectTile key={project.id} project={project} preview={preview} projectHref={projectHref} />
      ))}
    </div>
  )
}

function ExperiencePreview({ data, preview }: { data: PortfolioData; preview: boolean }) {
  const { t, locale } = useI18n()
  const items = useMemo(
    () =>
      data.experiences
        .filter((item) => preview || item.is_published)
        .sort((a, b) => a.display_order - b.display_order)
        .slice(0, 2),
    [data.experiences, preview],
  )
  if (items.length === 0) return null
  return (
    <ol className="grid gap-4 border-l border-border pl-4">
      {items.map((item) => (
        <li key={item.id} className="relative">
          <span
            aria-hidden="true"
            className={cn(
              'absolute -left-[1.16rem] top-1.5 size-1.5 rounded-[1px]',
              item.is_current ? 'bg-primary' : 'bg-foreground/30',
            )}
          />
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="line-clamp-1 text-sm font-semibold text-foreground">{item.position}</p>
              <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                {item.company_name} · {formatDateRange(item.start_date, item.is_current ? null : item.end_date, locale, t('date.present'))}
              </p>
            </div>
            {preview && !item.is_published ? (
              <span className="shrink-0 rounded border border-warning/40 px-1.5 py-0.5 font-mono text-[0.54rem] font-semibold uppercase tracking-[0.08em] text-warning">
                Draft
              </span>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  )
}

function EducationPreview({ data, preview }: { data: PortfolioData; preview: boolean }) {
  const { t, locale } = useI18n()
  const items = useMemo(
    () =>
      data.education
        .filter((item) => preview || item.is_published)
        .sort((a, b) => a.display_order - b.display_order)
        .slice(0, 3),
    [data.education, preview],
  )
  if (items.length === 0) return null
  return (
    <ul className="grid gap-4">
      {items.map((item) => (
        <li key={item.id} className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-background text-muted-foreground">
            {item.institution_logo_url ? (
              <img src={item.institution_logo_url} alt="" className="size-full object-contain p-1" loading="lazy" decoding="async" />
            ) : (
              <GraduationCap className="size-4" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">{item.degree}</p>
              {preview && !item.is_published ? (
                <span className="shrink-0 rounded border border-warning/40 px-1.5 py-0.5 font-mono text-[0.54rem] font-semibold uppercase tracking-[0.08em] text-warning">
                  Draft
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
              {[item.institution_name, formatYearRange(item.start_date, item.end_date, locale, t('date.present'))]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}

function CertificationsPreview({ data, preview }: { data: PortfolioData; preview: boolean }) {
  const { t, locale } = useI18n()
  const items = useMemo(
    () =>
      data.certifications
        .filter((item) => preview || item.is_published)
        .sort(
          (a, b) =>
            Number(b.is_featured) - Number(a.is_featured) || a.display_order - b.display_order,
        )
        .slice(0, 2),
    [data.certifications, preview],
  )
  if (items.length === 0) return null
  return (
    <ul className="grid gap-2.5">
      {items.map((cert) => (
        <li
          key={cert.id}
          className={cn(
            'flex items-start gap-3 rounded-lg border border-border bg-background p-3',
            preview && !cert.is_published && 'border-dashed',
          )}
        >
          <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-card text-muted-foreground">
            {cert.organization_logo_url ? (
              <img src={cert.organization_logo_url} alt="" className="size-full object-contain p-1" loading="lazy" decoding="async" />
            ) : isPdfUrl(cert.image_url) ? (
              <FileText className="size-4" aria-hidden="true" />
            ) : (
              <Building2 className="size-4" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">{cert.title}</p>
            <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
              {cert.issuing_organization} · {formatDate(cert.issue_date, locale, { year: 'numeric', month: 'short' })}
            </p>
          </div>
          {preview && !cert.is_published ? (
            <span className="shrink-0 rounded border border-warning/40 px-1.5 py-0.5 font-mono text-[0.54rem] font-semibold uppercase tracking-[0.08em] text-warning">
              Draft
            </span>
          ) : cert.is_featured ? (
            <Star className="mt-1 size-3.5 shrink-0 text-muted-foreground" aria-label={t('certifications.featured')} />
          ) : null}
        </li>
      ))}
    </ul>
  )
}

function AchievementsPreview({ data, preview }: { data: PortfolioData; preview: boolean }) {
  const { t, locale } = useI18n()
  const items = useMemo(
    () =>
      data.achievements
        .filter((item) => preview || item.is_published)
        .sort((a, b) => a.display_order - b.display_order)
        .slice(0, 2),
    [data.achievements, preview],
  )
  if (items.length === 0) return null
  return (
    <ul className="grid gap-3">
      {items.map((item) => (
        <li key={item.id} className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground">
            <Trophy className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">{item.title}</p>
            <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
              {[t(ACHIEVEMENT_LABELS[item.category] ?? 'achievements.other'), item.date ? formatDate(item.date, locale, { year: 'numeric', month: 'short' }) : '']
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          {preview && !item.is_published ? (
            <span className="shrink-0 rounded border border-warning/40 px-1.5 py-0.5 font-mono text-[0.54rem] font-semibold uppercase tracking-[0.08em] text-warning">
              Draft
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

function GalleryPreview({ data, preview }: { data: PortfolioData; preview: boolean }) {
  const images = useMemo(
    () =>
      data.gallery_images
        .filter((image) => preview || image.is_visible)
        .sort((a, b) => a.display_order - b.display_order)
        .slice(0, 4),
    [data.gallery_images, preview],
  )
  if (images.length === 0) return null
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {images.map((image) => (
        <div
          key={image.id}
          className={cn(
            'relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-muted',
            preview && !image.is_visible && 'border-dashed opacity-70',
          )}
        >
          <img
            src={image.image_url}
            alt={image.title || image.caption || 'Gallery photo'}
            loading="lazy"
            decoding="async"
            className="size-full object-cover object-center"
          />
        </div>
      ))}
    </div>
  )
}

function ResumePreview({ data, preview }: { data: PortfolioData; preview: boolean }) {
  const { t, locale } = useI18n()
  const profile = data.profile
  const resume = data.resume
  if (!profile) return null
  const updated = resume
    ? formatDate(resume.updated_at ?? resume.created_at, locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : ''
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground">
          <FileText className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{t('home.resumeTitle')}</p>
          <p className="mt-0.5 line-clamp-2 text-xs leading-[1.6] text-muted-foreground">
            {t('home.resumeBody')}
          </p>
          {resume ? (
            <p className="mt-1 break-words font-mono text-[0.64rem] text-muted-foreground">
              PDF · {formatBytes(resume.file_size)}
              {updated ? ` · ${t('resume.updated')} ${updated}` : ''}
            </p>
          ) : (
            <p className="mt-1 font-mono text-[0.64rem] uppercase tracking-[0.08em] text-muted-foreground">
              sandesh-subedi-cv.pdf
            </p>
          )}
          {preview && resume && !resume.is_active ? (
            <span className="mt-1 inline-flex rounded border border-warning/40 px-2 py-0.5 font-mono text-[0.54rem] font-semibold uppercase tracking-[0.08em] text-warning">
              Not active
            </span>
          ) : null}
        </div>
      </div>
      <div className="relative z-10 flex shrink-0 flex-col gap-2">
        <DownloadCvButton
          data={data}
          preview={preview}
          size="sm"
          variant="secondary"
          label={t('nav.downloadCv')}
          className="w-fit"
        />
        {resume ? (
          <a
            href={resume.download_url}
            download={resume.file_name}
            className={cn(buttonVariants({ size: 'sm', variant: 'secondary' }), 'w-fit')}
          >
            <Download className="size-4" aria-hidden="true" />
            {t('resume.download')}
          </a>
        ) : null}
      </div>
    </div>
  )
}

export function HomePreviews({ data, sections, preview = false }: HomePreviewsProps) {
  const { t } = useI18n()
  const profile = data.profile
  const projectHref = (slug: string) =>
    preview ? `/admin/preview/projects/${slug}` : `/projects/${slug}`

  const previewSections = sections.filter((section) => section.section_key !== 'contact')
  const hasContact = sections.some((section) => section.section_key === 'contact')
  const location = profile?.location?.trim() || data.settings?.location?.trim() || ''

  const bodyFor = (section: SectionSeed): ReactNode => {
    switch (section.section_key) {
      case 'about':
        return <AboutPreview data={data} preview={preview} />
      case 'skills':
        return <SkillsPreview data={data} preview={preview} />
      case 'projects':
        return <ProjectsPreview data={data} preview={preview} projectHref={projectHref} />
      case 'experience':
        return <ExperiencePreview data={data} preview={preview} />
      case 'education':
        return <EducationPreview data={data} preview={preview} />
      case 'certifications':
        return <CertificationsPreview data={data} preview={preview} />
      case 'achievements':
        return <AchievementsPreview data={data} preview={preview} />
      case 'gallery':
        return <GalleryPreview data={data} preview={preview} />
      case 'resume':
        return <ResumePreview data={data} preview={preview} />
      default:
        return null
    }
  }

  if (previewSections.length === 0 && !hasContact) return null

  const contactBand = hasContact ? (
    <Reveal className={cn(previewSections.length > 0 && 'mt-16 lg:mt-24')}>
      <div className="grid gap-8 border-t border-border pt-10 lg:grid-cols-12 lg:items-end lg:gap-10 lg:pt-14">
        <div className="lg:col-span-7">
          <p className="font-mono text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {t('home.contactEyebrow')}
          </p>
          <h2 className="mt-4 max-w-2xl font-display text-[clamp(2.1rem,4.4vw,3.4rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-foreground">
            {t('home.contactTitle')}
          </h2>
        </div>
        <div className="lg:col-span-5">
          <p className="max-w-md text-[0.98rem] leading-[1.7] text-muted-foreground">{t('home.contactBody')}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <NavTarget
              href="/contact"
              preview={preview}
              className={cn(buttonVariants({ size: 'lg' }), 'h-12 px-5 text-[0.95rem]')}
            >
              {t('home.contactCta')}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </NavTarget>
            {location ? (
              <span className="font-mono text-[0.64rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {location}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </Reveal>
  ) : null

  return (
    <section id="explore" className="relative scroll-mt-24 border-t border-border py-24 lg:py-32">
      <div className="container-page">
        {previewSections.length > 0 ? (
          <>
            <Reveal>
              <div className="mb-12 grid gap-6 md:grid-cols-12 md:items-end md:gap-10 lg:mb-16">
                <div className="md:col-span-7">
                  <p className="font-mono text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    01 / {t('home.exploreEyebrow')}
                  </p>
                  <h2 className="mt-4 max-w-2xl font-display text-[clamp(2.1rem,4.4vw,3.4rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-foreground">
                    {t('home.exploreTitle')}
                  </h2>
                </div>
                <p className="max-w-md text-[0.98rem] leading-[1.7] text-muted-foreground md:col-span-5 md:pb-1 md:text-right">
                  {t('home.exploreBody')}
                </p>
              </div>
            </Reveal>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-flow-dense lg:grid-cols-6">
              {previewSections.map((section, index) => (
                <PreviewCard
                  key={section.section_key}
                  section={section}
                  index={index + 1}
                  preview={preview}
                >
                  {bodyFor(section)}
                </PreviewCard>
              ))}
            </div>
          </>
        ) : null}

        {contactBand}
      </div>
    </section>
  )
}
