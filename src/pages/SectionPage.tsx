import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, LayoutDashboard, Sparkles } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { useSeo } from '@/hooks/useSeo'
import { env } from '@/lib/env'
import { absoluteUrl, cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ErrorState, FullPageLoader } from '@/components/shared/States'
import { usePortfolio } from '@/features/portfolio/hooks'
import { useSiteAppearance } from '@/features/portfolio/useAppearance'
import {
  isSectionPageKey,
  previewHref,
  resolveRenderedSections,
  resolveSectionAnchors,
  SECTION_DESCRIPTION_KEYS,
  sectionPagePath,
  type SectionPageKey,
} from '@/features/portfolio/sections'
import { renderSection } from '@/features/portfolio/SectionRenderer'
import { PortfolioShell } from '@/features/portfolio/components/PortfolioShell'
import { ComingSoon } from '@/features/portfolio/components/ComingSoon'

interface SectionPageProps {
  sectionKey: SectionPageKey
  /** Admin preview mode: authenticated request that also returns drafts & hidden rows. */
  preview?: boolean
}

function adminPathForSection(key: SectionPageKey): string {
  return key === 'contact' ? '/admin/settings' : `/admin/${key}`
}

/**
 * Dedicated page for one portfolio section (about, projects, certifications …).
 * The section's visibility, label and content come from the same get_portfolio
 * payload that powers the home page, so hiding a section hides its page too.
 */
