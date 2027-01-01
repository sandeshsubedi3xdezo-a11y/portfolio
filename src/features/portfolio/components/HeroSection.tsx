import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUpRight, Download, MapPin } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { cn, getInitials } from '@/lib/utils'
import { Button, buttonVariants } from '@/components/ui/button'
import type { AboutStat, PortfolioData, PortfolioResume, Profile, SiteSettings, SocialLink } from '@/types/portfolio'
import { DownloadCvButton } from './DownloadCvButton'
import { NavTarget } from './NavTarget'
import { ProjectMockup } from './ProjectMockup'
import { SocialLinks } from './SocialLinks'

interface HeroSectionProps {
  data: PortfolioData
  profile: Profile
  settings: SiteSettings | null
  socials: SocialLink[]
  resume: PortfolioResume | null
  stats: AboutStat[]
  /** Public path of the contact page, or a mailto: link. Null hides the CTA. */
  contactHref: string | null
  /** Public path of the projects page when at least one project is published. */
  projectsHref: string | null
  /** Anchor id of the preview hub below the hero. Null hides the scroll button. */
  exploreTarget: string | null
  preview?: boolean
}

/**
 * Inspects a small downscaled copy of the image to see whether it actually has
 * a transparent background. Returns null when the browser cannot read pixels
 * (for example a cross-origin image without CORS headers).
 */
function useImageTransparency(url: string | null | undefined, enabled: boolean): boolean | null {
  const key = url && enabled ? url : null
  const [result, setResult] = useState<{ key: string; transparent: boolean | null } | null>(null)

  useEffect(() => {
    if (!key) return
    let cancelled = false
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.onload = () => {
      if (cancelled) return
      try {
        const size = 48
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) return
        ctx.drawImage(img, 0, 0, size, size)
        const { data } = ctx.getImageData(0, 0, size, size)
        let clear = 0
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] < 16) clear += 1
        }
        if (!cancelled) setResult({ key, transparent: clear > size * size * 0.04 })
      } catch {
        if (!cancelled) setResult({ key, transparent: null })
      }
    }
    img.onerror = () => {
      if (!cancelled) setResult({ key, transparent: null })
    }
    img.src = key
    return () => {
      cancelled = true
    }
  }, [key])

  if (!key || result?.key !== key) return null
  return result.transparent
}

