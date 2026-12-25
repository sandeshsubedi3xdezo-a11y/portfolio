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
}

function ProjectCover({ project }: { project: Project }) {
  const [failed, setFailed] = useState(false)
  const showImage = project.cover_image_url && !failed

  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-muted">
      {showImage ? (
        <img
          src={project.cover_image_url!}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-3 px-6 text-center">
          <FolderOpen className="size-8 text-primary-ink/70" aria-hidden="true" />
          <span className="font-display text-2xl font-bold leading-tight text-foreground/80">
            {project.title}
          </span>
        </div>
      )}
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
          <div className="-mt-2 mb-9 flex flex-wrap gap-x-6 gap-y-1 border-b border-border">
            <button
              type="button"
              onClick={() => setActive('all')}
              aria-pressed={current === 'all'}
              className={cn(
                '-mb-px border-b-2 px-0.5 pb-2.5 pt-1 text-sm font-semibold transition-colors',
                current === 'all'
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {t('projects.all')}
              <span className="ml-1.5 font-mono text-[0.68rem] opacity-60">{items.length}</span>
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
                    '-mb-px border-b-2 px-0.5 pb-2.5 pt-1 text-sm font-semibold transition-colors',
                    current === category
                      ? 'border-primary text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground',
                  )}
                >
                  {category}
                  <span className="ml-1.5 font-mono text-[0.68rem] opacity-60">{count}</span>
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
                'group relative flex h-full flex-col overflow-hidden border border-border bg-card transition-colors duration-200 hover:border-foreground/35',
                preview && !project.is_published && 'border-dashed',
              )}
            >
              <ProjectCover project={project} />

              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[0.66rem] uppercase tracking-[0.12em] text-muted-foreground">
                  <span className="inline-flex items-center gap-2">
                    {project.category ? <span className="text-primary-ink">{project.category}</span> : null}
                    {project.is_featured ? (
                      <span className="inline-flex items-center gap-1 border-l border-border pl-2 text-foreground/70">
                        <Star className="size-3 fill-primary text-primary" aria-hidden="true" />
                        {t('projects.featured')}
                      </span>
                    ) : null}
                    {preview && !project.is_published ? (
                      <span className="border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-warning">Draft</span>
                    ) : null}
                  </span>
                  {project.completion_date ? (
                    <span>{formatDate(project.completion_date, locale, { year: 'numeric' })}</span>
                  ) : null}
                </div>

                <h3 className="mt-3 font-display text-[1.65rem] font-bold leading-[1.1] tracking-[-0.02em] text-foreground">
                  <Link
                    to={projectHref(project.slug)}
                    className="outline-none after:absolute after:inset-0 after:z-[1] focus-visible:after:ring-2 focus-visible:after:ring-ring/70"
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
                        className="border border-border bg-background px-2 py-0.5 font-mono text-[0.66rem] font-medium text-muted-foreground"
                      >
                        {tech}
                      </span>
                    ))}
                    {project.technologies.length > 4 ? (
                      <span className="px-1 py-0.5 font-mono text-[0.66rem] font-medium text-muted-foreground">
                        +{project.technologies.length - 4}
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
                          className="flex size-9 items-center justify-center border border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary-ink"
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
                          className="flex size-9 items-center justify-center border border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary-ink"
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
