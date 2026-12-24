import { Fragment, useEffect, useMemo, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { useI18n } from '@/i18n/I18nProvider'
import { useSeo } from '@/hooks/useSeo'
import { env } from '@/lib/env'
import { isSafeHttpUrl } from '@/lib/utils'
import { FullPageLoader, ErrorState } from '@/components/shared/States'
import { usePortfolio } from './hooks'
import { useSiteAppearance } from './useAppearance'
import { resolveRenderedSections, resolveSectionAnchors } from './sections'
import { HeroSection } from './components/HeroSection'
import { AboutSection } from './components/AboutSection'
import { SkillsSection } from './components/SkillsSection'
import { ExperienceSection } from './components/ExperienceSection'
import { ProjectsSection } from './components/ProjectsSection'
import { EducationSection } from './components/EducationSection'
import { CertificationsSection } from './components/CertificationsSection'
import { AchievementsSection } from './components/AchievementsSection'
import { GallerySection } from './components/GallerySection'
import { ResumeSection } from './components/ResumeSection'
import { ContactSection } from './components/ContactSection'
import { SiteHeader } from './components/SiteHeader'
import { SiteFooter } from './components/SiteFooter'
import { BackToTop } from './components/BackToTop'
import { ComingSoon } from './components/ComingSoon'

interface PortfolioSiteProps {
  /** Admin preview mode: authenticated request that also returns drafts & hidden rows. */
  preview?: boolean
}

/**
 * Public single-page portfolio. One RPC call returns every published section;
 * section visibility and order come from the dashboard's section settings.
 */
export function PortfolioSite({ preview = false }: PortfolioSiteProps) {
  const { t } = useI18n()
  const location = useLocation()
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

  // When arriving from a project page, honour deep links like /#contact once
  // the sections have actually rendered.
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
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 90)
    return () => window.clearTimeout(timer)
  }, [ready, hash])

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
  const firstSectionId = sectionSeeds[0]?.section_key ?? null
  const contactVisible = sectionAnchors.has('contact')

  const renderSection = (key: string, label: string, index: number): ReactNode => {
    switch (key) {
      case 'about':
        return data.about ? (
          <AboutSection about={data.about} index={index} label={label} preview={preview} />
        ) : null
      case 'skills':
        return (
          <SkillsSection
            categories={data.skill_categories}
            skills={data.skills}
            index={index}
            label={label}
            preview={preview}
          />
        )
      case 'experience':
        return (
          <ExperienceSection
            experiences={data.experiences}
            index={index}
            label={label}
            preview={preview}
          />
        )
      case 'projects':
        return (
          <ProjectsSection
            projects={data.projects}
            index={index}
            label={label}
            preview={preview}
            projectHref={(slug) => (preview ? `/admin/preview/projects/${slug}` : `/projects/${slug}`)}
          />
        )
      case 'education':
        return (
          <EducationSection education={data.education} index={index} label={label} preview={preview} />
        )
      case 'certifications':
        return (
          <CertificationsSection
            certifications={data.certifications}
            index={index}
            label={label}
            preview={preview}
          />
        )
      case 'achievements':
        return (
          <AchievementsSection
            achievements={data.achievements}
            index={index}
            label={label}
            preview={preview}
          />
        )
      case 'gallery':
        return (
          <GallerySection
            images={data.gallery_images}
            categories={data.gallery_categories}
            index={index}
            label={label}
            preview={preview}
          />
        )
      case 'resume':
        return data.resume ? (
          <ResumeSection resume={data.resume} index={index} label={label} preview={preview} />
        ) : null
      case 'contact':
        return (
          <ContactSection
            settings={settings}
            profile={profile}
            socials={data.social_links}
            index={index}
            label={label}
            preview={preview}
          />
        )
      default:
        return null
    }
  }

  const renderedSections: ReactNode[] = []
  let sectionIndex = 0

  for (const seed of sectionSeeds) {
    sectionIndex += 1
    const content = renderSection(seed.section_key, seed.label, sectionIndex)
    if (!content) {
      sectionIndex -= 1
      continue
    }

    const hiddenInPreview = preview && !seed.is_visible
    renderedSections.push(
      <Fragment key={seed.section_key}>
        {hiddenInPreview ? (
          <div className="relative">
            <div className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center px-4">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-background/90 px-3 py-1 font-mono text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-warning shadow-soft backdrop-blur">
                Hidden section — visitors will not see this
              </span>
            </div>
            <div className="opacity-60 saturate-[0.65]">{content}</div>
          </div>
        ) : (
          content
        )}
      </Fragment>,
    )
  }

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
        navigation={data.navigation_items}
        anchors={sectionAnchors}
        onHome
      />

      <main id="main-content">
        <HeroSection
          profile={profile}
          settings={settings}
          socials={data.social_links}
          resume={data.resume}
          stat={data.about?.stats?.[0] ?? null}
          hasContact={contactVisible}
          scrollTarget={firstSectionId}
          preview={preview}
        />
        {renderedSections}
      </main>

      <SiteFooter
        settings={settings}
        profile={profile}
        navigation={data.navigation_items}
        anchors={sectionAnchors}
        socials={data.social_links}
        onHome
      />
      <BackToTop />
    </div>
  )
}
