import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Download, MapPin, Play, Sparkles } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { cn, getInitials } from '@/lib/utils'
import { Button, buttonVariants } from '@/components/ui/button'
import type { AboutStat, PortfolioData, PortfolioResume, Profile, SiteSettings, SocialLink } from '@/types/portfolio'
import { DownloadCvButton } from './DownloadCvButton'
import { NavTarget } from './NavTarget'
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
  /** Anchor id of the preview hub below the hero. Null hides the round scroll button. */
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
  // proves the image is opaque, fall back to the classic round portrait.
  const renderCutout = configuredCutout && showImage && hasTransparency !== false
  const location = profile.location?.trim() || settings?.location?.trim() || ''
  const primaryCta = contactHref
    ? { href: contactHref, label: t('hero.contact') }
    : projectsHref
      ? { href: projectsHref, label: t('hero.viewWork') }
      : null
  const secondaryCta = contactHref && projectsHref ? { href: projectsHref, label: t('hero.viewWork') } : null

  const ctaClass = (variant: 'solid' | 'outline') =>
    cn(
      buttonVariants({ size: 'lg', variant: variant === 'solid' ? 'default' : 'secondary' }),
      'h-12 px-5 text-[0.92rem] sm:px-6 sm:text-[0.95rem]',
      variant === 'solid' && 'bg-solid text-solid-foreground shadow-lift hover:bg-solid/90',
    )

  return (
    <section id="home" className="relative overflow-hidden pb-16 pt-24 sm:pt-28 lg:pb-20 lg:pt-32">
      {/* Decorative wash */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="hero-grid-lines absolute inset-0 opacity-60" />
        <div className="absolute -right-24 top-8 size-[26rem] rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-28 bottom-0 size-[22rem] rounded-full bg-sun/20 blur-3xl" />
      </div>

      <div className="container-page">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-6 xl:gap-10">
          {/* Portrait + stats */}
          <div className="order-2 lg:order-1 lg:col-span-5">
            <div className="mx-auto w-full max-w-[21rem] sm:max-w-[24rem] lg:max-w-[25rem]">
              {renderCutout ? (
                <div className="relative mx-auto flex aspect-square w-full items-end justify-center">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-6 bottom-2 size-auto h-[72%] rounded-[50%] bg-primary/10 blur-2xl"
                  />
                  <img
                    src={imageUrl!}
                    alt={`${t('hero.portraitAlt')} ${profile.full_name}`}
                    className="relative z-10 max-h-full w-auto max-w-full object-contain object-bottom drop-shadow-[0_24px_30px_rgba(18,33,28,0.28)]"
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                    onError={() => setFailedImageUrl(imageUrl ?? null)}
                  />
                </div>
              ) : (
                <div className="relative mx-auto aspect-square w-full">
                  {/* Hand-drawn scribble ring */}
                  <svg
                    viewBox="0 0 420 420"
                    fill="none"
                    aria-hidden="true"
                    className="animate-float pointer-events-none absolute -inset-[7%] size-[114%] text-primary-ink"
                  >
                    <path
                      d="M299 46C356 74 394 133 396 201C398 281 342 356 259 382C181 406 96 381 52 316C11 256 10 173 48 111C88 46 167 18 244 29C271 33 288 38 299 46"
                      stroke="currentColor"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M318 60C366 93 393 148 396 204"
                      stroke="currentColor"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      opacity="0.4"
                    />
                  </svg>

                  {/* Yellow accent dashes */}
                  <svg
                    viewBox="0 0 80 80"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-3 top-1 size-14 text-sun sm:-left-7 sm:size-20"
                  >
                    <path d="M12 40C14 29 22 18 33 11" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" />
                    <path d="M27 48C30 37 38 26 49 19" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" opacity="0.85" />
                    <path d="M43 55C46 45 53 35 63 28" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" opacity="0.65" />
                  </svg>

                  {/* Yellow sparkle */}
                  <svg
                    viewBox="0 0 48 48"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1 right-0 size-10 text-sun sm:size-14"
                  >
                    <path
                      d="M24 5V43M5 24H43M11 11L37 37M37 11L11 37"
                      stroke="currentColor"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                    />
                  </svg>

                  <div className="portrait-mask absolute inset-[8%] overflow-hidden bg-gradient-to-br from-primary/25 via-primary/10 to-sun/35 shadow-lift ring-1 ring-primary/10">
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
                      <div className="flex size-full flex-col items-center justify-center bg-gradient-to-br from-primary/15 via-card to-sun/25 px-6 text-center">
                        <span className="font-display text-[5.5rem] font-extrabold leading-none tracking-[-0.05em] text-primary-ink sm:text-[7rem]">
                          {getInitials(profile.full_name)}
                        </span>
                        <span className="mt-5 h-1 w-10 rounded-full bg-sun" aria-hidden="true" />
                        <span className="mt-4 text-[0.66rem] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                          {profile.full_name}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {stats.length > 0 ? (
                <dl
                  className="mt-8 grid gap-3"
                  style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(6.75rem, 1fr))' }}
                >
                  {stats.map((stat) => (
                    <div
                      key={stat.id}
                      className="rounded-2xl border border-border/70 bg-card/85 px-4 py-3.5 shadow-soft backdrop-blur"
                    >
                      <dt className="sr-only">{stat.label}</dt>
                      <dd>
                        <p className="font-display text-[1.7rem] font-extrabold leading-none tracking-[-0.03em] text-primary-ink">
                          {stat.value}
                        </p>
                        <p className="mt-1.5 text-[0.64rem] font-semibold uppercase leading-snug tracking-[0.12em] text-muted-foreground">
                          {stat.label}
                        </p>
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>
          </div>

          {/* Copy */}
          <div className="order-1 lg:order-2 lg:col-span-7 lg:pl-4 xl:pl-10">
            {preview && !profile.is_published ? (
              <p className="mb-6 inline-flex rounded-full border border-warning/40 bg-warning/10 px-3.5 py-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-warning">
                Draft profile — public visitors currently see the “coming soon” page
              </p>
            ) : null}

            <div className="mb-6 flex flex-wrap items-center gap-3">
              <p className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.2em] text-primary-ink">
                <span className="h-1 w-7 rounded-full bg-sun" aria-hidden="true" />
                {t('hero.eyebrow')}
              </p>
              {profile.availability_label ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/75 px-3 py-1 text-xs font-semibold text-muted-foreground backdrop-blur">
                  <span
                    className={cn(
                      'inline-block size-2 rounded-full',
                      profile.availability_status ? 'bg-success' : 'bg-muted-foreground/50',
                    )}
                    aria-hidden="true"
                  />
                  {profile.availability_label}
                </span>
              ) : null}
            </div>

            <h1 className="font-display text-[clamp(2.55rem,5.6vw,4.45rem)] font-extrabold leading-[1.03] tracking-[-0.04em] text-primary-ink">
              {t('hero.greeting')} {profile.full_name}
              {profile.professional_title ? (
                <>
                  ,
                  <span className="mt-1.5 block">
                    a {profile.professional_title}
                  </span>
                </>
              ) : null}
            </h1>

            {specialties.length > 0 ? (
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Sparkles className="size-4 text-primary-ink" aria-hidden="true" />
                {specialties.slice(0, 4).map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-border/70 bg-card/70 px-3 py-1 text-xs font-semibold text-muted-foreground"
                  >
                    {item}
                  </span>
                ))}
              </div>
            ) : null}

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-[1.08rem]">
              {profile.short_intro}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-2.5 sm:gap-3.5">
              {primaryCta ? (
                <NavTarget href={primaryCta.href} preview={preview} className={ctaClass('solid')}>
                  {primaryCta.label}
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </NavTarget>
              ) : null}
              {secondaryCta ? (
                <NavTarget href={secondaryCta.href} preview={preview} className={ctaClass('outline')}>
                  {secondaryCta.label}
                </NavTarget>
              ) : null}
              {exploreTarget ? (
                <a
                  href={`#${exploreTarget}`}
                  aria-label={t('hero.scroll')}
                  title={t('hero.scroll')}
                  className="group inline-flex size-11 items-center justify-center rounded-full bg-sun text-solid shadow-glow ring-4 ring-sun/25 transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink sm:size-12"
                >
                  <Play className="ml-0.5 size-4 fill-current" aria-hidden="true" />
                </a>
              ) : null}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <DownloadCvButton
                data={data}
                preview={preview}
                variant="link"
                label={t('hero.downloadCv')}
                className="h-auto gap-2 px-1 text-sm font-semibold"
              />
              {resume ? (
                <Button asChild variant="link" className="h-auto gap-2 px-1 text-sm font-semibold text-muted-foreground">
                  <a href={resume.download_url} download={resume.file_name}>
                    <Download className="size-4" aria-hidden="true" />
                    {t('hero.resume')}
                  </a>
                </Button>
              ) : null}
            </div>

            {location || socials.length > 0 ? (
              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-border/70 pt-6">
                {location ? (
                  <p className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <MapPin className="size-4 text-primary-ink" aria-hidden="true" />
                    <span className="sr-only">{t('hero.location')}: </span>
                    {location}
                  </p>
                ) : null}
                {socials.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[0.66rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                      {t('hero.socials')}
                    </span>
                    <SocialLinks links={socials} size="sm" />
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
