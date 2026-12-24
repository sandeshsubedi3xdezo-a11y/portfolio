import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ExternalLink, FolderOpen, Sparkles, Star } from 'lucide-react'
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
}

function ProjectCover({ project }: { project: Project }) {
  const { t } = useI18n()
  const [failed, setFailed] = useState(false)
  const showImage = project.cover_image_url && !failed
  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
      {showImage ? (
        <img
          src={project.cover_image_url!}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.045]"
        />
      ) : (
        <div className="flex size-full items-center justify-center bg-[radial-gradient(circle_at_25%_20%,color-mix(in_oklab,var(--primary)_42%,#101511),#0d120f_75%)]">
          <div className="dot-pattern absolute inset-0 opacity-20" aria-hidden="true" />
          <div className="relative flex flex-col items-center gap-3 text-white/80">
            <FolderOpen className="size-9" aria-hidden="true" />
            <span className="font-display text-2xl font-medium">{project.title}</span>
          </div>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/5 opacity-80 transition-opacity duration-300 group-hover:opacity-95" />

      <div className="absolute left-4 top-4 flex flex-wrap gap-2">
        {project.is_featured ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/35 px-2.5 py-1 text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
            <Star className="size-3 fill-[#f0b35c] text-[#f0b35c]" aria-hidden="true" />
            {t('projects.featured')}
          </span>
        ) : null}
        {project.category ? (
          <span className="inline-flex items-center rounded-full border border-white/20 bg-black/35 px-2.5 py-1 text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
            {project.category}
          </span>
        ) : null}
      </div>

      <span className="absolute bottom-4 right-4 flex size-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-all duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
        <ArrowUpRight className="size-4" aria-hidden="true" />
      </span>
    </div>
  )
}

export function ProjectsSection({ projects, index, label, projectHref, preview = false }: ProjectsSectionProps) {
  const { t, locale } = useI18n()
  const items = useMemo(
    () =>
      projects
        .filter((project) => preview || project.is_published)
        .sort((a, b) => a.display_order - b.display_order),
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

  return (
    <SectionShell id="projects" index={index} label={label} description={t('section.projects')}>
      {categories.length > 1 ? (
        <Reveal>
          <div className="mb-8 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActive('all')}
              aria-pressed={current === 'all'}
              className={cn(
                'rounded-full border px-4 py-2 text-sm font-semibold transition-all',
                current === 'all'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card/60 text-muted-foreground hover:border-primary/35 hover:text-foreground',
              )}
            >
              {t('projects.all')}
              <span className="ml-2 font-mono text-[0.68rem] opacity-70">{items.length}</span>
            </button>
            {categories.map((category) => {
              const count = items.filter((p) => p.category.trim() === category).length
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActive(category)}
                  aria-pressed={current === category}
                  className={cn(
                    'rounded-full border px-4 py-2 text-sm font-semibold transition-all',
                    current === category
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card/60 text-muted-foreground hover:border-primary/35 hover:text-foreground',
                  )}
                >
                  {category}
                  <span className="ml-2 font-mono text-[0.68rem] opacity-70">{count}</span>
                </button>
              )
            })}
          </div>
        </Reveal>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        {filtered.map((project, i) => (
          <Reveal key={project.id} delay={Math.min(i * 70, 280)} className="h-full">
            <article
              className={cn(
                'group relative flex h-full flex-col overflow-hidden rounded-[1.6rem] border border-border bg-card/75 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-lift',
                preview && !project.is_published && 'border-dashed',
              )}
            >
              <ProjectCover project={project} />
              {preview && !project.is_published ? (
                <span className="absolute right-4 top-4 rounded-full border border-warning/40 bg-warning/15 px-2.5 py-1 text-[0.66rem] font-semibold uppercase tracking-wider text-warning backdrop-blur">
                  Draft
                </span>
              ) : null}
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 font-mono text-[0.68rem] uppercase tracking-[0.13em] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="size-3.5 text-primary-ink" aria-hidden="true" />
                    {project.category}
                  </span>
                  {project.completion_date ? (
                    <span>{formatDate(project.completion_date, locale, { year: 'numeric' })}</span>
                  ) : null}
                </div>

                <h3 className="mt-3 font-display text-[1.7rem] font-semibold leading-[1.08] tracking-[-0.025em] text-foreground">
                  <Link
                    to={projectHref(project.slug)}
                    className="outline-none after:absolute after:inset-0 after:z-[1] after:rounded-[1.6rem] focus-visible:after:ring-2 focus-visible:after:ring-ring/70"
                    aria-label={`${t('projects.view')}: ${project.title}`}
                  >
                    {project.title}
                  </Link>
                </h3>

                <p className="mt-3 line-clamp-3 text-[0.94rem] leading-relaxed text-muted-foreground">
                  {project.short_description}
                </p>

                {project.technologies.length > 0 ? (
                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {project.technologies.slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-lg bg-muted px-2 py-1 font-mono text-[0.68rem] font-medium text-muted-foreground"
                      >
                        {tech}
                      </span>
                    ))}
                    {project.technologies.length > 4 ? (
                      <span className="rounded-lg px-2 py-1 font-mono text-[0.68rem] font-medium text-muted-foreground">
                        +{project.technologies.length - 4}
                      </span>
                    ) : null}
                  </div>
                ) : null}

                <div className="mt-auto pt-6">
                  <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-5">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-ink">
                      {t('projects.caseStudy')}
                      <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                    <div className="relative z-10 flex items-center gap-1.5">
                      {isSafeHttpUrl(project.github_url) ? (
                        <a
                          href={project.github_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${project.title} — ${t('projects.source')}`}
                          title={t('projects.source')}
                          className="flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary-ink"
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
                          className="flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary-ink"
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
        ))}
      </div>
    </SectionShell>
  )
}
