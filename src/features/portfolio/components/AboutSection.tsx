import { Briefcase, Heart, Sparkles } from 'lucide-react'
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
}

export function AboutSection({ about, index, label, preview = false }: AboutSectionProps) {
  const { t } = useI18n()
  const stats = about.stats ?? []

  return (
    <SectionShell id="about" index={index} label={label} description={t('section.about')}>
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        {/* Visual */}
        <Reveal className="order-2 lg:order-1 lg:col-span-5">
          <div className="relative mx-auto max-w-md lg:sticky lg:top-28">
            <div
              aria-hidden="true"
              className="absolute -bottom-4 -right-4 -z-10 h-full w-full rounded-[2.25rem] border border-primary/30"
            />
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-border bg-muted shadow-lift">
              {about.image_url ? (
                <img
                  src={about.image_url}
                  alt={t('about.photoAlt')}
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover"
                />
              ) : (
                <div className="relative flex size-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,color-mix(in_oklab,var(--primary)_45%,#101511),#0d120f_74%)]">
                  <div className="dot-pattern absolute inset-0 opacity-25" aria-hidden="true" />
                  <div className="relative text-center text-white">
                    <Sparkles className="mx-auto size-9 text-white/70" aria-hidden="true" />
                    <p className="mt-4 max-w-[13rem] font-display text-2xl font-medium leading-tight">
                      {about.heading || label}
                    </p>
                  </div>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 rounded-[2rem] ring-1 ring-inset ring-white/10" />
            </div>

            {stats.length > 0 ? (
              <div className="glass-strong relative z-10 -mt-10 mx-4 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border/70 shadow-lift sm:mx-6">
                {stats.slice(0, 4).map((stat) => (
                  <div key={stat.id} className="bg-card/80 px-4 py-4 backdrop-blur">
                    <p className="font-display text-2xl font-semibold leading-none tracking-tight text-foreground sm:text-3xl">
                      {stat.value}
                    </p>
                    <p className="mt-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.13em] text-muted-foreground">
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
            <span className="mb-4 inline-flex rounded-full border border-warning/30 bg-warning/10 px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wider text-warning">
              Draft section
            </span>
          ) : null}
          {about.heading ? (
            <Reveal>
              <p className="font-display text-2xl font-medium leading-snug tracking-[-0.02em] text-foreground sm:text-[1.9rem]">
                {about.heading}
              </p>
            </Reveal>
          ) : null}

          <Reveal delay={80}>
            <RichText text={about.bio} className="mt-6 text-[0.98rem] sm:text-base" />
          </Reveal>

          {about.background ? (
            <Reveal delay={140}>
              <div className="mt-9 rounded-2xl border border-border bg-card/65 p-5 backdrop-blur sm:p-6">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
                  <span className="flex size-8 items-center justify-center rounded-xl bg-primary/12 text-primary-ink">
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
                <div className="mb-4 flex items-center gap-2.5 text-sm font-semibold text-foreground">
                  <span className="flex size-8 items-center justify-center rounded-xl bg-[#f0b35c]/15 text-[#a85a0a] dark:text-[#f0b35c]">
                    <Heart className="size-4" aria-hidden="true" />
                  </span>
                  {t('about.interests')}
                </div>
                <ul className="flex flex-wrap gap-2">
                  {about.interests.map((interest, i) => (
                    <li
                      key={`${interest}-${i}`}
                      className={cn(
                        'rounded-full border border-border bg-card/60 px-3.5 py-1.5 text-sm font-medium text-foreground/85 backdrop-blur transition-colors hover:border-primary/40 hover:text-primary-ink',
                      )}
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
