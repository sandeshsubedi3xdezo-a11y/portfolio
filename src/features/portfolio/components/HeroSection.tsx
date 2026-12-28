import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, ArrowUpRight, MapPin } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { cn, getInitials } from '@/lib/utils'
import { buttonVariants } from '@/components/ui/button'
import type { AboutStat, PortfolioData, Profile, SiteSettings, SocialLink } from '@/types/portfolio'
import { DownloadCvButton } from './DownloadCvButton'
import { NavTarget } from './NavTarget'
import { SocialLinks } from './SocialLinks'

interface HeroSectionProps {
  data: PortfolioData
  profile: Profile
  settings: SiteSettings | null
  socials: SocialLink[]
  stats: AboutStat[]
  /** Public path of the contact page, or a mailto: link. Null hides the CTA. */
  contactHref: string | null
  /** Public path of the projects page when at least one project is published. */
  projectsHref: string | null
  /** Anchor id of the preview hub below the hero. Null hides the scroll link. */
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
    for (const item of profile.typing_titles ?? []) {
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
  // Start in the freestanding cutout stage (avoids a flash for real cutouts).
  // If pixel inspection proves the image is opaque, gracefully fall back to the
  // framed photo treatment. Images whose pixels cannot be inspected stay in the
  // stage, where object-contain still presents them cleanly.
  const renderCutout = configuredCutout && hasTransparency !== false
  const location = profile.location?.trim() || settings?.location?.trim() || ''

  const portraitImg = showImage ? (
    <img
      src={imageUrl!}
      alt={`${t('hero.portraitAlt')} ${profile.full_name}`}
      className={
        renderCutout
          ? 'absolute inset-x-0 bottom-0 h-[96%] w-full object-contain object-bottom drop-shadow-[0_24px_28px_rgba(26,25,23,0.2)]'
          : 'size-full object-cover object-center'
      }
      loading="eager"
      decoding="async"
      fetchPriority="high"
      onError={() => setFailedImageUrl(imageUrl ?? null)}
    />
  ) : null

  const initialsPlaceholder = (
    <div className="flex size-full flex-col items-center justify-center px-6 text-center">
      <span className="font-display text-[6.5rem] font-normal leading-none text-primary-ink sm:text-[8rem]">
        {getInitials(profile.full_name)}
      </span>
      <span className="mt-6 h-px w-10 bg-foreground/25" aria-hidden="true" />
      <span className="mt-5 text-[0.64rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        {profile.full_name}
      </span>
    </div>
  )

  return (
    <section id="home" className="relative overflow-hidden pb-16 pt-28 sm:pt-32 lg:pb-24 lg:pt-36">
      <div className="container-page">
        {preview && !profile.is_published ? (
          <p className="mb-8 inline-flex rounded-md border border-warning/40 bg-warning/10 px-3 py-1.5 text-xs font-medium text-warning">
            Draft profile — public visitors currently see the “coming soon” page
          </p>
        ) : null}

        <div className="grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-8 xl:gap-14">
          {/* Copy */}
          <div className="order-1 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <p className="eyebrow flex items-center gap-3">
                <span className="h-px w-6 bg-primary" aria-hidden="true" />
                {t('hero.eyebrow')}
              </p>
              {profile.availability_label ? (
                <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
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

            <h1 className="mt-6 font-display text-[clamp(3.3rem,7.2vw,5.9rem)] font-normal leading-[0.9] tracking-[-0.025em] text-foreground">
              <span className="sr-only">{t('hero.greeting')} </span>
              {profile.full_name}
            </h1>

            {profile.professional_title ? (
              <p className="mt-4 font-display text-[clamp(1.65rem,3.1vw,2.45rem)] italic leading-[1.05] text-primary-ink">
                {profile.professional_title}
              </p>
            ) : null}

            {specialties.length > 0 ? (
              <p className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[0.82rem] font-medium text-muted-foreground">
                {specialties.slice(0, 4).map((item, index) => (
                  <span key={item} className="inline-flex items-center gap-2.5">
                    {index > 0 ? (
                      <span aria-hidden="true" className="size-1 rounded-full bg-primary/70" />
                    ) : null}
                    {item}
                  </span>
                ))}
              </p>
            ) : null}

            <p className="mt-7 max-w-xl text-[1.04rem] leading-[1.75] text-muted-foreground sm:text-[1.1rem]">
              {profile.short_intro}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-x-3 gap-y-3">
              <DownloadCvButton
                data={data}
                preview={preview}
                size="lg"
                className="h-12 px-6"
              />
              {contactHref ? (
                <NavTarget
                  href={contactHref}
                  preview={preview}
                  className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'h-12 px-6')}
                >
                  {t('hero.contact')}
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </NavTarget>
              ) : projectsHref ? (
                <NavTarget
                  href={projectsHref}
                  preview={preview}
                  className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'h-12 px-6')}
                >
                  {t('hero.viewWork')}
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </NavTarget>
              ) : null}
              {projectsHref && contactHref ? (
                <NavTarget
                  href={projectsHref}
                  preview={preview}
                  className="group inline-flex items-center gap-1.5 px-2 py-2 text-sm font-semibold text-foreground underline-offset-4 transition-colors hover:text-primary-ink hover:underline"
                >
                  {t('hero.viewWork')}
                  <ArrowRight
                    className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </NavTarget>
              ) : null}
            </div>
            <p className="mt-3.5 text-[0.66rem] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
              {t('hero.cvNote')}
            </p>

            {location || socials.length > 0 ? (
              <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-border pt-6">
                {location ? (
                  <p className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <MapPin className="size-4 text-primary-ink" aria-hidden="true" />
                    <span className="sr-only">{t('hero.location')}: </span>
                    {location}
                  </p>
                ) : null}
                {socials.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      {t('hero.socials')}
                    </span>
                    <SocialLinks links={socials} size="sm" />
                  </div>
                ) : null}
              </div>
            ) : null}

            {stats.length > 0 ? (
              <dl className="mt-8 grid max-w-xl grid-cols-2 gap-x-5 gap-y-5 sm:grid-cols-3">
                {stats.slice(0, 6).map((stat) => (
                  <div key={stat.id} className="border-l border-border pl-4">
                    <dt className="sr-only">{stat.label}</dt>
                    <dd>
                      <p className="font-display text-[2.1rem] font-normal leading-none text-foreground">
                        {stat.value}
                      </p>
                      <p className="mt-2 text-[0.62rem] font-semibold uppercase leading-snug tracking-[0.13em] text-muted-foreground">
                        {stat.label}
                      </p>
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}

            {exploreTarget ? (
              <a
                href={`#${exploreTarget}`}
                className="mt-9 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-primary-ink"
              >
                {t('hero.scroll')}
                <ArrowRight className="size-3.5 rotate-90" aria-hidden="true" />
              </a>
            ) : null}
          </div>

          {/* Portrait stage */}
          <div className="order-2 lg:col-span-5">
            <div className="relative mx-auto w-full max-w-[20rem] sm:max-w-[23rem] lg:max-w-[27rem]">
              {renderCutout ? (
                <div className="hero-stage relative aspect-[4/5] w-full">
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-5 bottom-8 top-5 border border-border/70"
                  />
                  {showImage ? portraitImg : initialsPlaceholder}
                </div>
              ) : (
                <figure className="relative">
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-border bg-muted">
                    {showImage ? portraitImg : initialsPlaceholder}
                  </div>
                </figure>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
