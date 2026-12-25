import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUpRight, Download, MapPin } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { getInitials } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import type { AboutStat, PortfolioResume, Profile, SiteSettings, SocialLink } from '@/types/portfolio'
import { SocialLinks } from './SocialLinks'

interface HeroSectionProps {
  profile: Profile
  settings: SiteSettings | null
  socials: SocialLink[]
  resume: PortfolioResume | null
  stat?: AboutStat | null
  hasContact: boolean
  /** Id of the first rendered section below the hero, or null when none exist. */
  scrollTarget: string | null
  preview?: boolean
}

export function HeroSection({
  profile,
  settings,
  socials,
  resume,
  stat,
  hasContact,
  scrollTarget,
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
  const showImage = Boolean(profile.profile_image_url && failedImageUrl !== profile.profile_image_url)

  return (
    <section
      id="home"
      className="relative border-b border-border pb-14 pt-24 sm:pt-28 lg:pb-16 lg:pt-32"
    >
      <div className="container-page">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Copy */}
          <div className="order-2 lg:order-1 lg:col-span-7">
            {preview && !profile.is_published ? (
              <p className="mb-6 inline-flex border border-warning/40 bg-warning/10 px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-warning">
                Draft profile — public visitors currently see the “coming soon” page
              </p>
            ) : null}

            <div className="mb-7 flex flex-wrap items-center gap-x-5 gap-y-2">
              <p className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.22em] text-primary-ink">
                <span className="h-px w-8 bg-primary/50" aria-hidden="true" />
                {t('hero.greeting')}
              </p>
              {profile.availability_label ? (
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  <span
                    className={`inline-block size-1.5 ${
                      profile.availability_status ? 'bg-success' : 'bg-muted-foreground/60'
                    }`}
                    aria-hidden="true"
                  />
                  {profile.availability_label}
                </p>
              ) : null}
            </div>

            <h1 className="font-display text-[clamp(2.75rem,7.4vw,5.4rem)] font-bold leading-[0.98] tracking-[-0.035em] text-foreground">
              {profile.full_name}
            </h1>

            <p
              aria-label={profile.professional_title}
              className="mt-5 max-w-2xl font-display text-xl font-normal italic leading-snug text-primary-ink sm:text-2xl"
            >
              {profile.professional_title}
            </p>

            {specialties.length > 0 ? (
              <p className="mt-3 font-mono text-[0.7rem] uppercase tracking-[0.16em] text-muted-foreground">
                {specialties.slice(0, 4).join(' · ')}
              </p>
            ) : null}

            <p className="mt-6 max-w-2xl text-[1.05rem] leading-relaxed text-muted-foreground sm:text-lg">
              {profile.short_intro}
            </p>

            {profile.location ? (
              <p className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <MapPin className="size-4 text-primary-ink" aria-hidden="true" />
                <span className="sr-only">{t('hero.location')}: </span>
                {profile.location}
              </p>
            ) : null}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {resume ? (
                <Button asChild size="lg">
                  <a href={resume.download_url} download={resume.file_name}>
                    <Download className="size-4" />
                    {t('hero.resume')}
                  </a>
                </Button>
              ) : null}
              {hasContact ? (
                <Button asChild size="lg" variant={resume ? 'secondary' : 'default'}>
                  <a href="#contact">
                    {t('hero.contact')}
                    <ArrowUpRight className="size-4" />
                  </a>
                </Button>
              ) : null}
              {!hasContact && settings?.contact_email ? (
                <Button asChild size="lg" variant={resume ? 'secondary' : 'default'}>
                  <a href={`mailto:${settings.contact_email}`}>
                    {t('hero.contact')}
                    <ArrowUpRight className="size-4" />
                  </a>
                </Button>
              ) : null}
            </div>

            {socials.length > 0 ? (
              <div className="mt-9 flex flex-wrap items-center gap-4 border-t border-border pt-6">
                <span className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  {t('hero.socials')}
                </span>
                <SocialLinks links={socials} />
              </div>
            ) : null}
          </div>

          {/* Portrait */}
          <div className="order-1 lg:order-2 lg:col-span-5">
            <figure className="relative mx-auto w-full max-w-[24rem] sm:max-w-[26rem] lg:ml-auto lg:mr-0">
              <div className="relative border border-border bg-card p-2.5">
                <div className="relative aspect-[4/5] w-full overflow-hidden border border-border bg-muted">
                  {showImage ? (
                    <img
                      src={profile.profile_image_url!}
                      alt={`${t('hero.portraitAlt')} ${profile.full_name}`}
                      className="size-full object-cover object-center"
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      onError={() => setFailedImageUrl(profile.profile_image_url ?? null)}
                    />
                  ) : (
                    <div className="flex size-full flex-col items-center justify-center bg-muted px-6 text-center">
                      <span className="font-display text-[6.5rem] font-bold leading-none tracking-[-0.04em] text-primary-ink/85 sm:text-[8rem]">
                        {getInitials(profile.full_name)}
                      </span>
                      <span className="mt-5 h-px w-12 bg-primary/40" aria-hidden="true" />
                      <span className="mt-4 font-mono text-[0.66rem] uppercase tracking-[0.2em] text-muted-foreground">
                        {profile.full_name}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <figcaption className="mt-4 flex items-start justify-between gap-4 border-t border-border pt-3">
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-foreground">
                    {profile.full_name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {profile.location || profile.professional_title}
                  </p>
                </div>
                {stat ? (
                  <div className="shrink-0 text-right">
                    <p className="font-display text-xl font-bold leading-none text-primary-ink">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-[0.6rem] font-semibold uppercase tracking-[0.13em] text-muted-foreground">
                      {stat.label}
                    </p>
                  </div>
                ) : null}
              </figcaption>
            </figure>
          </div>
        </div>

        {scrollTarget ? (
          <div className="mt-12 hidden border-t border-border pt-5 lg:block">
            <a
              href={`#${scrollTarget}`}
              className="inline-flex items-center gap-2 font-mono text-[0.68rem] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-primary-ink"
            >
              <ArrowDown className="size-3.5" aria-hidden="true" />
              {t('hero.scroll')}
            </a>
          </div>
        ) : null}
      </div>
    </section>
  )
}
