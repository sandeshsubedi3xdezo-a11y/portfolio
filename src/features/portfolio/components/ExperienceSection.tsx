import { Briefcase, Building2, Check, MapPin } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { formatDateRange } from '@/lib/utils'
import { Reveal } from '@/components/shared/States'
import { RichText } from './RichText'
import { SectionShell } from './SectionShell'
import type { Experience } from '@/types/portfolio'

interface ExperienceSectionProps {
  experiences: Experience[]
  index: number
  label: string
  preview?: boolean
  bare?: boolean
}

export function ExperienceSection({
  experiences,
  index,
  label,
  preview = false,
  bare = false,
}: ExperienceSectionProps) {
  const { t, locale } = useI18n()
  const items = experiences
    .filter((item) => preview || item.is_published)
    .sort((a, b) => a.display_order - b.display_order)
  if (items.length === 0) return null

  return (
    <SectionShell id="experience" index={index} label={label} description={t('section.experience')} bare={bare}>
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute bottom-4 left-[5px] top-3 w-px bg-border md:left-[11.5rem]"
        />
        <ol className="space-y-8">
          {items.map((item, i) => (
            <li key={item.id} className="relative pl-8 md:grid md:grid-cols-[11rem_1fr] md:gap-9 md:pl-0">
              <span
                aria-hidden="true"
                className="absolute left-0 top-7 size-[11px] rounded-[2px] border border-background bg-primary md:left-[calc(11.5rem-5px)]"
              />
              <Reveal delay={Math.min(i * 60, 240)} className="md:pt-6 md:text-right">
                <p className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-foreground">
                  {formatDateRange(item.start_date, item.is_current ? null : item.end_date, locale, t('date.present'))}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 md:justify-end">
                  {item.employment_type ? (
                    <span className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                      {item.employment_type}
                    </span>
                  ) : null}
                  {item.is_current ? (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-primary-ink">
                      <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                      {t('experience.current')}
                    </span>
                  ) : null}
                  {preview && !item.is_published ? (
                    <span className="rounded-md border border-warning/40 bg-warning/10 px-2 py-0.5 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-warning">
                      Draft
                    </span>
                  ) : null}
                </div>
              </Reveal>

              <Reveal delay={Math.min(i * 60 + 40, 280)}>
                <article className="rounded-xl border border-border bg-card p-5 transition-colors duration-200 hover:border-foreground/20 sm:p-7">
                  <div className="flex items-start gap-4">
                    <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-background text-primary-ink">
                      {item.company_logo_url ? (
                        <img
                          src={item.company_logo_url}
                          alt={`${item.company_name} logo`}
                          loading="lazy"
                          decoding="async"
                          className="size-full object-contain p-1.5"
                        />
                      ) : (
                        <Building2 className="size-5" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-[1.5rem] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[1.65rem]">
                        {item.position}
                      </h3>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                        <span className="inline-flex items-center gap-1.5 font-medium text-primary-ink">
                          <Briefcase className="size-3.5" aria-hidden="true" />
                          {item.company_name}
                        </span>
                        {item.location ? (
                          <span className="inline-flex items-center gap-1 text-muted-foreground">
                            <MapPin className="size-3.5" aria-hidden="true" />
                            {item.location}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {item.description ? <RichText text={item.description} className="mt-5 text-[0.96rem]" /> : null}

                  {item.responsibilities.length > 0 ? (
                    <div className="mt-5">
                      <p className="eyebrow">{t('experience.contributions')}</p>
                      <ul className="mt-3 grid gap-2.5">
                        {item.responsibilities.map((line, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 text-[0.94rem] leading-[1.65] text-foreground/85">
                            <Check className="mt-1 size-3.5 shrink-0 text-primary-ink" aria-hidden="true" />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {item.technologies.length > 0 ? (
                    <div className="mt-6 flex flex-wrap gap-1.5 border-t border-border pt-5">
                      {item.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-border bg-background px-2.5 py-1 font-mono text-[0.64rem] font-medium text-muted-foreground"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </article>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </SectionShell>
  )
}
