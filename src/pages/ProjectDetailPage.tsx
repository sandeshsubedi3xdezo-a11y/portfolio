import { useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Calendar, ExternalLink, FolderOpen, Sparkles, Star } from 'lucide-react'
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
import { resolveSectionAnchors } from '@/features/portfolio/sections'
import { SiteHeader } from '@/features/portfolio/components/SiteHeader'
import { SiteFooter } from '@/features/portfolio/components/SiteFooter'
import { BackToTop } from '@/features/portfolio/components/BackToTop'
import { RichText } from '@/features/portfolio/components/RichText'
import type { NavigationItem, Profile, SiteSettings, SocialLink } from '@/types/portfolio'

function DetailShell({
  settings,
  profile,
  navigation,
  anchors,
  socials,
  children,
}: {
  settings: SiteSettings | null
  profile: Profile | null
  navigation: NavigationItem[]
  anchors: ReadonlySet<string>
  socials: SocialLink[]
  children: ReactNode
}) {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <SiteHeader
        settings={settings}
        profile={profile}
        navigation={navigation}
        anchors={anchors}
        onHome={false}
      />
      <main id="main-content">{children}</main>
      <SiteFooter
        settings={settings}
        profile={profile}
        navigation={navigation}
        anchors={anchors}
        socials={socials}
        onHome={false}
      />
      <BackToTop />
    </div>
  )
}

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

  useSiteAppearance(settings)

  const siteName = settings?.site_name?.trim() || profile?.full_name?.trim() || 'Portfolio'
  const baseUrl = env.siteUrl.replace(/\/+$/, '')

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
    path: project ? `/projects/${project.slug}` : '/',
    type: 'article',
    noindex: preview || !project,
    jsonLd,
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

  if (projectQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <FullPageLoader label={t('common.loading')} />
      </div>
    )
  }

  if (projectQuery.isError) {
    return (
      <DetailShell
      settings={settings}
      profile={profile}
      navigation={navigation}
      anchors={sectionAnchors}
      socials={socials}
    >
        <div className="flex min-h-[70vh] items-center justify-center px-5 py-28">
          <ErrorState
            title={t('common.errorTitle')}
            description={t('common.errorBody')}
            onRetry={() => void projectQuery.refetch()}
            retryLabel={t('common.retry')}
          />
        </div>
      </DetailShell>
    )
  }

  if (!project) {
    return (
      <DetailShell
      settings={settings}
      profile={profile}
      navigation={navigation}
      anchors={sectionAnchors}
      socials={socials}
    >
        <div className="flex min-h-[70vh] items-center justify-center px-5 py-28">
          <div className="mx-auto max-w-lg text-center">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-primary-ink">404 · Project</p>
            <h1 className="mt-4 font-display text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
              {t('projects.notFound')}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">{t('projects.notFoundBody')}</p>
            <Button asChild className="mt-7">
              <Link to={preview ? '/admin/preview' : '/#projects'}>
                <ArrowLeft className="size-4" aria-hidden="true" />
                {t('projects.back')}
              </Link>
            </Button>
          </div>
        </div>
      </DetailShell>
    )
  }

  const images = project.images ?? []
  const showCover = Boolean(project.cover_image_url && failedCoverUrl !== project.cover_image_url)
  const hasGithub = isSafeHttpUrl(project.github_url)
  const hasLive = isSafeHttpUrl(project.live_url)
  const completion = project.completion_date
    ? formatDate(project.completion_date, locale, { year: 'numeric', month: 'long' })
    : ''
  const backTo = preview ? '/admin/preview' : '/#projects'

  return (
    <DetailShell
      settings={settings}
      profile={profile}
      navigation={navigation}
      anchors={sectionAnchors}
      socials={socials}
    >
      <article>
        <header className="relative isolate overflow-hidden pb-4 pt-28 sm:pt-32">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <div className="grid-pattern absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_20%,black,transparent)]" />
            <div className="absolute right-[-12%] top-[-22%] size-[36rem] rounded-full bg-[radial-gradient(circle_at_center,color-mix(in_oklab,var(--primary)_30%,transparent),transparent_66%)] blur-3xl" />
            <div className="absolute bottom-0 inset-x-0 h-40 bg-gradient-to-b from-transparent to-background" />
          </div>

          <div className="container-page">
            <Link
              to={backTo}
              className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t('projects.back')}
            </Link>

            <div className="mt-9 max-w-4xl">
              <div className="flex flex-wrap items-center gap-2">
                {project.category ? (
                  <span className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-primary-ink">
                    {project.category}
                  </span>
                ) : null}
                {project.is_featured ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/60 px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground backdrop-blur">
                    <Star className="size-3 fill-[#f0b35c] text-[#f0b35c]" aria-hidden="true" />
                    {t('projects.featured')}
                  </span>
                ) : null}
                {preview && !project.is_published ? (
                  <span className="rounded-full border border-warning/35 bg-warning/10 px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-warning">
                    Draft — not public
                  </span>
                ) : null}
              </div>

              <h1 className="mt-5 font-display text-[clamp(2.6rem,6.6vw,5rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-foreground">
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
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[1.75rem] border border-border bg-muted shadow-lift sm:rounded-[2rem]">
              {showCover ? (
                <img
                  src={project.cover_image_url!}
                  alt={`${project.title} cover`}
                  className="size-full object-cover"
                  decoding="async"
                  onError={() => setFailedCoverUrl(project.cover_image_url)}
                />
              ) : (
                <div className="relative flex size-full items-center justify-center bg-[radial-gradient(circle_at_22%_18%,color-mix(in_oklab,var(--primary)_46%,#101511),#0c110e_76%)] text-white">
                  <div className="dot-pattern absolute inset-0 opacity-20" aria-hidden="true" />
                  <div className="relative flex flex-col items-center gap-3 px-6 text-center">
                    <FolderOpen className="size-10 text-white/75" aria-hidden="true" />
                    <span className="font-display text-3xl font-medium sm:text-4xl">{project.title}</span>
                  </div>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
            </div>
          </div>
        </header>

        <div className="section-pad">
          <div className="container-page grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-8">
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-primary/50" aria-hidden="true" />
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
                        <span className="h-px w-8 bg-primary/50" aria-hidden="true" />
                        <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary-ink">
                          {t('projects.gallery')}
                        </span>
                      </div>
                      <h2
                        id="project-gallery-heading"
                        className="mt-2.5 font-display text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"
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
                          className="group relative block w-full overflow-hidden rounded-2xl border border-border bg-muted text-left shadow-soft transition-all duration-300 hover:border-primary/35 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                        >
                          <img
                            src={image.image_url}
                            alt={image.caption || `${project.title} screenshot ${index + 1}`}
                            loading="lazy"
                            decoding="async"
                            className="aspect-[16/10] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                          />
                          {image.caption ? (
                            <span className="absolute inset-x-0 bottom-0 translate-y-1 p-4 text-sm font-medium text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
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
              <div className="glass-strong sticky top-24 rounded-[1.75rem] border border-border p-6 shadow-soft">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-4 text-primary-ink" aria-hidden="true" />
                  <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
                    {project.category || t('projects.overview')}
                  </h2>
                </div>

                <dl className="mt-5 grid gap-5 text-sm">
                  {completion ? (
                    <div>
                      <dt className="text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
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
                      <dt className="text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                        {t('projects.tech')}
                      </dt>
                      <dd className="mt-2.5 flex flex-wrap gap-1.5">
                        {project.technologies.map((tech) => (
                          <span
                            key={tech}
                            className="rounded-lg border border-border bg-background/50 px-2.5 py-1 font-mono text-[0.7rem] font-medium text-muted-foreground"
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
      </article>

      <Lightbox
        images={galleryImages}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
      />
    </DetailShell>
  )
}
