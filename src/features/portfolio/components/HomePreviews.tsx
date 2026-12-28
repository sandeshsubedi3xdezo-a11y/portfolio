import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Download,
  FileText,
  FolderOpen,
  GraduationCap,
  Star,
  Trophy,
} from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import type { TranslationKey } from '@/i18n/translations'
import { DynamicIcon } from '@/lib/icons'
import { cn, formatBytes, formatDate, formatDateRange, isPdfUrl } from '@/lib/utils'
import { Reveal } from '@/components/shared/States'
import { buttonVariants } from '@/components/ui/button'
import type { PortfolioData } from '@/types/portfolio'
import {
  isSectionPageKey,
  previewHref,
  SECTION_DESCRIPTION_KEYS,
  sectionPagePath,
  type SectionSeed,
} from '../sections'
import { DownloadCvButton } from './DownloadCvButton'
import { NavTarget } from './NavTarget'
import type { AchievementCategory } from '@/types/portfolio'

interface HomePreviewsProps {
  data: PortfolioData
  sections: SectionSeed[]
  preview?: boolean
}

const SECTION_SPANS: Record<string, string> = {
  about: 'md:col-span-1 lg:col-span-3',
  skills: 'md:col-span-1 lg:col-span-3',
  projects: 'md:col-span-2 lg:col-span-4',
  experience: 'md:col-span-1 lg:col-span-2',
  education: 'md:col-span-1 lg:col-span-2',
  certifications: 'md:col-span-1 lg:col-span-2',
  achievements: 'md:col-span-1 lg:col-span-2',
  gallery: 'md:col-span-2 lg:col-span-4',
  resume: 'md:col-span-2 lg:col-span-2',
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
          'group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border/70 bg-card p-5 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-lift sm:p-6',
          hidden && 'border-dashed opacity-70',
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-[0.66rem] font-bold uppercase tracking-[0.16em] text-primary-ink">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 font-mono">
                {String(index).padStart(2, '0')}
              </span>
              <span aria-hidden="true" className="text-muted-foreground/50">
                ·
              </span>
              <span className="truncate">{t('section.index')}</span>
              {hidden ? (
                <span className="rounded-full border border-warning/40 bg-warning/10 px-2 py-0.5 text-[0.58rem] font-semibold tracking-[0.1em] text-warning">
                  Hidden
                </span>
              ) : null}
            </p>
            <h3 className="mt-2.5 font-display text-2xl font-extrabold leading-tight tracking-[-0.025em] text-foreground">
              {section.label}
            </h3>
          </div>
          <Link
            to={to}
            aria-label={`${t('home.openPage')}: ${section.label}`}
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border/70 bg-background text-foreground transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground"
          >
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-5 flex-1">{children}</div>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-border/70 pt-4">
          <span className="line-clamp-1 text-xs leading-relaxed text-muted-foreground">
            {descKey ? t(descKey) : ''}
          </span>
          <Link
            to={to}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full text-sm font-semibold text-primary-ink transition-colors hover:text-foreground"
          >
            {t('home.openPage')}
            <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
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
        <p className="font-display text-lg font-bold leading-snug tracking-[-0.01em] text-foreground">{heading}</p>
      ) : null}
      {bio ? <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">{bio}</p> : null}
      {preview && !about.is_published ? (
        <span className="w-fit rounded-full border border-warning/40 bg-warning/10 px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-warning">
          Draft
        </span>
      ) : null}
      {interests.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5 pt-1">
          {interests.map((interest, i) => (
            <li
              key={`${interest}-${i}`}
              className="rounded-full border border-border/70 bg-background px-2.5 py-1 text-xs font-medium text-foreground/85"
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
    <ul className="flex flex-wrap gap-2">
      {shown.map((skill) => (
        <li
          key={skill.id}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background px-3 py-1.5 text-xs font-semibold text-foreground/90',
            preview && !skill.is_visible && 'border-dashed opacity-70',
          )}
        >
          <DynamicIcon name={skill.icon || 'sparkles'} className="size-3.5 text-primary-ink" />
          {skill.name}
        </li>
      ))}
      {skills.length > shown.length ? (
        <li className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary-ink">
          +{skills.length - shown.length}
        </li>
      ) : null}
    </ul>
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
  const { t } = useI18n()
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
    <div className="grid gap-4 sm:grid-cols-2">
      {projects.map((project) => (
        <Link
          key={project.id}
          to={projectHref(project.slug)}
          className={cn(
            'group/tile flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-background transition-colors hover:border-primary/40',
            preview && !project.is_published && 'border-dashed',
          )}
        >
          <div className="relative aspect-[16/10] overflow-hidden bg-muted">
            {project.cover_image_url ? (
              <img
                src={project.cover_image_url}
                alt=""
                loading="lazy"
                decoding="async"
                className="size-full object-cover transition-transform duration-500 group-hover/tile:scale-[1.04]"
              />
            ) : (
              <div className="flex size-full items-center justify-center bg-gradient-to-br from-primary/15 via-muted to-sun/25">
                <FolderOpen className="size-7 text-primary-ink/70" aria-hidden="true" />
              </div>
            )}
            {project.is_featured ? (
              <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-background/95 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.1em] text-primary-ink backdrop-blur">
                <Star className="size-3 fill-primary text-primary" aria-hidden="true" />
                {t('projects.featured')}
              </span>
            ) : null}
            {preview && !project.is_published ? (
              <span className="absolute right-2.5 top-2.5 rounded-full border border-warning/40 bg-background/95 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.1em] text-warning backdrop-blur">
                Draft
              </span>
            ) : null}
          </div>
          <div className="flex flex-1 flex-col p-4">
            {project.category ? (
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-primary-ink">{project.category}</p>
            ) : null}
            <h4 className="mt-1 font-display text-lg font-bold leading-snug tracking-[-0.015em] text-foreground">
              {project.title}
            </h4>
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {project.short_description}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5 pt-1">
              {project.technologies.slice(0, 3).map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-border/70 bg-card px-2 py-0.5 font-mono text-[0.62rem] font-medium text-muted-foreground"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </Link>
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
    <ol className="relative grid gap-4">
      {items.map((item, i) => (
        <li key={item.id} className="relative pl-5">
          {i < items.length - 1 ? (
            <span aria-hidden="true" className="absolute left-[5px] top-4 h-[calc(100%+0.5rem)] w-px bg-border" />
          ) : null}
          <span aria-hidden="true" className="absolute left-0 top-1.5 size-[11px] rounded-full border-2 border-card bg-primary" />
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="line-clamp-1 text-sm font-semibold text-foreground">{item.position}</p>
              <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                {item.company_name} · {formatDateRange(item.start_date, item.is_current ? null : item.end_date, locale, t('date.present'))}
              </p>
            </div>
            {preview && !item.is_published ? (
              <span className="shrink-0 rounded-full border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-warning">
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
        .slice(0, 2),
    [data.education, preview],
  )
  if (items.length === 0) return null
  return (
    <ul className="grid gap-4">
      {items.map((item) => (
        <li key={item.id} className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-background text-primary-ink">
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
                <span className="shrink-0 rounded-full border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-warning">
                  Draft
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
              {[item.institution_name, formatDateRange(item.start_date, item.end_date, locale, t('date.present'))]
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
    <ul className="grid gap-3">
      {items.map((cert) => (
        <li
          key={cert.id}
          className={cn(
            'flex items-start gap-3 rounded-2xl border border-border/70 bg-background p-3',
            preview && !cert.is_published && 'border-dashed',
          )}
        >
          <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-card text-primary-ink">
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
            <span className="shrink-0 rounded-full border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-warning">
              Draft
            </span>
          ) : cert.is_featured ? (
            <Star className="mt-1 size-3.5 shrink-0 fill-primary text-primary" aria-label={t('certifications.featured')} />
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
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sun/30 text-foreground">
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
            <span className="shrink-0 rounded-full border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-warning">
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
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {images.map((image) => (
        <div
          key={image.id}
          className={cn(
            'relative aspect-[4/3] overflow-hidden rounded-2xl border border-border/70 bg-muted',
            preview && !image.is_visible && 'border-dashed opacity-70',
          )}
        >
          <img
            src={image.image_url}
            alt={image.title || image.caption || 'Gallery photo'}
            loading="lazy"
            decoding="async"
            className="size-full object-cover transition-transform duration-500 hover:scale-105"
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
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary-ink">
          <FileText className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{t('home.resumeTitle')}</p>
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {t('home.resumeBody')}
          </p>
          {resume ? (
            <p className="mt-1 break-words text-xs text-muted-foreground">
              PDF · {formatBytes(resume.file_size)}
              {updated ? ` · ${t('resume.updated')} ${updated}` : ''}
            </p>
          ) : null}
          {preview && resume && !resume.is_active ? (
            <span className="mt-1 inline-flex rounded-full border border-warning/40 bg-warning/10 px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-warning">
              Not active
            </span>
          ) : null}
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-2">
        <DownloadCvButton
          data={data}
          preview={preview}
          size="sm"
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
  const projectHref = (slug: string) =>
    preview ? `/admin/preview/projects/${slug}` : `/projects/${slug}`

  const previewSections = sections.filter((section) => section.section_key !== 'contact')
  const hasContact = sections.some((section) => section.section_key === 'contact')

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
    <Reveal className={cn(previewSections.length > 0 && 'mt-12')}>
      <div className="relative overflow-hidden rounded-[2rem] bg-surface-ink px-6 py-10 text-surface-ink-foreground shadow-lift sm:px-10 sm:py-12 lg:px-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full bg-primary/30 blur-3xl"
        />
        <svg
          viewBox="0 0 420 420"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 size-64 text-sun/30 sm:size-80"
        >
          <path
            d="M299 46C356 74 394 133 396 201C398 281 342 356 259 382C181 406 96 381 52 316C11 256 10 173 48 111C88 46 167 18 244 29C271 33 288 38 299 46"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.2em] text-sun">
              <span className="h-1 w-7 rounded-full bg-sun" aria-hidden="true" />
              {t('home.contactEyebrow')}
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] sm:text-4xl">
              {t('home.contactTitle')}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-surface-ink-muted sm:text-base">
              {t('home.contactBody')}
            </p>
          </div>
          <NavTarget
            href="/contact"
            preview={preview}
            className={cn(
              buttonVariants({ size: 'lg' }),
              'h-12 w-fit shrink-0 bg-sun text-solid shadow-none hover:bg-sun/90',
            )}
          >
            {t('home.contactCta')}
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </NavTarget>
        </div>
      </div>
    </Reveal>
  ) : null

  return (
    <section id="explore" className="section-pad relative scroll-mt-24">
      <div className="container-page">
        {previewSections.length > 0 ? (
          <>
            <Reveal>
              <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-10">
                <div className="max-w-2xl">
                  <p className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.2em] text-primary-ink">
                    <span className="h-1 w-7 rounded-full bg-sun" aria-hidden="true" />
                    {t('home.exploreEyebrow')}
                  </p>
                  <h2 className="mt-4 font-display text-[clamp(2rem,4.2vw,3.1rem)] font-extrabold leading-[1.06] tracking-[-0.035em] text-foreground">
                    {t('home.exploreTitle')}
                  </h2>
                </div>
                <p className="max-w-sm text-sm leading-relaxed text-muted-foreground md:pb-1 md:text-right">
                  {t('home.exploreBody')}
                </p>
              </div>
            </Reveal>

            <div className="grid gap-5 md:grid-cols-2 lg:grid-flow-dense lg:grid-cols-6">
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
