import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ExternalLink, FolderOpen, Star } from 'lucide-react'
import { BrandGlyph } from '@/lib/icons'
import { useI18n } from '@/i18n/I18nProvider'
import { cn, formatDate, isSafeHttpUrl } from '@/lib/utils'
import { Reveal } from '@/components/shared/States'
import type { Project } from '@/types/portfolio'
import { SectionShell } from './SectionShell'

interface ProjectsSectionProps {
  projects: Project[]
  index: number
  label: string
  projectHref: (slug: string) => string
  preview?: boolean
  bare?: boolean
}

function ProjectCover({ project, wide = false }: { project: Project; wide?: boolean }) {
  const [failed, setFailed] = useState(false)
  const showImage = project.cover_image_url && !failed

  return (
    <div
      className={cn(
        'relative w-full overflow-hidden border-b border-border bg-muted',
        wide ? 'aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[21rem] lg:border-b-0 lg:border-r' : 'aspect-[16/10]',
      )}
    >
      {showImage ? (
        <img
          src={project.cover_image_url!}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-primary/10 via-muted to-accent px-6 text-center">
          <FolderOpen className="size-8 text-primary-ink/70" aria-hidden="true" />
          <span className="font-display text-2xl font-normal leading-tight text-foreground/80">
            {project.title}
          </span>
        </div>
      )}
    </div>
  )
}

export function ProjectsSection({
  projects,
  index,
  label,
  projectHref,
  preview = false,
  bare = false,
}: ProjectsSectionProps) {
  const { t, locale } = useI18n()
  const items = useMemo(
    () =>
      projects
        .filter((project) => preview || project.is_published)
        .sort(
          (a, b) =>
            Number(b.is_featured) - Number(a.is_featured) || a.display_order - b.display_order,
        ),
    [projects, preview],
  )
  const categories = useMemo(() => {
    const list: string[] = []
    for (const project of items) {
      const cat = project.category.trim()
      if (cat && !list.includes(cat)) list.push(cat)
    }
    return list
  }, [items])
  const [active, setActive] = useState('all')
  const current = categories.includes(active) || active === 'all' ? active : 'all'
  const filtered = current === 'all' ? items : items.filter((p) => p.category.trim() === current)

  if (items.length === 0) return null

  const tabClass = (selected: boolean) =>
    cn(
      'inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors',
      selected
        ? 'border-primary bg-primary text-primary-foreground'
        : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
    )

  return (
    <SectionShell
      id="projects"
      index={index}
      label={label}
      description={t('section.projects')}
      bare={bare}
    >
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="eyebrow">
          {t('projects.showcaseEyebrow')} <span className="text-muted-foreground">· {t('projects.featuredWork')}</span>
        </p>
        {categories.length > 1 ? (
          <Reveal>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActive('all')}
                aria-pressed={current === 'all'}
                className={tabClass(current === 'all')}
              >
                {t('projects.all')}
                <span className="font-mono text-[0.68rem] opacity-70">{items.length}</span>
              </button>
              {categories.map((category) => {
                const count = items.filter((p) => p.category.trim() === category).length
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setActive(category)}
                    aria-pressed={current === category}
                    className={tabClass(current === category)}
                  >
                    {category}
                    <span className="font-mono text-[0.68rem] opacity-70">{count}</span>
                  </button>
                )
              })}
            </div>
          </Reveal>
        ) : null}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {filtered.map((project, i) => {
          const wide = Boolean(project.is_featured && filtered.length > 1)
          return (
            <Reveal key={project.id} delay={Math.min(i * 70, 280)} className={cn('h-full', wide && 'md:col-span-2')}>
              <article
                className={cn(
                  'group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors duration-300 hover:border-primary/45',
                  wide && 'md:col-span-2 lg:grid lg:grid-cols-2',
                  preview && !project.is_published && 'border-dashed',
                )}
              >
                <ProjectCover project={project} wide={wide} />

                <div className="flex flex-1 flex-col p-5 sm:p-6 lg:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[0.64rem] uppercase tracking-[0.12em] text-muted-foreground">
                    <span className="inline-flex flex-wrap items-center gap-2">
                      {project.category ? (
                        <span className="rounded-md border border-primary/20 bg-primary/8 px-2.5 py-0.5 font-semibold tracking-[0.08em] text-primary-ink">
                          {project.category}
                        </span>
                      ) : null}
                      {project.is_featured ? (
                        <span className="inline-flex items-center gap-1 font-medium text-foreground/70">
                          <Star className="size-3 fill-primary text-primary" aria-hidden="true" />
                          {t('projects.featured')}
                        </span>
                      ) : null}
                      {preview && !project.is_published ? (
                        <span className="rounded-md border border-warning/40 bg-warning/10 px-2 py-0.5 text-warning">Draft</span>
                      ) : null}
                    </span>
                    {project.completion_date ? (
                      <span className="font-mono">{formatDate(project.completion_date, locale, { year: 'numeric' })}</span>
                    ) : null}
                  </div>

                  <h3
                    className={cn(
                      'mt-3 font-display font-normal leading-[1.02] tracking-[-0.015em] text-foreground',
                      wide ? 'text-[clamp(2rem,3.4vw,2.7rem)]' : 'text-[1.8rem]',
                    )}
                  >
                    <Link
                      to={projectHref(project.slug)}
                      className="outline-none after:absolute after:inset-0 after:z-[1] focus-visible:after:ring-2 focus-visible:after:ring-ring/70"
                      aria-label={`${t('projects.view')}: ${project.title}`}
                    >
                      {project.title}
                    </Link>
                  </h3>

                  <p className={cn('mt-3 leading-relaxed text-muted-foreground', wide ? 'text-[0.98rem]' : 'line-clamp-3 text-[0.94rem]')}>
                    {project.short_description}
                  </p>

                  {project.technologies.length > 0 ? (
                    <div className="mt-5 flex flex-wrap gap-1.5">
                      {project.technologies.slice(0, wide ? 6 : 4).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[0.64rem] font-medium text-muted-foreground"
                        >
                          {tech}
                        </span>
                      ))}
                      {project.technologies.length > (wide ? 6 : 4) ? (
                        <span className="px-1 py-0.5 font-mono text-[0.64rem] font-medium text-muted-foreground">
                          +{project.technologies.length - (wide ? 6 : 4)}
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="mt-auto pt-6">
                    <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-ink">
                        {t('projects.caseStudy')}
                        <ArrowUpRight className="size-4" aria-hidden="true" />
                      </span>
                      <div className="relative z-10 flex items-center gap-1.5">
                        {isSafeHttpUrl(project.github_url) ? (
                          <a
                            href={project.github_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${project.title} — ${t('projects.source')}`}
                            title={t('projects.source')}
                            className="flex size-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary-ink"
                          >
                            <BrandGlyph name="github" className="size-4" />
                          </a>
                        ) : null}
                        {isSafeHttpUrl(project.live_url) ? (
                          <a
                            href={project.live_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${project.title} — ${t('projects.demo')}`}
                            title={t('projects.demo')}
                            className="flex size-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary-ink"
                          >
                            <ExternalLink className="size-4" aria-hidden="true" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </Reveal>
          )
        })}
      </div>
    </SectionShell>
  )
}
