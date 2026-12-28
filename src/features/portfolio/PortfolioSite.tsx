import { useEffect, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useI18n } from '@/i18n/I18nProvider'
import { useSeo } from '@/hooks/useSeo'
import { env } from '@/lib/env'
import { isSafeHttpUrl } from '@/lib/utils'
import { FullPageLoader, ErrorState } from '@/components/shared/States'
import { usePortfolio } from './hooks'
import { useSiteAppearance } from './useAppearance'
import {
  isSectionPageKey,
  previewHref,
  resolveRenderedSections,
  resolveSectionAnchors,
  SECTION_PAGE_ROUTES,
} from './sections'
import { HeroSection } from './components/HeroSection'
import { HomePreviews } from './components/HomePreviews'
import { PortfolioShell } from './components/PortfolioShell'
import { ComingSoon } from './components/ComingSoon'

interface PortfolioSiteProps {
  /** Admin preview mode: authenticated request that also returns drafts & hidden rows. */
  preview?: boolean
}

/**
 * Public home page: the hero plus a compact preview hub. Every section lives
 * on its own dedicated page; visibility, labels and order still come from the
 * dashboard's section settings in a single get_portfolio RPC call.
 */
export function PortfolioSite({ preview = false }: PortfolioSiteProps) {
  const { t } = useI18n()
  const location = useLocation()
  const navigate = useNavigate()
  const query = usePortfolio(preview)
  const data = query.data ?? null
  const settings = data?.settings ?? null
  const profile = data?.profile ?? null

  useSiteAppearance(settings)

  const jsonLd = useMemo(() => {
    if (!profile || preview) return null
    const sameAs = (data?.social_links ?? [])
      .filter((link) => link.is_visible && isSafeHttpUrl(link.url))
      .map((link) => link.url)
    return {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: profile.full_name,
      jobTitle: profile.professional_title,
      description: profile.short_intro,
      url: env.siteUrl,
      ...(profile.profile_image_url ? { image: profile.profile_image_url } : {}),
      ...(profile.location ? { address: profile.location } : {}),
      ...(sameAs.length > 0 ? { sameAs } : {}),
    }
  }, [data?.social_links, preview, profile])

  const seoTitle =
    settings?.seo_title?.trim() ||
    (profile ? `${profile.full_name} — ${profile.professional_title}` : settings?.site_name?.trim() || 'Portfolio')
  const seoDescription = settings?.seo_description?.trim() || profile?.short_intro || ''

  useSeo({
    title: seoTitle,
    description: seoDescription,
    image: settings?.og_image_url ?? profile?.profile_image_url ?? null,
    path: '/',
    type: 'profile',
    noindex: preview || !profile,
    jsonLd,
  })

  // Support legacy `/#section` deep links by forwarding them to the section's
  // dedicated page, and scroll to real in-page anchors (like #explore) once the
  // content has rendered.
  const hash = location.hash
  const ready = Boolean(data)
  useEffect(() => {
    if (!ready || !hash) return
    let id = hash.slice(1)
    try {
      id = decodeURIComponent(id)
    } catch {
      // Keep the raw hash if it is not valid percent-encoding.
    }
    if (id === 'home') return
    if (isSectionPageKey(id)) {
      const path = SECTION_PAGE_ROUTES[id]
      navigate(preview ? previewHref(path) : path, { replace: true })
      return
    }
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 90)
    return () => window.clearTimeout(timer)
  }, [ready, hash, navigate, preview])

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

  const sectionSeeds = resolveRenderedSections(data, preview)
  const sectionAnchors = resolveSectionAnchors(data, preview)
  const email = settings?.contact_email?.trim() || ''
  const contactHref = sectionAnchors.has('contact')
    ? '/contact'
    : email
      ? `mailto:${email}`
      : null
  const projectsHref = sectionAnchors.has('projects') ? '/projects' : null
  const hasExplore = sectionSeeds.some((seed) => seed.section_key !== 'contact') || sectionAnchors.has('contact')
  const exploreTarget = hasExplore ? 'explore' : null

  return (
    <PortfolioShell
      settings={settings}
      profile={profile}
      navigation={data.navigation_items}
      anchors={sectionAnchors}
      socials={data.social_links}
      data={data}
      preview={preview}
    >
      <HeroSection
        data={data}
        profile={profile}
        settings={settings}
        socials={data.social_links}
        resume={data.resume}
        stats={data.about?.stats ?? []}
        contactHref={contactHref}
        projectsHref={projectsHref}
        exploreTarget={exploreTarget}
        preview={preview}
      />
      <HomePreviews data={data} sections={sectionSeeds} preview={preview} />
    </PortfolioShell>
  )
}
