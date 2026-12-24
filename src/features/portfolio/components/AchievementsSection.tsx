import { useMemo } from 'react'
import {
  ExternalLink,
  Heart,
  HeartHandshake,
  Medal,
  Rocket,
  Sparkles,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import type { TranslationKey } from '@/i18n/translations'
import { cn, formatDate, isSafeHttpUrl } from '@/lib/utils'
import { Reveal } from '@/components/shared/States'
import { RichText } from './RichText'
import { SectionShell } from './SectionShell'
import type { Achievement, AchievementCategory } from '@/types/portfolio'

interface AchievementsSectionProps {
  achievements: Achievement[]
  index: number
  label: string
  preview?: boolean
}

const CATEGORY_ICONS: Record<AchievementCategory, LucideIcon> = {
  award: Trophy,
  competition: Medal,
  hackathon: Rocket,
  leadership: Users,
  volunteering: HeartHandshake,
  community: Heart,
  other: Sparkles,
}

const CATEGORY_LABEL_KEYS: Record<AchievementCategory, TranslationKey> = {
  award: 'achievements.award',
  competition: 'achievements.competition',
  hackathon: 'achievements.hackathon',
  leadership: 'achievements.leadership',
  volunteering: 'achievements.volunteering',
  community: 'achievements.community',
  other: 'achievements.other',
}

export function AchievementsSection({ achievements, index, label, preview = false }: AchievementsSectionProps) {
  const { t, locale } = useI18n()

  const items = useMemo(
    () =>
      achievements
        .filter((item) => preview || item.is_published)
        .sort((a, b) => a.display_order - b.display_order),
    [achievements, preview],
  )

  if (items.length === 0) return null

  return (
    <SectionShell id="achievements" index={index} label={label} description={t('section.achievements')}>
      <div className="grid gap-6 md:grid-cols-2">
        {items.map((item, i) => {
          const CategoryIcon = CATEGORY_ICONS[item.category] ?? Sparkles
          const categoryLabel = t(CATEGORY_LABEL_KEYS[item.category] ?? 'achievements.other')
          return (
            <Reveal key={item.id} delay={Math.min(i * 70, 280)} className="h-full">
              <article
                className={cn(
                  'group flex h-full flex-col overflow-hidden rounded-[1.6rem] border border-border bg-card/75 backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-soft',
                  preview && !item.is_published && 'border-dashed',
                )}
              >
                {item.image_url ? (
                  <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border/70 bg-muted">
                    <img
                      src={item.image_url}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none'
                      }}
                      className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                ) : null}

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-primary-ink">
                      <CategoryIcon className="size-3.5" aria-hidden="true" />
                      {categoryLabel}
                    </span>
                    <div className="flex items-center gap-2">
                      {preview && !item.is_published ? (
                        <span className="rounded-full border border-warning/30 bg-warning/10 px-2.5 py-1 text-[0.64rem] font-semibold uppercase tracking-wider text-warning">
                          Draft
                        </span>
                      ) : null}
                      {item.date ? (
                        <span className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-muted-foreground">
                          {formatDate(item.date, locale, { year: 'numeric', month: 'short' })}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <h3 className="mt-4 font-display text-[1.55rem] font-semibold leading-[1.1] tracking-[-0.025em] text-foreground">
                    {item.title}
                  </h3>
                  {item.organization ? (
                    <p className="mt-1.5 text-sm font-medium text-muted-foreground">{item.organization}</p>
                  ) : null}

                  {item.description ? (
                    <RichText text={item.description} className="mt-4 text-[0.94rem]" />
                  ) : null}

                  {isSafeHttpUrl(item.external_url) ? (
                    <div className="mt-auto pt-5">
                      <a
                        href={item.external_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-ink transition-colors hover:text-foreground"
                      >
                        {t('achievements.view')}
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  ) : null}
                </div>
              </article>
            </Reveal>
          )
        })}
      </div>
    </SectionShell>
  )
}
