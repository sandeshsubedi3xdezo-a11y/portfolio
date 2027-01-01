import { GraduationCap } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { formatDateRange } from '@/lib/utils'
import { Reveal } from '@/components/shared/States'
import { RichText } from './RichText'
import { SectionShell } from './SectionShell'
import type { Education } from '@/types/portfolio'

interface EducationSectionProps {
  education: Education[]
  index: number
  label: string
  preview?: boolean
  bare?: boolean
}

export function EducationSection({
  education,
  index,
  label,
  preview = false,
  bare = false,
}: EducationSectionProps) {
  const { t, locale } = useI18n()
  const items = education
    .filter((item) => preview || item.is_published)
    .sort((a, b) => a.display_order - b.display_order)
  if (items.length === 0) return null

  return (
    <SectionShell
      id="education"
      index={index}
      label={label}
      description={t('section.education')}
      bare={bare}
    >
      <div className="grid gap-5 md:grid-cols-2">
        {items.map((item, i) => (
          <Reveal key={item.id} delay={Math.min(i * 70, 280)} className="h-full">
            <article className="flex h-full flex-col rounded-xl border border-border bg-card p-6 transition-colors duration-200 hover:border-foreground/20 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-background text-primary-ink">
                  {item.institution_logo_url ? (
                    <img
                      src={item.institution_logo_url}
                      alt={`${item.institution_name} logo`}
                      loading="lazy"
                      decoding="async"
                      className="size-full object-contain p-1.5"
                    />
                  ) : (
                    <GraduationCap className="size-5" aria-hidden="true" />
                  )}
                </span>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {preview && !item.is_published ? (
                    <span className="rounded-md border border-warning/40 bg-warning/10 px-2 py-1 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-warning">
                      Draft
                    </span>
                  ) : null}
                  {item.grade ? (
                    <span className="rounded-md border border-primary/25 bg-primary/10 px-2 py-1 font-mono text-[0.64rem] font-semibold text-primary-ink">
                      {item.grade}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="mt-5 flex-1">
                <p className="font-mono text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  {formatDateRange(item.start_date, item.end_date, locale, t('date.present'))}
                </p>
                <h3 className="mt-2.5 font-display text-[1.55rem] font-bold leading-[1.15] tracking-[-0.02em] text-foreground">
                  {item.degree}
                </h3>
                <p className="mt-1.5 text-sm font-medium text-muted-foreground">
                  {[item.field_of_study, item.institution_name].filter(Boolean).join(' · ')}
                </p>
                {item.description ? <RichText text={item.description} className="mt-4 text-[0.95rem]" /> : null}
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </SectionShell>
  )
}
