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
import type { AchievementCategory, PortfolioData } from '@/types/portfolio'
import {
  isSectionPageKey,
  previewHref,
  SECTION_DESCRIPTION_KEYS,
  sectionPagePath,
  type SectionSeed,
} from '../sections'
import { NavTarget } from './NavTarget'
import { DownloadCvButton } from './DownloadCvButton'

interface HomePreviewsProps {
  data: PortfolioData
  sections: SectionSeed[]
  preview?: boolean
}

const SECTION_SPANS: Record<string, string> = {
  projects: 'lg:col-span-12',
  gallery: 'lg:col-span-12',
  resume: 'lg:col-span-12',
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
      className={cn('h-full', SECTION_SPANS[section.section_key] ?? 'lg:col-span-6')}
      delay={Math.min(index * 40, 200)}
    >
      <article
        className={cn(
          'group relative flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-colors duration-200 hover:border-primary/40 sm:p-6',
          hidden && 'border-dashed opacity-70',
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 font-mono text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-primary-ink">
              <span>{String(index).padStart(2, '0')}</span>
              <span aria-hidden="true" className="h-px w-5 bg-border" />
              <span className="font-sans text-muted-foreground">{t('section.index')}</span>
              {hidden ? (
                <span className="rounded-md border border-warning/40 bg-warning/10 px-2 py-0.5 font-sans text-[0.56rem] font-semibold tracking-[0.1em] text-warning">
                  Hidden
                </span>
              ) : null}
            </p>
            <h3 className="mt-3 font-display text-[1.75rem] font-normal leading-[1.05] tracking-[-0.015em] text-foreground">
              {section.label}
            </h3>
          </div>
          <Link
            to={to}
            aria-label={`${t('home.openPage')}: ${section.label}`}
            className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground"
          >
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-5 flex-1">{children}</div>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-4">
          <span className="line-clamp-1 text-xs leading-relaxed text-muted-foreground">
            {descKey ? t(descKey) : ''}
          </span>
          <Link
            to={to}
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary-ink transition-colors hover:text-foreground"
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
        <p className="font-display text-xl font-normal leading-snug tracking-[-0.01em] text-foreground">{heading}</p>
      ) : null}
      {bio ? <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">{bio}</p> : null}
      {preview && !about.is_published ? (
        <span className="w-fit rounded-md border border-warning/40 bg-warning/10 px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-warning">
          Draft
        </span>
      ) : null}
      {interests.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5 pt-1">
          {interests.map((interest, i) => (
            <li
              key={`${interest}-${i}`}
              className="rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground/85"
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
            'inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground/90',
            preview && !skill.is_visible && 'border-dashed opacity-70',
          )}
        >
          <DynamicIcon name={skill.icon || 'sparkles'} className="size-3.5 text-primary-ink" />
          {skill.name}
        </li>
      ))}
      {skills.length > shown.length ? (
        <li className="inline-flex items-center rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary-ink">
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
        .slice(0, 3),
    [data.projects, preview],
  )
  if (projects.length === 0) return null

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <Link
          key={project.id}
          to={projectHref(project.slug)}
          className={cn(
            'group/tile flex flex-col overflow-hidden rounded-xl border border-border bg-background transition-colors hover:border-primary/45',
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
              <div className="flex size-full items-center justify-center bg-gradient-to-br from-primary/12 via-muted to-accent">
                <FolderOpen className="size-7 text-primary-ink/70" aria-hidden="true" />
              </div>
            )}
            {project.is_featured ? (
              <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-background/95 px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.1em] text-primary-ink backdrop-blur">
                <Star className="size-3 fill-primary text-primary" aria-hidden="true" />
                {t('projects.featured')}
              </span>
            ) : null}
            {preview && !project.is_published ? (
              <span className="absolute right-2.5 top-2.5 rounded-md border border-warning/40 bg-background/95 px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.1em] text-warning backdrop-blur">
                Draft
              </span>
            ) : null}
          </div>
          <div className="flex flex-1 flex-col p-4">
            {project.category ? (
              <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-primary-ink">{project.category}</p>
            ) : null}
            <h4 className="mt-1.5 font-display text-xl font-normal leading-snug tracking-[-0.01em] text-foreground">
              {project.title}
            </h4>
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {project.short_description}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5 pt-1">
              {project.technologies.slice(0, 3).map((tech) => (
                <span
                  key={tech}
                  className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[0.6rem] font-medium text-muted-foreground"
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
            <span aria-hidden="true" className="absolute left-[3px] top-3 h-[calc(100%+0.5rem)] w-px bg-border" />
          ) : null}
          <span aria-hidden="true" className="absolute left-0 top-1.5 size-[7px] rounded-full bg-primary" />
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="line-clamp-1 text-sm font-semibold text-foreground">{item.position}</p>
              <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                {item.company_name} · {formatDateRange(item.start_date, item.is_current ? null : item.end_date, locale, t('date.present'))}
              </p>
            </div>
            {preview && !item.is_published ? (
              <span className="shrink-0 rounded-md border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-warning">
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
          <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-background text-primary-ink">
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
                <span className="shrink-0 rounded-md border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-warning">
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
            'flex items-start gap-3 rounded-lg border border-border bg-background p-3',
            preview && !cert.is_published && 'border-dashed',
          )}
        >
          <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-card text-primary-ink">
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
            <span className="shrink-0 rounded-md border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-warning">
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
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-primary-ink">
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
            <span className="shrink-0 rounded-md border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-warning">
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
            'relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-muted',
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
  const resume = data.resume
  const hasUploaded = Boolean(resume && (preview || resume.is_active))
  const updated = resume
    ? formatDate(resume.updated_at ?? resume.created_at, locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : ''

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl">
        <p className="font-display text-2xl font-normal leading-tight tracking-[-0.01em] text-foreground">
          {t('home.resumeTitle')}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t('home.resumeBody')}</p>
        {hasUploaded && resume ? (
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <FileText className="size-3.5 text-primary-ink" aria-hidden="true" />
            <span className="font-medium text-foreground">{resume.file_name}</span>
            <span>· PDF · {formatBytes(resume.file_size)}</span>
            {updated ? <span>· {t('resume.updated')} {updated}</span> : null}
            {preview && !resume.is_active ? (
              <span className="rounded-md border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-warning">
                Not active
              </span>
            ) : null}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <DownloadCvButton data={data} preview={preview} size="lg" className="h-11 px-5" />
        {hasUploaded && resume ? (
          <a
            href={resume.download_url}
            download={resume.file_name}
            className={cn(buttonVariants({ size: 'lg', variant: 'secondary' }), 'h-11 px-5')}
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
    <Reveal className={cn(previewSections.length > 0 && 'mt-14')}>
      <div className="relative overflow-hidden rounded-2xl bg-surface-ink px-6 py-10 text-surface-ink-foreground sm:px-10 sm:py-12 lg:px-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-primary/25 blur-3xl"
        />
        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[0.66rem] font-semibold uppercase tracking-[0.18em] text-surface-ink-accent">
              {t('home.contactEyebrow')}
            </p>
            <h2 className="mt-3 font-display text-[clamp(2rem,4.2vw,3rem)] font-normal leading-[1.05] tracking-[-0.015em]">
              {t('home.contactTitle')}
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-surface-ink-muted sm:text-base">
              {t('home.contactBody')}
            </p>
          </div>
          <NavTarget
            href="/contact"
            preview={preview}
            className={cn(
              buttonVariants({ size: 'lg' }),
              'h-12 w-fit shrink-0 bg-surface-ink-foreground text-surface-ink shadow-none hover:bg-surface-ink-foreground/90',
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
    <section id="explore" className="section-pad relative scroll-mt-24 border-t border-border">
      <div className="container-page">
        {previewSections.length > 0 ? (
          <>
            <Reveal>
              <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-10">
                <div className="max-w-2xl">
                  <p className="eyebrow">{t('home.exploreEyebrow')}</p>
                  <h2 className="mt-4 font-display text-[clamp(2.2rem,4.5vw,3.4rem)] font-normal leading-[1.02] tracking-[-0.02em] text-foreground">
                    {t('home.exploreTitle')}
                  </h2>
                </div>
                <p className="max-w-sm text-sm leading-relaxed text-muted-foreground md:pb-1 md:text-right">
                  {t('home.exploreBody')}
                </p>
              </div>
            </Reveal>

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-12">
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
