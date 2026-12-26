import { Briefcase, Heart } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { cn } from '@/lib/utils'
import { Reveal } from '@/components/shared/States'
import type { About } from '@/types/portfolio'
import { RichText } from './RichText'
import { SectionShell } from './SectionShell'

interface AboutSectionProps {
  about: About
  index: number
  label: string
  preview?: boolean
  bare?: boolean
}

export function AboutSection({ about, index, label, preview = false, bare = false }: AboutSectionProps) {
  const { t } = useI18n()
  const stats = about.stats ?? []

  return (
    <SectionShell id="about" index={index} label={label} description={t('section.about')} bare={bare}>
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        {/* Visual */}
        <Reveal className="order-2 lg:order-1 lg:col-span-5">
          <div className="relative mx-auto max-w-md lg:sticky lg:top-28">
            <div
              aria-hidden="true"
              className="absolute -bottom-4 -right-4 -z-10 size-full rounded-[2.25rem] border border-primary/25 bg-sun/20"
            />
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-border/70 bg-card p-2.5 shadow-soft">
              <div className="relative size-full overflow-hidden rounded-[1.6rem] bg-muted">
                {about.image_url ? (
                  <img
                    src={about.image_url}
                    alt={t('about.photoAlt')}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="flex size-full flex-col items-center justify-center bg-gradient-to-br from-primary/15 via-muted to-sun/25 px-6 text-center">
                    <span className="font-display text-6xl font-extrabold leading-none text-primary-ink/80">
                      {label.slice(0, 2)}
                    </span>
                    <span className="mt-5 h-1 w-10 rounded-full bg-sun" aria-hidden="true" />
                    <p className="mt-4 max-w-[13rem] font-display text-xl font-bold leading-snug text-foreground">
                      {about.heading || label}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {stats.length > 0 ? (
              <div className="mt-6 grid grid-cols-2 gap-3">
                {stats.slice(0, 4).map((stat) => (
                  <div
                    key={stat.id}
                    className="rounded-2xl border border-border/70 bg-card px-4 py-4 shadow-soft"
                  >
                    <p className="font-display text-2xl font-extrabold leading-none tracking-tight text-primary-ink sm:text-[1.8rem]">
                      {stat.value}
                    </p>
                    <p className="mt-1.5 text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </Reveal>

        {/* Story */}
        <div className="order-1 lg:order-2 lg:col-span-7">
          {preview && !about.is_published ? (
            <span className="mb-4 inline-flex rounded-full border border-warning/40 bg-warning/10 px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-warning">
              Draft section
            </span>
          ) : null}
          {about.heading ? (
            <Reveal>
              <p className="font-display text-2xl font-bold leading-snug tracking-[-0.02em] text-foreground sm:text-[1.9rem]">
                {about.heading}
              </p>
            </Reveal>
          ) : null}

          <Reveal delay={80}>
            <RichText text={about.bio} className={cn('text-[0.98rem] sm:text-base', about.heading && 'mt-6')} />
          </Reveal>

          {about.background ? (
            <Reveal delay={140}>
              <div className="mt-9 rounded-2xl border border-border/70 bg-card px-5 py-5 shadow-soft sm:px-6">
                <div className="flex items-center gap-2.5 text-sm font-semibold uppercase tracking-[0.1em] text-foreground">
                  <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary-ink">
                    <Briefcase className="size-4" aria-hidden="true" />
                  </span>
                  {t('about.background')}
                </div>
                <RichText text={about.background} className="mt-4 text-[0.95rem]" />
              </div>
            </Reveal>
          ) : null}

          {about.interests.length > 0 ? (
            <Reveal delay={200}>
              <div className="mt-9">
                <div className="mb-4 flex items-center gap-2.5 text-sm font-semibold uppercase tracking-[0.1em] text-foreground">
                  <span className="flex size-8 items-center justify-center rounded-full bg-sun/35 text-foreground">
                    <Heart className="size-4" aria-hidden="true" />
                  </span>
                  {t('about.interests')}
                </div>
                <ul className="flex flex-wrap gap-2">
                  {about.interests.map((interest, i) => (
                    <li
                      key={`${interest}-${i}`}
                      className="rounded-full border border-border/70 bg-card px-3.5 py-1.5 text-sm font-medium text-foreground/90"
                    >
                      {interest}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ) : null}
        </div>
      </div>
    </SectionShell>
  )
}
