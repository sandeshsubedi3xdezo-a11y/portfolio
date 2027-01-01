import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, LayoutDashboard } from 'lucide-react'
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
        <section className="relative">
          <div className="container-page grid gap-10 py-24 sm:py-32 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-8">
              <p className="eyebrow">{t('section.unavailableEyebrow')}</p>
              <h1 className="mt-5 max-w-3xl font-display text-[clamp(2.4rem,5.5vw,4rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-foreground">
                {preview ? t('section.emptyPreviewTitle') : t('section.unavailableTitle')}
              </h1>
              <p className="mt-5 max-w-xl text-[1.02rem] leading-[1.7] text-muted-foreground">
                {preview ? t('section.emptyPreviewBody') : t('section.unavailableBody')}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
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
      <header className="border-b border-border pb-12 pt-28 sm:pb-16 sm:pt-36">
        <div className="container-page">
          <Link
            to={homeHref}
            className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t('section.backHome')}
          </Link>

          <div className="mt-10 grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-8">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-3">
                <p className="eyebrow flex items-center gap-2">
                  <span className="text-foreground">{String(index).padStart(2, '0')}</span>
                  <span aria-hidden="true" className="h-px w-6 bg-border" />
                  <span>{t('section.index')}</span>
                </p>
                {hiddenInPreview ? (
                  <span className="rounded-md border border-warning/40 bg-warning/10 px-2.5 py-1 font-mono text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-warning">
                    Hidden — visitors will not see this
                  </span>
                ) : null}
              </div>
              <h1 className="mt-5 max-w-4xl font-display text-[clamp(2.7rem,6vw,4.75rem)] font-extrabold leading-[0.98] tracking-[-0.035em] text-foreground">
                {seed.label}
              </h1>
            </div>
            <p className="max-w-lg text-[1.02rem] leading-[1.7] text-muted-foreground lg:col-span-4 lg:pb-2">
              {description}
            </p>
          </div>
        </div>
      </header>

      <div className={cn(hiddenInPreview && 'opacity-70 saturate-[0.7]')}>{content}</div>

      {otherSections.length > 0 ? (
        <section className="border-t border-border py-12">
          <div className="container-page">
            <p className="eyebrow">{t('section.exploreMore')}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {otherSections.map((item) => {
                const itemPath = isSectionPageKey(item.section_key) ? sectionPagePath(item.section_key) : null
                if (!itemPath) return null
                return (
                  <Link
                    key={item.section_key}
                    to={preview ? previewHref(itemPath) : itemPath}
                    className="group inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors duration-200 hover:border-foreground/30 hover:bg-accent"
                  >
                    {item.label}
                    <ArrowUpRight
                      className="size-3.5 text-muted-foreground transition-colors group-hover:text-foreground"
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
