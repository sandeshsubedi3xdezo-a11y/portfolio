import { useMemo, useState } from 'react'
import { DynamicIcon } from '@/lib/icons'
import { cn } from '@/lib/utils'
import { useI18n } from '@/i18n/I18nProvider'
import { Reveal } from '@/components/shared/States'
import type { Skill, SkillCategory } from '@/types/portfolio'
import { SectionShell } from './SectionShell'

interface SkillsSectionProps {
  categories: SkillCategory[]
  skills: Skill[]
  index: number
  label: string
  preview?: boolean
  bare?: boolean
}

interface SkillGroup {
  key: string
  id: string | null
  name: string
  description: string
  items: Skill[]
}

function SkillCard({ skill, preview }: { skill: Skill; preview: boolean }) {
  return (
    <div
      className={cn(
        'flex h-full flex-col rounded-2xl border border-border/70 bg-card p-4 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40',
        preview && !skill.is_visible && 'border-dashed opacity-70',
      )}
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-background text-primary-ink">
          {skill.icon_url ? (
            <img src={skill.icon_url} alt="" className="size-full object-cover" loading="lazy" decoding="async" />
          ) : (
            <DynamicIcon name={skill.icon} className="size-[1.15rem]" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h4 className="truncate text-sm font-semibold text-foreground">{skill.name}</h4>
          {skill.proficiency !== null ? (
            <p className="mt-0.5 font-mono text-[0.68rem] uppercase tracking-wider text-muted-foreground">
              {skill.proficiency}%
            </p>
          ) : (
            <p className="mt-0.5 truncate font-mono text-[0.68rem] uppercase tracking-wider text-muted-foreground/70">
              {skill.icon || 'skill'}
            </p>
          )}
        </div>
        {preview && !skill.is_visible ? (
          <span className="rounded-full border border-warning/35 bg-warning/10 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wider text-warning">
            Hidden
          </span>
        ) : null}
      </div>
      {skill.proficiency !== null ? (
        <div
          className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label={`${skill.name} proficiency`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={skill.proficiency}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-700"
            style={{ width: `${Math.max(3, Math.min(100, skill.proficiency))}%` }}
          />
        </div>
      ) : null}
    </div>
  )
}

export function SkillsSection({
  categories,
  skills,
  index,
  label,
  preview = false,
  bare = false,
}: SkillsSectionProps) {
  const { t } = useI18n()
  const groups = useMemo<SkillGroup[]>(() => {
    const visibleCategories = categories
      .filter((c) => preview || c.is_visible)
      .sort((a, b) => a.display_order - b.display_order)
    const visibleSkills = skills.filter((s) => preview || s.is_visible)
    const categoryIds = new Set(visibleCategories.map((c) => c.id))
    const result: SkillGroup[] = visibleCategories
      .map((category) => ({
        key: category.id,
        id: category.id,
        name: category.name,
        description: category.description,
        items: visibleSkills
          .filter((skill) => skill.category_id === category.id)
          .sort((a, b) => a.display_order - b.display_order),
      }))
      .filter((group) => group.items.length > 0)
    const uncategorized = visibleSkills.filter((skill) => !skill.category_id || !categoryIds.has(skill.category_id))
    if (uncategorized.length > 0) {
      result.push({
        key: 'other',
        id: null,
        name: t('skills.other'),
        description: '',
        items: uncategorized,
      })
    }
    return result
  }, [categories, skills, preview, t])

  const [active, setActive] = useState<string>('all')
  const activeGroups = active === 'all' ? groups : groups.filter((g) => g.key === active)
  const validActive = active === 'all' || groups.some((g) => g.key === active) ? active : 'all'
  if (groups.length === 0) return null

  const tabClass = (selected: boolean) =>
    cn(
      'inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-colors',
      selected
        ? 'border-primary bg-primary text-primary-foreground shadow-glow'
        : 'border-border/70 bg-card/70 text-muted-foreground hover:border-primary/40 hover:text-foreground',
    )

  return (
    <SectionShell
      id="skills"
      index={index}
      label={label}
      description={t('section.skills')}
      className="bg-muted/30"
      bare={bare}
    >
      {groups.length > 1 ? (
        <Reveal>
          <div className="-mt-1 mb-9 flex flex-wrap gap-2" role="tablist" aria-label="Skill categories">
            <button
              type="button"
              role="tab"
              aria-selected={validActive === 'all'}
              onClick={() => setActive('all')}
              className={tabClass(validActive === 'all')}
            >
              {t('skills.all')}
              <span className="font-mono text-[0.68rem] opacity-70">
                {skills.filter((s) => preview || s.is_visible).length}
              </span>
            </button>
            {groups.map((group) => (
              <button
                key={group.key}
                type="button"
                role="tab"
                aria-selected={validActive === group.key}
                onClick={() => setActive(group.key)}
                className={tabClass(validActive === group.key)}
              >
                {group.name}
                <span className="font-mono text-[0.68rem] opacity-70">{group.items.length}</span>
              </button>
            ))}
          </div>
        </Reveal>
      ) : null}

      <div className="space-y-12">
        {(validActive === 'all' ? groups : activeGroups).map((group) => (
          <div key={group.key}>
            <Reveal>
              <div className="mb-5 flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                <h3 className="font-display text-2xl font-bold tracking-tight text-foreground">{group.name}</h3>
                {group.description ? (
                  <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-right">
                    {group.description}
                  </p>
                ) : null}
              </div>
            </Reveal>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map((skill, i) => (
                <Reveal key={skill.id} delay={Math.min(i * 35, 210)} className="h-full">
                  <SkillCard skill={skill} preview={preview} />
                </Reveal>
              ))}
            </div>
          </div>
        ))}
      </div>
    </SectionShell>
  )
}
