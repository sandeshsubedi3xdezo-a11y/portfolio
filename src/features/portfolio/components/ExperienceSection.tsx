import { Briefcase, Building2, CheckCircle2, MapPin } from 'lucide-react'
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
}

export function ExperienceSection({ experiences, index, label, preview = false }: ExperienceSectionProps) {
  const { t, locale } = useI18n()
  const items = experiences
    .filter((item) => preview || item.is_published)
    .sort((a, b) => a.display_order - b.display_order)
  if (items.length === 0) return null

  return (
    <SectionShell id="experience" index={index} label={label} description={t('section.experience')}>
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute bottom-2 left-[6px] top-2 w-px bg-gradient-to-b from-primary/60 via-border to-transparent md:left-[12rem]"
        />
        <ol className="space-y-7">
          {items.map((item, i) => (
            <li key={item.id} className="relative pl-8 md:grid md:grid-cols-[11rem_1fr] md:gap-8 md:pl-0">
              <span
                aria-hidden="true"
                className="absolute left-0 top-7 size-[13px] rounded-full border-[3px] border-background bg-primary shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_18%,transparent)] md:left-[calc(12rem-6px)]"
              />
              <Reveal delay={Math.min(i * 60, 240)} className="md:pt-6 md:text-right">
                <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-foreground">
                  {formatDateRange(item.start_date, item.is_current ? null : item.end_date, locale, t('date.present'))}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 md:justify-end">
                  {item.employment_type ? (
                    <span className="rounded-full border border-border bg-card/60 px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wider text-muted-foreground">
                      {item.employment_type}
                    </span>
                  ) : null}
                  {item.is_current ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/12 px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wider text-primary-ink">
                      <span className="size-1.5 rounded-full bg-primary-ink" aria-hidden="true" />
                      {t('experience.current')}
                    </span>
                  ) : null}
                  {preview && !item.is_published ? (
                    <span className="rounded-full border border-warning/30 bg-warning/10 px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wider text-warning">
                      Draft
                    </span>
                  ) : null}
                </div>
              </Reveal>

              <Reveal delay={Math.min(i * 60 + 40, 280)}>
                <article className="group rounded-2xl border border-border bg-card/70 p-5 backdrop-blur transition-all duration-300 hover:border-primary/30 hover:bg-card hover:shadow-soft sm:p-7">
                  <div className="flex items-start gap-4">
                    <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-background text-primary-ink">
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
                      <h3 className="font-display text-2xl font-semibold leading-tight tracking-[-0.02em] text-foreground">
                        {item.position}
                      </h3>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-primary-ink">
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

                  {item.description ? <RichText text={item.description} className="mt-5 text-[0.95rem]" /> : null}

                  {item.responsibilities.length > 0 ? (
                    <div className="mt-5">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        {t('experience.contributions')}
                      </p>
                      <ul className="mt-3 grid gap-2.5">
                        {item.responsibilities.map((line, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 text-[0.93rem] leading-relaxed text-foreground/85">
                            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary-ink" aria-hidden="true" />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {item.technologies.length > 0 ? (
                    <div className="mt-6 flex flex-wrap gap-1.5 border-t border-border/70 pt-5">
                      {item.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-lg bg-muted px-2.5 py-1 font-mono text-[0.7rem] font-medium text-muted-foreground"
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
