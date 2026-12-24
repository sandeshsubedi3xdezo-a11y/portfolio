import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUpRight, Download, MapPin, Sparkles } from 'lucide-react'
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

interface TypingState {
  key: string
  index: number
  text: string
  deleting: boolean
}

function useTypingCycle(phrases: string[]): string {
  // JSON keeps phrase boundaries intact even when a title contains "|".
  const key = JSON.stringify(phrases)
  const stablePhrases = useMemo(() => JSON.parse(key) as string[], [key])
  const first = stablePhrases[0] ?? ''
  const [stored, setStored] = useState<TypingState>(() => ({
    key,
    index: 0,
    text: first,
    deleting: false,
  }))
  const state = useMemo<TypingState>(
    () => (stored.key === key ? stored : { key, index: 0, text: first, deleting: false }),
    [stored, key, first],
  )
  const reduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const animate = !reduced && stablePhrases.length > 1

  useEffect(() => {
    if (!animate) return
    const list = stablePhrases
    const current = list[state.index % list.length] ?? ''
    let delay = state.deleting ? 32 : 62
    let next: TypingState

    if (!state.deleting && state.text === current) {
      delay = 2200
      next = { ...state, deleting: true }
    } else if (state.deleting && state.text === '') {
      delay = 260
      next = { ...state, index: (state.index + 1) % list.length, text: '', deleting: false }
    } else {
      next = {
        ...state,
        text: current.slice(0, state.deleting ? state.text.length - 1 : state.text.length + 1),
      }
    }
    const timer = window.setTimeout(() => setStored(next), delay)
    return () => window.clearTimeout(timer)
  }, [animate, key, stablePhrases, state])

  if (!animate) return first
  return state.text || first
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
  const titles = useMemo(() => {
    const list = profile.typing_titles.map((item) => item.trim()).filter(Boolean)
    return list.length > 0 ? list : [profile.professional_title].filter(Boolean)
  }, [profile.professional_title, profile.typing_titles])
  const typed = useTypingCycle(titles)
  const firstName = profile.full_name.trim().split(/\s+/)[0] || profile.full_name
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null)

  return (
    <section id="home" className="relative isolate overflow-hidden pb-16 pt-28 sm:pt-32 lg:flex lg:min-h-[min(100svh,940px)] lg:items-center lg:pb-24 lg:pt-32">
      {/* Ambient background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="grid-pattern absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_35%,black,transparent)]" />
        <div className="absolute -right-[12%] top-[-8%] size-[42rem] rounded-full bg-[radial-gradient(circle_at_center,color-mix(in_oklab,var(--primary)_34%,transparent),transparent_66%)] blur-2xl" />
        <div className="absolute -left-[18%] bottom-[-20%] size-[36rem] rounded-full bg-[radial-gradient(circle_at_center,rgba(240,179,92,0.16),transparent_66%)] blur-2xl" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-background" />
      </div>

      <div className="container-page relative w-full">
        <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-8">
          {/* Copy */}
          <div className="order-2 lg:order-1 lg:col-span-7">
            {preview && !profile.is_published ? (
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-warning/35 bg-warning/10 px-3 py-1 text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-warning">
                Draft profile — public visitors currently see the “coming soon” page
              </div>
            ) : null}
            {profile.availability_label ? (
              <div className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-border bg-card/60 px-3.5 py-1.5 text-xs font-semibold text-foreground shadow-xs backdrop-blur">
                <span className="relative flex size-2">
                  {profile.availability_status ? (
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                  ) : null}
                  <span
                    className={`relative inline-flex size-2 rounded-full ${
                      profile.availability_status ? 'bg-emerald-500' : 'bg-muted-foreground/60'
                    }`}
                  />
                </span>
                {profile.availability_label}
              </div>
            ) : null}

            <p className="mb-4 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.22em] text-primary-ink">
              <span className="h-px w-7 bg-primary/50" aria-hidden="true" />
              {t('hero.greeting')}
            </p>

            <h1 className="font-display text-[clamp(3rem,8.4vw,6.3rem)] font-semibold leading-[0.91] tracking-[-0.045em] text-foreground">
              {profile.full_name}
            </h1>

            <div className="mt-6 flex min-h-8 items-center font-mono text-base text-primary-ink sm:text-lg">
              <span aria-label={profile.professional_title}>{typed}</span>
              <span aria-hidden="true" className="ml-1 inline-block h-[1.15em] w-[2px] animate-caret bg-primary-ink align-middle" />
            </div>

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
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <span className="hidden h-px w-8 bg-border sm:block" aria-hidden="true" />
                <span className="sr-only">{t('hero.socials')}</span>
                <SocialLinks links={socials} />
              </div>
            ) : null}
          </div>

          {/* Portrait composition */}
          <div className="order-1 lg:order-2 lg:col-span-5">
            <div className="relative mx-auto w-full max-w-[24rem] sm:max-w-[27rem] lg:max-w-[28rem]">
              <div
                aria-hidden="true"
                className="absolute -inset-8 -z-10 rounded-[3.5rem] bg-[radial-gradient(circle_at_60%_35%,color-mix(in_oklab,var(--primary)_40%,transparent),transparent_65%)] blur-2xl"
              />
              <div
                aria-hidden="true"
                className="absolute -right-5 top-16 -z-10 size-28 rounded-full border border-dashed border-primary/35 sm:-right-8"
              />
              <div
                aria-hidden="true"
                className="absolute -left-3 bottom-20 -z-10 size-16 rounded-2xl border border-border bg-card/50 backdrop-blur-sm"
              />

              <div className="relative overflow-hidden rounded-t-[11rem] rounded-b-[2.25rem] border border-border/80 bg-muted shadow-lift">
                <div className="relative aspect-[4/5] w-full overflow-hidden">
                  {profile.profile_image_url && failedImageUrl !== profile.profile_image_url ? (
                    <img
                      src={profile.profile_image_url}
                      alt={`${t('hero.portraitAlt')} ${profile.full_name}`}
                      className="size-full object-cover object-center"
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      onError={() => setFailedImageUrl(profile.profile_image_url)}
                    />
                  ) : (
                    <div className="relative flex size-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,color-mix(in_oklab,var(--primary)_55%,#101511),#0d120f_72%)]">
                      <div className="dot-pattern absolute inset-0 opacity-25" aria-hidden="true" />
                      <div className="relative text-center text-white">
                        <span className="font-display text-[7rem] font-semibold leading-none tracking-tight sm:text-[8.5rem]">
                          {getInitials(profile.full_name)}
                        </span>
                        <Sparkles className="mx-auto mt-3 size-6 text-white/55" aria-hidden="true" />
                      </div>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/45 to-transparent" />
                </div>
              </div>

              {/* Floating glass chips */}
              <div className="glass-strong absolute -bottom-5 left-0 flex max-w-[15rem] items-center gap-3 rounded-2xl p-3.5 shadow-lift sm:-left-6">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Sparkles className="size-[1.15rem]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {profile.availability_status ? (profile.availability_label || profile.professional_title) : profile.professional_title}
                  </p>
                  <p className="truncate text-sm font-semibold text-foreground">
                    {profile.location || firstName}
                  </p>
                </div>
              </div>

              {stat ? (
                <div className="glass-strong absolute -right-2 top-10 hidden rounded-2xl px-4 py-3 text-right shadow-lift sm:block lg:-right-7">
                  <p className="font-display text-2xl font-semibold leading-none text-foreground">{stat.value}</p>
                  <p className="mt-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {stat.label}
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {scrollTarget ? (
          <a
            href={`#${scrollTarget}`}
            className="group absolute -bottom-2 left-1/2 hidden -translate-x-1/2 items-center gap-2 font-mono text-[0.68rem] uppercase tracking-[0.22em] text-muted-foreground transition-colors hover:text-foreground lg:flex"
          >
            <span className="flex size-8 items-center justify-center rounded-full border border-border bg-card/50 transition-transform group-hover:translate-y-0.5">
              <ArrowDown className="size-3.5" aria-hidden="true" />
            </span>
            {t('hero.scroll')}
          </a>
        ) : null}
      </div>
    </section>
  )
}
