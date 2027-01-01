import { GraduationCap } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { formatYearRange } from '@/lib/utils'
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

function EducationCard({
  item,
  featured,
  preview,
  locale,
}: {
  item: Education
  featured: boolean
  preview: boolean
  locale: string
}) {
  const { t } = useI18n()
  const period = formatYearRange(item.start_date, item.end_date, locale, t('date.present'))
  const draft = preview && !item.is_published
  const iconWrap = featured
    ? 'flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-primary/20 bg-primary/10 text-primary-ink'
    : 'flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-background text-primary-ink'
  const icon = item.institution_logo_url ? (
    <img
      src={item.institution_logo_url}
      alt={`${item.institution_name} logo`}
      loading="lazy"
      decoding="async"
      className="size-full object-contain p-1.5"
    />
  ) : (
    <GraduationCap className={featured ? 'size-5' : 'size-[1.15rem]'} aria-hidden="true" />
  )

  if (featured) {
    return (
      <article className="relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card p-6 transition-colors duration-200 hover:border-primary/35 sm:p-8">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-primary/80" />
        {draft ? (
          <span className="mb-4 w-fit rounded-md border border-warning/40 bg-warning/10 px-2 py-1 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-warning">
            Draft
          </span>
        ) : null}

        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4 sm:gap-5">
            <span className={iconWrap}>{icon}</span>
            <div className="min-w-0">
              <p className="font-mono text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {period}
              </p>
              <h3 className="mt-2 font-display text-[clamp(1.75rem,3vw,2.3rem)] font-extrabold leading-[1.08] tracking-[-0.025em] text-foreground">
                {item.degree}
              </h3>
            </div>
          </div>
          {item.grade ? (
            <div className="shrink-0 sm:text-right">
              <p className="font-mono text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {t('education.grade')}
              </p>
              <p className="mt-1.5 inline-flex rounded-md border border-primary/25 bg-primary/10 px-2.5 py-1 font-mono text-sm font-semibold text-primary-ink">
                {item.grade}
              </p>
            </div>
          ) : null}
        </div>

        <dl className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-2 sm:gap-6 sm:pl-[4.25rem]">
          <div>
            <dt className="font-mono text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {t('education.institution')}
            </dt>
            <dd className="mt-1.5 text-[0.98rem] font-semibold leading-snug text-foreground">
              {item.institution_name}
            </dd>
          </div>
          {item.field_of_study ? (
            <div>
              <dt className="font-mono text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {t('education.field')}
              </dt>
              <dd className="mt-1.5 text-[0.95rem] leading-snug text-foreground/85">{item.field_of_study}</dd>
            </div>
          ) : null}
        </dl>

        {item.description ? (
          <RichText
            text={item.description}
            className="mt-5 max-w-[64ch] text-[0.95rem] sm:pl-[4.25rem]"
          />
        ) : null}
      </article>
    )
  }

  return (
    <article className="flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-colors duration-200 hover:border-primary/35 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <span className={iconWrap}>{icon}</span>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {draft ? (
            <span className="rounded-md border border-warning/40 bg-warning/10 px-2 py-1 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-warning">
              Draft
            </span>
          ) : null}
          {item.grade ? (
            <span className="rounded-md border border-primary/25 bg-primary/10 px-2.5 py-1 font-mono text-[0.66rem] font-semibold text-primary-ink">
              {item.grade}
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-5 flex flex-1 flex-col">
        <p className="font-mono text-[0.64rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {period}
        </p>
        <h3 className="mt-2 font-display text-[1.35rem] font-bold leading-[1.2] tracking-[-0.02em] text-foreground">
          {item.degree}
        </h3>
        <dl className="mt-4 grid flex-1 content-start gap-3 border-t border-border pt-4">
          <div>
            <dt className="font-mono text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {t('education.institution')}
            </dt>
            <dd className="mt-1 text-sm font-medium leading-snug text-foreground/90">{item.institution_name}</dd>
          </div>
          {item.field_of_study ? (
            <div>
              <dt className="font-mono text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {t('education.field')}
              </dt>
              <dd className="mt-1 text-sm leading-snug text-muted-foreground">{item.field_of_study}</dd>
            </div>
          ) : null}
        </dl>
        {item.description ? (
          <RichText text={item.description} className="mt-4 text-[0.92rem]" />
        ) : null}
      </div>
    </article>
  )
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

  const [lead, ...rest] = items

  return (
    <SectionShell
      id="education"
      index={index}
      label={label}
      description={t('section.education')}
      bare={bare}
    >
      <div className="grid gap-5">
        <Reveal delay={0} className="h-full">
          <EducationCard item={lead} featured preview={preview} locale={locale} />
        </Reveal>

        {rest.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2">
            {rest.map((item, i) => (
              <Reveal key={item.id} delay={Math.min((i + 1) * 70, 280)} className="h-full">
                <EducationCard item={item} featured={false} preview={preview} locale={locale} />
              </Reveal>
            ))}
          </div>
        ) : null}
      </div>
    </SectionShell>
  )
}
