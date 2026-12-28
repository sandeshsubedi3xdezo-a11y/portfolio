import { useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Calendar, ExternalLink, FolderOpen, Star } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { useSeo } from '@/hooks/useSeo'
import { env } from '@/lib/env'
import { BrandGlyph } from '@/lib/icons'
import { formatDate, isSafeHttpUrl } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ErrorState, FullPageLoader, Reveal } from '@/components/shared/States'
import { Lightbox, type LightboxImage } from '@/components/shared/Lightbox'
import { usePortfolio, useProject } from '@/features/portfolio/hooks'
import { useSiteAppearance } from '@/features/portfolio/useAppearance'
import {
  isSectionAvailable,
  resolveRenderedSections,
  resolveSectionAnchors,
} from '@/features/portfolio/sections'
import { PortfolioShell } from '@/features/portfolio/components/PortfolioShell'
import { ComingSoon } from '@/features/portfolio/components/ComingSoon'
import { RichText } from '@/features/portfolio/components/RichText'

export default function ProjectDetailPage({ preview = false }: { preview?: boolean }) {
  const { slug } = useParams<{ slug: string }>()
  const { t, locale } = useI18n()
  const projectQuery = useProject(slug, preview)
  const portfolioQuery = usePortfolio(preview)

  const project = projectQuery.data ?? null
  const portfolio = portfolioQuery.data ?? null
  const settings = portfolio?.settings ?? null
  const profile = portfolio?.profile ?? null
  const navigation = portfolio?.navigation_items ?? []
  const socials = portfolio?.social_links ?? []
  const sectionAnchors = useMemo(() => resolveSectionAnchors(portfolio, preview), [portfolio, preview])
  const projectsAvailable = useMemo(
    () => (portfolio ? isSectionAvailable(portfolio, 'projects', preview) : false),
    [portfolio, preview],
  )
  const projectsSectionHidden = useMemo(() => {
    if (!portfolio || !preview) return false
    const seed = resolveRenderedSections(portfolio, true).find((item) => item.section_key === 'projects')
    return seed ? !seed.is_visible : false
  }, [portfolio, preview])

  useSiteAppearance(settings)

  const siteName = settings?.site_name?.trim() || profile?.full_name?.trim() || 'Portfolio'
  const baseUrl = env.siteUrl.replace(/\/+$/, '')
  const backTo = preview ? '/admin/preview/projects' : '/projects'
  const viewable = Boolean(project && profile && projectsAvailable)

  const jsonLd = useMemo(() => {
    if (!project || preview) return null
    return {
      '@context': 'https://schema.org',
      '@type': 'CreativeWork',
      name: project.title,
      description: project.short_description,
      url: `${baseUrl}/projects/${project.slug}`,
      ...(project.cover_image_url ? { image: project.cover_image_url } : {}),
      ...(project.completion_date ? { dateCreated: project.completion_date } : {}),
      ...(project.technologies.length > 0 ? { keywords: project.technologies.join(', ') } : {}),
      ...(profile?.full_name ? { author: { '@type': 'Person', name: profile.full_name } } : {}),
    }
  }, [baseUrl, preview, profile, project])

  useSeo({
    title: project ? `${project.title} · ${siteName}` : `${t('projects.notFound')} · ${siteName}`,
    description: project?.short_description || '',
    image: project?.cover_image_url ?? settings?.og_image_url ?? null,
    path: project ? `/projects/${project.slug}` : '/projects',
    type: 'article',
    noindex: preview || !viewable,
    jsonLd: viewable ? jsonLd : null,
  })

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null)

  const galleryImages = useMemo<LightboxImage[]>(
    () =>
      (project?.images ?? []).map((image) => ({
        id: image.id,
        url: image.image_url,
        title: image.caption || project?.title || 'Screenshot',
        caption: image.caption ? project?.title : undefined,
      })),
    [project?.images, project?.title],
  )

  if (projectQuery.isLoading || portfolioQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <FullPageLoader label={t('common.loading')} />
      </div>
    )
  }

  if (portfolioQuery.isError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-5">
        <ErrorState
          title={t('common.errorTitle')}
          description={t('common.errorBody')}
          onRetry={() => void portfolioQuery.refetch()}
          retryLabel={t('common.retry')}
        />
      </div>
    )
  }

  if (!profile) {
    if (preview) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background px-5">
          <ErrorState
            title="No profile record found"
            description="Run the Supabase migrations (including the seed defaults) or open Hero in the dashboard to create your profile."
          />
        </div>
      )
    }
    return <ComingSoon settings={settings} />
  }

  const shell = (children: ReactNode) => (
    <PortfolioShell
      settings={settings}
      profile={profile}
      navigation={navigation}
      anchors={sectionAnchors}
      socials={socials}
      data={portfolio}
      preview={preview}
    >
      {children}
    </PortfolioShell>
  )

  if (projectQuery.isError) {
    return shell(
      <div className="flex min-h-[70vh] items-center justify-center px-5 py-28">
        <ErrorState
          title={t('common.errorTitle')}
          description={t('common.errorBody')}
          onRetry={() => void projectQuery.refetch()}
          retryLabel={t('common.retry')}
        />
      </div>,
    )
  }

  if (!project || !projectsAvailable) {
    return shell(
      <div className="container-page flex min-h-[70vh] flex-col items-center justify-center py-28 text-center">
        <span className="rounded-full bg-primary/10 px-3.5 py-1.5 font-mono text-[0.68rem] font-bold uppercase tracking-[0.16em] text-primary-ink">
          404 · Project
        </span>
        <h1 className="mt-5 font-display text-[clamp(2.4rem,5.5vw,3.8rem)] font-extrabold leading-[1.04] tracking-[-0.035em] text-foreground">
          {t('projects.notFound')}
        </h1>
        <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">
          {t('projects.notFoundBody')}
        </p>
        <Button asChild size="lg" className="mt-8">
          <Link to={backTo}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t('projects.back')}
          </Link>
        </Button>
      </div>,
    )
  }

  const images = project.images ?? []
  const showCover = Boolean(project.cover_image_url && failedCoverUrl !== project.cover_image_url)
  const hasGithub = isSafeHttpUrl(project.github_url)
  const hasLive = isSafeHttpUrl(project.live_url)
  const completion = project.completion_date
    ? formatDate(project.completion_date, locale, { year: 'numeric', month: 'long' })
    : ''

  return shell(
    <>
    <article>
      <header className="relative overflow-hidden border-b border-border pb-12 pt-28 sm:pb-16 sm:pt-32">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="hero-wash absolute inset-0" />
          <div className="hero-grid-lines absolute inset-0 opacity-45" />
        </div>

        <div className="container-page">
          <Link
            to={backTo}
            className="inline-flex items-center gap-2 rounded-full text-sm font-semibold text-muted-foreground transition-colors hover:text-primary-ink"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t('projects.back')}
          </Link>

          <div className="mt-8 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2">
              {project.category ? (
                <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-primary-ink">
                  {project.category}
                </span>
              ) : null}
              {project.is_featured ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  <Star className="size-3 fill-primary text-primary" aria-hidden="true" />
                  {t('projects.featured')}
                </span>
              ) : null}
              {preview && !project.is_published ? (
                <span className="rounded-full border border-warning/40 bg-warning/10 px-3 py-1 text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-warning">
                  Draft — not public
                </span>
              ) : null}
              {projectsSectionHidden ? (
                <span className="rounded-full border border-warning/40 bg-warning/10 px-3 py-1 text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-warning">
                  Hidden section — visitors will not see this
                </span>
              ) : null}
            </div>

            <h1 className="mt-5 font-display text-[clamp(2.5rem,6.2vw,4.5rem)] font-extrabold leading-[1.02] tracking-[-0.04em] text-foreground">
              {project.title}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
              {project.short_description}
            </p>

            {hasGithub || hasLive ? (
              <div className="mt-7 flex flex-wrap gap-3">
                {hasLive ? (
                  <Button asChild size="lg">
                    <a href={project.live_url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="size-4" aria-hidden="true" />
                      {t('projects.demo')}
                    </a>
                  </Button>
                ) : null}
                {hasGithub ? (
                  <Button asChild size="lg" variant={hasLive ? 'secondary' : 'default'}>
                    <a href={project.github_url} target="_blank" rel="noopener noreferrer">
                      <BrandGlyph name="github" className="size-4" />
                      {t('projects.source')}
                    </a>
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="container-page mt-10 sm:mt-12">
          <div className="overflow-hidden rounded-[2rem] border border-border/70 bg-card p-2.5 shadow-lift sm:p-3">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[1.6rem] bg-muted">
              {showCover ? (
                <img
                  src={project.cover_image_url!}
                  alt={`${project.title} cover`}
                  className="size-full object-cover"
                  decoding="async"
                  onError={() => setFailedCoverUrl(project.cover_image_url)}
                />
              ) : (
                <div className="flex size-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-primary/10 via-muted to-sun/25 px-6 text-center">
                  <FolderOpen className="size-10 text-primary-ink/70" aria-hidden="true" />
                  <span className="font-display text-3xl font-bold text-foreground/80 sm:text-4xl">
                    {project.title}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="section-pad">
        <div className="container-page grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-8">
            <div className="flex items-center gap-3">
              <span className="h-1 w-7 rounded-full bg-sun" aria-hidden="true" />
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary-ink">
                {t('projects.overview')}
              </p>
            </div>
            <RichText text={project.detailed_description} className="mt-5 text-[0.98rem] sm:text-base" />

            {images.length > 0 ? (
              <section className="mt-14" aria-labelledby="project-gallery-heading">
                <div className="mb-6 flex items-end justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="h-1 w-7 rounded-full bg-sun" aria-hidden="true" />
                      <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary-ink">
                        {t('projects.gallery')}
                      </span>
                    </div>
                    <h2
                      id="project-gallery-heading"
                      className="mt-2.5 font-display text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl"
                    >
                      {project.title}
                    </h2>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">
                    {String(images.length).padStart(2, '0')}
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {images.map((image, index) => (
                    <Reveal key={image.id} delay={Math.min(index * 60, 240)}>
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(index)}
                        aria-label={`${t('gallery.open')}: ${image.caption || project.title}`}
                        className="group block w-full overflow-hidden rounded-2xl border border-border/70 bg-card text-left shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                      >
                        <img
                          src={image.image_url}
                          alt={image.caption || `${project.title} screenshot ${index + 1}`}
                          loading="lazy"
                          decoding="async"
                          className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                        />
                        {image.caption ? (
                          <span className="block border-t border-border/70 px-3.5 py-2.5 text-sm font-medium text-muted-foreground">
                            {image.caption}
                          </span>
                        ) : null}
                      </button>
                    </Reveal>
                  ))}
                </div>
              </section>
            ) : null}
          </div>

          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-3xl border border-border/70 bg-card p-6 shadow-soft">
              <p className="font-mono text-[0.64rem] font-semibold uppercase tracking-[0.18em] text-primary-ink">
                {t('projects.overview')}
              </p>
              <h2 className="mt-2 font-display text-xl font-bold tracking-tight text-foreground">
                {project.category || t('projects.overview')}
              </h2>

              <dl className="mt-5 grid gap-5 text-sm">
                {completion ? (
                  <div>
                    <dt className="text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      {t('projects.completed')}
                    </dt>
                    <dd className="mt-1.5 inline-flex items-center gap-2 font-medium text-foreground">
                      <Calendar className="size-4 text-primary-ink" aria-hidden="true" />
                      {completion}
                    </dd>
                  </div>
                ) : null}

                {project.technologies.length > 0 ? (
                  <div>
                    <dt className="text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      {t('projects.tech')}
                    </dt>
                    <dd className="mt-2.5 flex flex-wrap gap-1.5">
                      {project.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-full border border-border/70 bg-background px-2.5 py-1 font-mono text-[0.68rem] font-medium text-muted-foreground"
                        >
                          {tech}
                        </span>
                      ))}
                    </dd>
                  </div>
                ) : null}
              </dl>

              {hasGithub || hasLive ? (
                <div className="mt-6 grid gap-2 border-t border-border/70 pt-5">
                  {hasLive ? (
                    <Button asChild>
                      <a href={project.live_url} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="size-4" aria-hidden="true" />
                        {t('projects.demo')}
                      </a>
                    </Button>
                  ) : null}
                  {hasGithub ? (
                    <Button asChild variant="secondary">
                      <a href={project.github_url} target="_blank" rel="noopener noreferrer">
                        <BrandGlyph name="github" className="size-4" />
                        {t('projects.source')}
                      </a>
                    </Button>
                  ) : null}
                </div>
              ) : null}

              <div className="mt-5 border-t border-border/70 pt-5">
                <Link
                  to={backTo}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-primary-ink transition-colors hover:text-foreground"
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  {t('projects.back')}
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </article>,

    <Lightbox
      images={galleryImages}
      index={lightboxIndex}
      onClose={() => setLightboxIndex(null)}
      onIndexChange={setLightboxIndex}
    />
    </>,
  )
}
