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
              className="absolute -bottom-3 -right-3 -z-10 size-full border border-primary/30"
            />
            <div className="relative aspect-[4/5] overflow-hidden border border-border bg-card p-2.5">
              <div className="relative size-full overflow-hidden border border-border bg-muted">
                {about.image_url ? (
                  <img
                    src={about.image_url}
                    alt={t('about.photoAlt')}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="flex size-full flex-col items-center justify-center px-6 text-center">
                    <span className="font-display text-6xl font-bold leading-none text-primary-ink/80">
                      {label.slice(0, 2)}
                    </span>
                    <span className="mt-5 h-px w-10 bg-primary/40" aria-hidden="true" />
                    <p className="mt-4 max-w-[13rem] font-display text-xl font-bold leading-snug text-foreground">
                      {about.heading || label}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {stats.length > 0 ? (
              <div className="mt-6 grid grid-cols-2 border-l border-t border-border bg-card">
                {stats.slice(0, 4).map((stat) => (
                  <div key={stat.id} className="border-b border-r border-border px-4 py-4">
                    <p className="font-display text-2xl font-bold leading-none tracking-tight text-primary-ink sm:text-[1.8rem]">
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
            <span className="mb-4 inline-flex border border-warning/40 bg-warning/10 px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-warning">
              Draft section
            </span>
          ) : null}
          {about.heading ? (
            <Reveal>
              <p className="font-display text-2xl font-bold leading-snug tracking-[-0.015em] text-foreground sm:text-[1.85rem]">
                {about.heading}
              </p>
            </Reveal>
          ) : null}

          <Reveal delay={80}>
            <RichText text={about.bio} className={cn('text-[0.98rem] sm:text-base', about.heading && 'mt-6')} />
          </Reveal>

          {about.background ? (
            <Reveal delay={140}>
              <div className="mt-9 border-l-2 border-primary bg-card px-5 py-5 sm:px-6">
                <div className="flex items-center gap-2.5 text-sm font-semibold uppercase tracking-[0.1em] text-foreground">
                  <Briefcase className="size-4 text-primary-ink" aria-hidden="true" />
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
                  <Heart className="size-4 text-primary-ink" aria-hidden="true" />
                  {t('about.interests')}
                </div>
                <ul className="flex flex-wrap gap-2">
                  {about.interests.map((interest, i) => (
                    <li
                      key={`${interest}-${i}`}
                      className="border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground/90"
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