export default function SectionPage({ sectionKey, preview = false }: SectionPageProps) {
  const { t } = useI18n()
  const query = usePortfolio(preview)
  const data = query.data ?? null
  const settings = data?.settings ?? null
  const profile = data?.profile ?? null

  useSiteAppearance(settings)

  const sectionSeeds = useMemo(() => (data ? resolveRenderedSections(data, preview) : []), [data, preview])
  const anchors = useMemo(() => resolveSectionAnchors(data, preview), [data, preview])
  const seed = sectionSeeds.find((item) => item.section_key === sectionKey) ?? null
  const index = seed ? sectionSeeds.indexOf(seed) + 1 : 1
  const available = Boolean(data && profile && seed)
  const path = sectionPagePath(sectionKey) ?? '/'
  const description = t(SECTION_DESCRIPTION_KEYS[sectionKey])
  const siteName = settings?.site_name?.trim() || profile?.full_name?.trim() || 'Portfolio'

  const jsonLd = useMemo(() => {
    if (!available || preview || !profile || !seed) return null
    return {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: `${seed.label} · ${siteName}`,
      description,
      url: absoluteUrl(path, env.siteUrl),
      isPartOf: { '@type': 'WebSite', name: siteName, url: env.siteUrl },
    }
  }, [available, description, path, preview, profile, seed, siteName])

  useSeo({
    title: seed ? `${seed.label} · ${siteName}` : `${t('section.unavailableEyebrow')} · ${siteName}`,
    description,
    image: settings?.og_image_url ?? profile?.profile_image_url ?? null,
    path,
    type: 'website',
    noindex: preview || !available,
    jsonLd,
  })

  if (query.isLoading || (!data && !query.isError)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <FullPageLoader label={t('common.loading')} />
      </div>
    )
  }

  if (query.isError || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-5">
        <ErrorState
          title={t('common.errorTitle')}
          description={t('common.errorBody')}
          onRetry={() => void query.refetch()}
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

  const homeHref = preview ? '/admin/preview' : '/'
  const otherSections = sectionSeeds.filter((item) => item.section_key !== sectionKey)

  if (!seed) {
    return (
      <PortfolioShell
        settings={settings}
        profile={profile}
        navigation={data.navigation_items}
        anchors={anchors}
        socials={data.social_links}
        data={data}
        preview={preview}
      >
        <section className="relative overflow-hidden">
          <div aria-hidden="true" className="hero-wash pointer-events-none absolute inset-0 -z-10" />
          <div className="container-page flex min-h-[68vh] flex-col items-center justify-center py-24 text-center sm:py-28">
            <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/80 px-3.5 py-1.5 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-primary-ink backdrop-blur">
              <Sparkles className="size-3.5" aria-hidden="true" />
              {t('section.unavailableEyebrow')}
            </span>
            <h1 className="mt-6 max-w-2xl font-display text-[clamp(2.3rem,5.5vw,3.8rem)] font-extrabold leading-[1.05] tracking-[-0.035em] text-foreground">
              {preview ? t('section.emptyPreviewTitle') : t('section.unavailableTitle')}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              {preview ? t('section.emptyPreviewBody') : t('section.unavailableBody')}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              {preview ? (
                <>
                  <Button asChild size="lg">
                    <Link to={adminPathForSection(sectionKey)}>
                      <LayoutDashboard className="size-4" aria-hidden="true" />
                      Open in dashboard
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="secondary">
                    <Link to="/admin/preview">Back to home preview</Link>
                  </Button>
                </>
              ) : (
                <>
                  <Button asChild size="lg">
                    <Link to="/">
                      <ArrowLeft className="size-4" aria-hidden="true" />
                      {t('section.backHome')}
                    </Link>
                  </Button>
                  {otherSections[0] && isSectionPageKey(otherSections[0].section_key) ? (
                    <Button asChild size="lg" variant="secondary">
                      <Link to={sectionPagePath(otherSections[0].section_key) ?? '/'}>
                        {otherSections[0].label}
                        <ArrowUpRight className="size-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </section>
      </PortfolioShell>
    )
  }

  const hiddenInPreview = preview && !seed.is_visible
  const projectHref = (slug: string) => (preview ? `/admin/preview/projects/${slug}` : `/projects/${slug}`)
  const content = renderSection({
    data,
    sectionKey,
    label: seed.label,
    index,
    preview,
    bare: true,
    projectHref,
  })

  return (
    <PortfolioShell
      settings={settings}
      profile={profile}
      navigation={data.navigation_items}
      anchors={anchors}
      socials={data.social_links}
      data={data}
      preview={preview}
    >
      <header className="relative overflow-hidden border-b border-border pb-12 pt-28 sm:pb-16 sm:pt-32">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="hero-wash absolute inset-0" />
          <div className="hero-grid-lines absolute inset-0 opacity-50" />
        </div>
        <div className="container-page">
          <Link
            to={homeHref}
            className="inline-flex items-center gap-2 rounded-full text-sm font-semibold text-muted-foreground transition-colors hover:text-primary-ink"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t('section.backHome')}
          </Link>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 font-mono text-[0.68rem] font-bold uppercase tracking-[0.16em] text-primary-ink">
              {String(index).padStart(2, '0')} · {t('section.index')}
            </span>
            <span className="h-1 w-10 rounded-full bg-sun" aria-hidden="true" />
            {hiddenInPreview ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning/10 px-3 py-1 font-mono text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-warning">
                Hidden section — visitors will not see this
              </span>
            ) : null}
          </div>

          <h1 className="mt-5 max-w-4xl font-display text-[clamp(2.6rem,6vw,4.5rem)] font-extrabold leading-[1.03] tracking-[-0.04em] text-foreground">
            {seed.label}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">{description}</p>
        </div>
      </header>

      <div className={cn(hiddenInPreview && 'opacity-70 saturate-[0.7]')}>{content}</div>

      {otherSections.length > 0 ? (
        <section className="border-t border-border bg-muted/20 py-12">
          <div className="container-page">
            <p className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.2em] text-primary-ink">
              <span className="h-1 w-7 rounded-full bg-sun" aria-hidden="true" />
              {t('section.exploreMore')}
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {otherSections.map((item) => {
                const itemPath = isSectionPageKey(item.section_key) ? sectionPagePath(item.section_key) : null
                if (!itemPath) return null
                return (
                  <Link
                    key={item.section_key}
                    to={preview ? previewHref(itemPath) : itemPath}
                    className="group inline-flex items-center gap-2 rounded-full border border-border/70 bg-card px-4 py-2.5 text-sm font-semibold text-foreground shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:text-primary-ink"
                  >
                    {item.label}
                    <ArrowUpRight
                      className="size-3.5 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary-ink"
                      aria-hidden="true"
                    />
                  </Link>
                )
              })}
            </div>
          </div>
        </section>
      ) : null}
    </PortfolioShell>
  )
}
