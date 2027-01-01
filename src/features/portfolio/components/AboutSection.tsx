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
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
        {/* Story */}
        <div className="order-1 lg:order-2 lg:col-span-7">
          {preview && !about.is_published ? (
            <span className="mb-4 inline-flex rounded-md border border-warning/40 bg-warning/10 px-2.5 py-1 font-mono text-[0.64rem] font-semibold uppercase tracking-[0.1em] text-warning">
              Draft section
            </span>
          ) : null}
          {about.heading ? (
            <Reveal>
              <p className="max-w-[30ch] font-display text-[clamp(1.7rem,3.2vw,2.35rem)] font-bold leading-[1.15] tracking-[-0.025em] text-foreground">
                {about.heading}
              </p>
            </Reveal>
          ) : null}

          <Reveal delay={80}>
            <RichText
              text={about.bio}
              className={cn('max-w-[64ch] text-[1rem] leading-[1.75] sm:text-[1.04rem]', about.heading && 'mt-6')}
            />
          </Reveal>

          {about.background ? (
            <Reveal delay={140}>
              <div className="mt-10 rounded-xl border border-border bg-card p-5 sm:p-6">
                <div className="flex items-center gap-3 text-sm font-semibold text-foreground">
                  <span className="flex size-8 items-center justify-center rounded-lg border border-border bg-background text-primary-ink">
                    <Briefcase className="size-4" aria-hidden="true" />
                  </span>
                  {t('about.background')}
                </div>
                <RichText text={about.background} className="mt-4 max-w-[62ch] text-[0.96rem]" />
              </div>
            </Reveal>
          ) : null}

          {about.interests.length > 0 ? (
            <Reveal delay={200}>
              <div className="mt-10">
                <div className="mb-4 flex items-center gap-3 text-sm font-semibold text-foreground">
                  <span className="flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
                    <Heart className="size-4" aria-hidden="true" />
                  </span>
                  {t('about.interests')}
                </div>
                <ul className="flex flex-wrap gap-2">
                  {about.interests.map((interest, i) => (
                    <li
                      key={`${interest}-${i}`}
                      className="rounded-md border border-border bg-card px-3 py-1.5 text-[0.82rem] font-medium text-foreground/90"
                    >
                      {interest}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ) : null}
        </div>

        {/* Visual */}
        <Reveal className="order-2 lg:order-1 lg:col-span-5">
          <div className="mx-auto max-w-md lg:sticky lg:top-28">
            <div className="rounded-xl border border-border bg-card p-2">
              <div className="flex items-center justify-between gap-2 px-1 pb-2 pt-0.5 font-mono text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                <span>Profile / 02</span>
                <span>{t('about.photoAlt')}</span>
              </div>
              <div className="relative aspect-[4/5] overflow-hidden rounded-lg border border-border bg-muted">
                {about.image_url ? (
                  <img
                    src={about.image_url}
                    alt={t('about.photoAlt')}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover object-center"
                  />
                ) : (
                  <div className="flex size-full flex-col items-center justify-center px-6 text-center">
                    <span className="font-display text-6xl font-extrabold leading-none tracking-[-0.04em] text-foreground/80">
                      {label.slice(0, 2)}
                    </span>
                    <p className="mt-5 max-w-[13rem] font-display text-lg font-bold leading-snug text-foreground">
                      {about.heading || label}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {stats.length > 0 ? (
              <dl className={cn('mt-4 grid gap-3', stats.length === 3 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2')}>
                {stats.slice(0, 4).map((stat) => (
                  <div
                    key={stat.id}
                    className={cn(
                      'rounded-xl border border-border bg-card px-4 py-4',
                      stats.length === 3 && 'last:col-span-2 sm:last:col-span-1',
                    )}
                  >
                    <dd className="font-display text-[1.7rem] font-extrabold leading-none tracking-[-0.03em] text-foreground">
                      {stat.value}
                    </dd>
                    <dt className="mt-2 font-mono text-[0.6rem] font-semibold uppercase leading-snug tracking-[0.1em] text-muted-foreground">
                      {stat.label}
                    </dt>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        </Reveal>
      </div>
    </SectionShell>
  )
}
