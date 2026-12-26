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
                className="absolute left-0 top-7 size-3 rounded-full border-2 border-background bg-primary ring-4 ring-primary/15 md:left-[calc(11.5rem-5.5px)]"
              />
              <Reveal delay={Math.min(i * 60, 240)} className="md:pt-6 md:text-right">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-foreground">
                  {formatDateRange(item.start_date, item.is_current ? null : item.end_date, locale, t('date.present'))}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 md:justify-end">
                  {item.employment_type ? (
                    <span className="rounded-full border border-border/70 bg-card px-2.5 py-0.5 text-[0.64rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                      {item.employment_type}
                    </span>
                  ) : null}
                  {item.is_current ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[0.64rem] font-semibold uppercase tracking-[0.1em] text-primary-ink">
                      <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                      {t('experience.current')}
                    </span>
                  ) : null}
                  {preview && !item.is_published ? (
                    <span className="rounded-full border border-warning/40 bg-warning/10 px-2.5 py-0.5 text-[0.64rem] font-semibold uppercase tracking-[0.1em] text-warning">
                      Draft
                    </span>
                  ) : null}
                </div>
              </Reveal>

              <Reveal delay={Math.min(i * 60 + 40, 280)}>
                <article className="rounded-2xl border border-border/70 bg-card p-5 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 sm:p-7">
                  <div className="flex items-start gap-4">
                    <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-background text-primary-ink">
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
                      <h3 className="font-display text-2xl font-bold leading-tight tracking-[-0.015em] text-foreground">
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
                      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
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
                          className="rounded-full border border-border/70 bg-background px-2.5 py-1 font-mono text-[0.68rem] font-medium text-muted-foreground"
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