export function HeroSection({
  data,
  profile,
  settings,
  socials,
  resume,
  stats,
  contactHref,
  projectsHref,
  exploreTarget,
  preview = false,
}: HeroSectionProps) {
  const { t } = useI18n()
  const specialties = useMemo(() => {
    const seen = new Set([profile.professional_title.trim().toLowerCase()])
    const list: string[] = []
    for (const item of profile.typing_titles) {
      const clean = item.trim()
      if (!clean) continue
      const key = clean.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      list.push(clean)
    }
    return list
  }, [profile.professional_title, profile.typing_titles])

  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null)
  const imageUrl = profile.profile_image_url
  const showImage = Boolean(imageUrl && failedImageUrl !== imageUrl)
  const configuredCutout = profile.portrait_style === 'cutout'
  const hasTransparency = useImageTransparency(showImage ? imageUrl : null, configuredCutout)
  // Start in the freestanding cutout stage for real cutouts. If pixel inspection
  // proves the image is opaque, fall back to a framed portrait.
  const renderCutout = configuredCutout && showImage && hasTransparency !== false
  const location = profile.location?.trim() || settings?.location?.trim() || ''
  const primaryCta = contactHref
    ? { href: contactHref, label: t('hero.contact') }
    : projectsHref
      ? { href: projectsHref, label: t('hero.viewWork') }
      : null
  const secondaryCta = contactHref && projectsHref ? { href: projectsHref, label: t('hero.viewWork') } : null
  const showcaseProject = useMemo(
    () =>
      data.projects
        .filter((project) => preview || project.is_published)
        .sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || a.display_order - b.display_order)[0] ?? null,
    [data.projects, preview],
  )

  return (
    <section id="home" className="relative pb-16 pt-24 sm:pt-28 lg:pb-20 lg:pt-32">
      <div className="container-page">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-8 xl:gap-12">
          {/* Copy */}
          <div className="order-1 lg:col-span-7">
            {preview && !profile.is_published ? (
              <p className="mb-6 rounded-lg border border-warning/35 bg-warning/5 px-4 py-3 text-sm text-warning">
                Draft profile — public visitors currently see the “coming soon” page
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
              <p className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                {t('hero.eyebrow')}
              </p>
              {profile.availability_label ? (
                <span className="inline-flex items-center gap-2 text-[0.8rem] font-medium text-foreground/80">
                  <span
                    className={cn(
                      'inline-block size-1.5 rounded-full',
                      profile.availability_status ? 'bg-success' : 'bg-muted-foreground/50',
                    )}
                    aria-hidden="true"
                  />
                  {profile.availability_label}
                </span>
              ) : null}
            </div>

            <h1 className="mt-5 font-display text-[clamp(2.7rem,6.4vw,5.1rem)] font-extrabold leading-[0.98] tracking-[-0.03em] text-foreground">
              {profile.full_name}
              {profile.professional_title ? (
                <span className="mt-3 block text-[clamp(1.2rem,2.4vw,1.9rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-muted-foreground">
                  {profile.professional_title}
                </span>
              ) : null}
            </h1>

            {specialties.length > 0 ? (
              <ul className="mt-6 flex flex-wrap gap-1.5">
                {specialties.slice(0, 4).map((item) => (
                  <li
                    key={item}
                    className="rounded-md border border-border bg-card px-2.5 py-1 font-mono text-[0.64rem] uppercase tracking-[0.08em] text-muted-foreground"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            ) : null}

            <p className="mt-6 max-w-[58ch] text-[1.02rem] leading-[1.7] text-muted-foreground sm:text-[1.1rem]">
              {profile.short_intro}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-2.5">
              {primaryCta ? (
                <NavTarget
                  href={primaryCta.href}
                  preview={preview}
                  className={cn(buttonVariants({ size: 'lg' }), 'h-12 px-5 text-[0.95rem]')}
                >
                  {primaryCta.label}
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </NavTarget>
              ) : null}
              {secondaryCta ? (
                <NavTarget
                  href={secondaryCta.href}
                  preview={preview}
                  className={cn(buttonVariants({ size: 'lg', variant: 'secondary' }), 'h-12 px-5 text-[0.95rem]')}
                >
                  {secondaryCta.label}
                </NavTarget>
              ) : null}
              {exploreTarget ? (
                <a
                  href={`#${exploreTarget}`}
                  aria-label={t('hero.scroll')}
                  title={t('hero.scroll')}
                  className="inline-flex size-12 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors duration-200 hover:border-foreground/30 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <ArrowDown className="size-4" aria-hidden="true" />
                </a>
              ) : null}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
              <DownloadCvButton
                data={data}
                preview={preview}
                variant="link"
                label={t('hero.downloadCv')}
                className="h-auto gap-2 px-0 text-sm font-semibold text-foreground hover:text-primary-ink"
              />
              {resume ? (
                <Button
                  asChild
                  variant="link"
                  className="h-auto gap-2 px-0 text-sm font-semibold text-muted-foreground hover:text-foreground"
                >
                  <a href={resume.download_url} download={resume.file_name}>
                    <Download className="size-4" aria-hidden="true" />
                    {t('hero.resume')}
                  </a>
                </Button>
              ) : null}
            </div>

            {location || socials.length > 0 ? (
              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-border pt-6">
                {location ? (
                  <p className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <MapPin className="size-4 text-muted-foreground" aria-hidden="true" />
                    <span className="sr-only">{t('hero.location')}: </span>
                    {location}
                  </p>
                ) : null}
                {socials.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      {t('hero.socials')}
                    </span>
                    <SocialLinks links={socials} size="sm" />
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Profile sheet + interface preview */}
          <div className="order-2 grid gap-4 lg:col-span-5">
            <div className="rounded-xl border border-border bg-card p-2">
              <div className="flex items-center justify-between gap-2 px-1 pb-2 pt-0.5 font-mono text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                <span>Profile / 01</span>
                <span className="truncate">{profile.portrait_style === 'cutout' ? 'Cutout' : 'Portrait'}</span>
              </div>

              {renderCutout ? (
                <div className="relative flex aspect-[4/5] w-full items-end justify-center overflow-hidden rounded-lg border border-border bg-muted/50">
                  <img
                    src={imageUrl!}
                    alt={`${t('hero.portraitAlt')} ${profile.full_name}`}
                    className="relative z-10 max-h-[96%] w-auto max-w-[94%] object-contain object-bottom"
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                    onError={() => setFailedImageUrl(imageUrl ?? null)}
                  />
                </div>
              ) : (
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg border border-border bg-muted">
                  {showImage ? (
                    <img
                      src={imageUrl!}
                      alt={`${t('hero.portraitAlt')} ${profile.full_name}`}
                      className="size-full object-cover object-center"
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      onError={() => setFailedImageUrl(imageUrl ?? null)}
                    />
                  ) : (
                    <div className="flex size-full flex-col items-center justify-center px-6 text-center">
                      <span className="font-display text-[4.5rem] font-extrabold leading-none tracking-[-0.04em] text-foreground/80 sm:text-[5.5rem]">
                        {getInitials(profile.full_name)}
                      </span>
                      <span className="mt-4 font-mono text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                        {profile.full_name}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 px-1 pb-0.5 pt-2.5">
                <span className="truncate font-mono text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {location || profile.professional_title || 'Portfolio'}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[0.62rem] uppercase tracking-[0.14em] text-muted-foreground">
                  <span
                    className={cn('size-1.5 rounded-full', profile.availability_status ? 'bg-success' : 'bg-muted-foreground/50')}
                    aria-hidden="true"
                  />
                  {profile.availability_status ? 'Available' : 'Offline'}
                </span>
              </div>
            </div>

            {showcaseProject ? (
              <div className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
                  <span className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Selected work / {showcaseProject.category || 'Web app'}
                  </span>
                  {projectsHref ? (
                    <NavTarget
                      href={projectsHref}
                      preview={preview}
                      className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-foreground underline-offset-4 hover:underline"
                    >
                      {showcaseProject.title}
                    </NavTarget>
                  ) : (
                    <span className="truncate font-mono text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      {showcaseProject.title}
                    </span>
                  )}
                </div>
                <div className="h-36 sm:h-40">
                  <ProjectMockup hint={showcaseProject.slug} kind={undefined} label={showcaseProject.title} />
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {stats.length > 0 ? (
          <dl className="mt-14 grid divide-y divide-border border-y border-border sm:mt-16 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {stats.map((stat, index) => (
              <div
                key={stat.id}
                className="flex items-baseline justify-between gap-4 py-4 sm:block sm:px-8 sm:py-6 sm:first:pl-0 sm:last:pr-0"
              >
                <dt className="font-mono text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  <span className="text-muted-foreground/60">{String(index + 1).padStart(2, '0')} / </span>
                  {stat.label}
                </dt>
                <dd className="font-display text-[1.75rem] font-extrabold leading-none tracking-[-0.03em] text-foreground sm:mt-3 sm:text-[2.4rem]">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </section>
  )
}
