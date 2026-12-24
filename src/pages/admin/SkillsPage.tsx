import { useState, type ChangeEvent } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Layers, LoaderCircle, Pencil, Plus, Trash2, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { useAdminRows, useDeleteRow, useSaveRow } from '@/features/admin/api'
import {
  skillCategorySchema,
  skillSchema,
  type SkillCategoryFormValues,
  type SkillFormValues,
} from '@/features/admin/schemas'
import {
  AdminErrorState,
  AdminPageHeader,
  Field,
  IconField,
  NONE_VALUE,
  StatusPill,
  SwitchField,
} from '@/features/admin/components/AdminUI'
import { MediaUploadField } from '@/features/admin/components/MediaUpload'
import { SortableList } from '@/features/admin/components/SortableList'
import { useSeo } from '@/hooks/useSeo'
import { getErrorMessage } from '@/lib/errors'
import { DynamicIcon, ICON_OPTIONS } from '@/lib/icons'
import { emptyToNull, slugify } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/States'
import type { Skill, SkillCategory } from '@/types/portfolio'

type DialogState =
  | { kind: 'category'; category: SkillCategory | null }
  | { kind: 'skill'; skill: Skill | null }

/* -------------------------------------------------------------------------- */
/* Category dialog                                                            */
/* -------------------------------------------------------------------------- */
function CategoryDialog({
  category,
  nextOrder,
  onClose,
}: {
  category: SkillCategory | null
  nextOrder: number
  onClose: () => void
}) {
  const save = useSaveRow<SkillCategory>('skill_categories')
  const [manualSlug, setManualSlug] = useState(Boolean(category))
  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SkillCategoryFormValues>({
    resolver: zodResolver(skillCategorySchema),
    defaultValues: {
      name: category?.name ?? '',
      slug: category?.slug ?? '',
      description: category?.description ?? '',
      is_visible: category?.is_visible ?? true,
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        id: category?.id,
        values: {
          name: values.name,
          slug: values.slug,
          description: values.description,
          is_visible: values.is_visible,
          ...(category ? {} : { display_order: nextOrder }),
        },
      })
      toast.success(category ? 'Category updated' : 'Category created')
      onClose()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  const pending = isSubmitting || save.isPending

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{category ? 'Edit category' : 'New skill category'}</DialogTitle>
        <DialogDescription>
          Categories group related skills on the public site, e.g. “Frontend”, “Design” or “Tools”.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="cat-name" error={errors.name?.message} required>
          <Input
            id="cat-name"
            placeholder="Frontend"
            {...register('name', {
              onChange: (event: ChangeEvent<HTMLInputElement>) => {
                if (!manualSlug) setValue('slug', slugify(event.target.value), { shouldValidate: true })
              },
            })}
          />
        </Field>
        <Field label="Slug" htmlFor="cat-slug" error={errors.slug?.message} hint="Lowercase, hyphens" required>
          <Input
            id="cat-slug"
            placeholder="frontend"
            className="font-mono text-xs"
            {...register('slug', { onChange: () => setManualSlug(true) })}
          />
        </Field>
      </div>

      <Field label="Description" htmlFor="cat-description" error={errors.description?.message} hint="Optional · max 300 chars">
        <Textarea id="cat-description" rows={2} placeholder="Interfaces, component systems and accessibility" {...register('description')} />
      </Field>

      <Controller
        control={control}
        name="is_visible"
        render={({ field }) => (
          <SwitchField
            label="Visible on the public site"
            description="Hidden categories also hide the skills assigned to them."
            checked={field.value}
            onCheckedChange={field.onChange}
          />
        )}
      />

      <p className="text-xs text-muted-foreground">
        Current slug preview: <code className="font-mono text-foreground">/{watch('slug') || '…'}</code>
      </p>

      <div className="flex justify-end gap-2 border-t border-border/70 pt-4">
        <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
          {category ? 'Save category' : 'Create category'}
        </Button>
      </div>
    </form>
  )
}

/* -------------------------------------------------------------------------- */
/* Skill dialog                                                               */
/* -------------------------------------------------------------------------- */
function SkillDialog({
  skill,
  categories,
  nextOrder,
  onClose,
}: {
  skill: Skill | null
  categories: SkillCategory[]
  nextOrder: number
  onClose: () => void
}) {
  const save = useSaveRow<Skill>('skills')
  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SkillFormValues>({
    resolver: zodResolver(skillSchema),
    defaultValues: {
      name: skill?.name ?? '',
      category_id:
        skill?.category_id && categories.some((category) => category.id === skill.category_id)
          ? skill.category_id
          : NONE_VALUE,
      icon: skill?.icon ?? '',
      icon_url: skill?.icon_url ?? '',
      proficiency: skill?.proficiency != null ? String(skill.proficiency) : '',
      is_visible: skill?.is_visible ?? true,
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        id: skill?.id,
        values: {
          name: values.name,
          category_id: values.category_id === NONE_VALUE ? null : values.category_id,
          icon: values.icon,
          icon_url: emptyToNull(values.icon_url),
          proficiency: values.proficiency === '' ? null : Number(values.proficiency),
          is_visible: values.is_visible,
          ...(skill ? {} : { display_order: nextOrder }),
        },
      })
      toast.success(skill ? 'Skill updated' : 'Skill added')
      onClose()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  const pending = isSubmitting || save.isPending
  const proficiencyPreview = Number(watch('proficiency'))
  const hasPreview = String(watch('proficiency')).trim() !== '' && Number.isFinite(proficiencyPreview)

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{skill ? 'Edit skill' : 'Add a skill'}</DialogTitle>
        <DialogDescription>Skills appear as cards grouped by category with optional proficiency bars.</DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Skill name" htmlFor="skill-name" error={errors.name?.message} required>
          <Input id="skill-name" placeholder="TypeScript" {...register('name')} />
        </Field>
        <Field label="Category" htmlFor="skill-category" error={errors.category_id?.message}>
          <Controller
            control={control}
            name="category_id"
            render={({ field }) => (
              <Select value={field.value || NONE_VALUE} onValueChange={field.onChange}>
                <SelectTrigger id="skill-category">
                  <SelectValue placeholder="No category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_VALUE}>No category</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Icon name" htmlFor="skill-icon" error={errors.icon?.message} hint="Lucide icon name">
          <Controller
            control={control}
            name="icon"
            render={({ field }) => (
              <IconField
                id="skill-icon"
                value={field.value}
                onChange={field.onChange}
                options={ICON_OPTIONS}
                placeholder="Code2"
              />
            )}
          />
        </Field>
        <Field
          label="Proficiency"
          htmlFor="skill-proficiency"
          error={errors.proficiency?.message}
          hint="0–100 · optional"
        >
          <Input id="skill-proficiency" type="number" inputMode="numeric" min={0} max={100} step={1} placeholder="85" {...register('proficiency')} />
        </Field>
      </div>

      {hasPreview ? (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-background/45 px-3.5 py-2.5">
          <span className="w-9 shrink-0 font-mono text-xs font-semibold text-primary-ink">
            {Math.min(100, Math.max(0, proficiencyPreview))}%
          </span>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <span
              className="block h-full rounded-full bg-primary"
              style={{ width: `${Math.min(100, Math.max(0, proficiencyPreview))}%` }}
            />
          </span>
        </div>
      ) : null}

      <Controller
        control={control}
        name="icon_url"
        render={({ field, fieldState }) => (
          <MediaUploadField
            id="skill-icon-url"
            label="Custom icon image"
            bucket="organizations"
            folder="skill-icons"
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
            hint="Optional · overrides the icon name"
          />
        )}
      />

      <Controller
        control={control}
        name="is_visible"
        render={({ field }) => (
          <SwitchField
            label="Visible on the public site"
            checked={field.value}
            onCheckedChange={field.onChange}
          />
        )}
      />

      <div className="flex justify-end gap-2 border-t border-border/70 pt-4">
        <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
          {skill ? 'Save skill' : 'Add skill'}
        </Button>
      </div>
    </form>
  )
}

/* -------------------------------------------------------------------------- */
/* Rows                                                                       */
/* -------------------------------------------------------------------------- */
function CategoryRow({
  category,
  skillCount,
  onEdit,
}: {
  category: SkillCategory
  skillCount: number
  onEdit: () => void
}) {
  const remove = useDeleteRow('skill_categories')
  const [confirmOpen, setConfirmOpen] = useState(false)

  return (
    <div className="flex items-start gap-3 py-0.5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-foreground">{category.name}</p>
          <StatusPill published={category.is_visible} labels={['Visible', 'Hidden']} />
        </div>
        <p className="mt-0.5 truncate font-mono text-[0.66rem] text-muted-foreground">
          /{category.slug} · {skillCount} {skillCount === 1 ? 'skill' : 'skills'}
        </p>
        {category.description ? (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{category.description}</p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        <Button type="button" variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Edit ${category.name}`} title="Edit">
          <Pencil className="size-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setConfirmOpen(true)}
          aria-label={`Delete ${category.name}`}
          title="Delete"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </Button>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this category?"
        description={
          skillCount > 0
            ? `“${category.name}” will be removed. Its ${skillCount} skill${skillCount === 1 ? '' : 's'} will stay in your library without a category.`
            : `“${category.name}” will be removed permanently.`
        }
        onConfirm={async () => {
          await remove.mutateAsync(category.id)
          toast.success('Category deleted')
        }}
      />
    </div>
  )
}

function SkillRow({
  skill,
  categoryName,
  onEdit,
}: {
  skill: Skill
  categoryName: string | null
  onEdit: () => void
}) {
  const remove = useDeleteRow('skills')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [iconFailed, setIconFailed] = useState(false)
  const iconUrl = skill.icon_url && !iconFailed ? skill.icon_url : null

  return (
    <div className="flex items-center gap-3 py-0.5">
      <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-background text-primary-ink">
        {iconUrl ? (
          <img src={iconUrl} alt="" className="size-full object-contain p-1.5" onError={() => setIconFailed(true)} />
        ) : (
          <DynamicIcon name={skill.icon} className="size-5" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="text-sm font-semibold text-foreground">{skill.name}</p>
          {!skill.is_visible ? <StatusPill published={false} labels={['Visible', 'Hidden']} /> : null}
          {categoryName ? (
            <span className="rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[0.62rem] font-medium text-muted-foreground">
              {categoryName}
            </span>
          ) : (
            <span className="text-[0.62rem] text-muted-foreground/70">Uncategorized</span>
          )}
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          {skill.proficiency != null ? (
            <>
              <span className="h-1.5 w-28 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-primary" style={{ width: `${skill.proficiency}%` }} />
              </span>
              <span className="font-mono text-[0.64rem] text-muted-foreground">{skill.proficiency}%</span>
            </>
          ) : (
            <span className="text-[0.66rem] text-muted-foreground/70">No proficiency bar</span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        <Button type="button" variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Edit ${skill.name}`} title="Edit">
          <Pencil className="size-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setConfirmOpen(true)}
          aria-label={`Delete ${skill.name}`}
          title="Delete"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </Button>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this skill?"
        description={`“${skill.name}” will be removed from your skills list.`}
        onConfirm={async () => {
          await remove.mutateAsync(skill.id)
          toast.success('Skill deleted')
        }}
      />
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */
export default function SkillsPage() {
  const categoriesQuery = useAdminRows<SkillCategory>('skill_categories')
  const skillsQuery = useAdminRows<Skill>('skills')
  const [dialog, setDialog] = useState<DialogState | null>(null)

  useSeo({ title: 'Skills · Portfolio Studio', noindex: true })

  const categories = categoriesQuery.data ?? []
  const skills = skillsQuery.data ?? []
  const categoryNameById = new Map(categories.map((category) => [category.id, category.name]))
  const nextCategoryOrder = categories.reduce((max, item) => Math.max(max, item.display_order), 0) + 10
  const nextSkillOrder = skills.reduce((max, item) => Math.max(max, item.display_order), 0) + 10

  const loading = categoriesQuery.isPending || skillsQuery.isPending
  const failed = categoriesQuery.isError || skillsQuery.isError

  return (
    <div>
      <AdminPageHeader
        title="Skills"
        description="Organize your expertise into categories, choose icons and show proficiency where it helps."
        actions={
          <Button
            type="button"
            size="sm"
            onClick={() => setDialog({ kind: 'skill', skill: null })}
            disabled={loading || failed}
          >
            <Plus className="size-4" aria-hidden="true" />
            Add skill
          </Button>
        }
      />

      {loading ? (
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="space-y-3 xl:col-span-4">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
          <div className="space-y-3 xl:col-span-8">
            <Skeleton className="h-6 w-28" />
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-20 w-full rounded-2xl" />
          </div>
        </div>
      ) : failed ? (
        <AdminErrorState
          description={getErrorMessage(categoriesQuery.error ?? skillsQuery.error)}
          onRetry={() => {
            void categoriesQuery.refetch()
            void skillsQuery.refetch()
          }}
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-12">
          <section className="rounded-2xl border border-border bg-card/75 p-5 shadow-soft backdrop-blur sm:p-6 xl:col-span-4">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
                  <Layers className="size-5 text-primary-ink" aria-hidden="true" />
                  Categories
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Group skills and control which groups are shown.
                </p>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={() => setDialog({ kind: 'category', category: null })}>
                <Plus className="size-4" aria-hidden="true" />
                Add
              </Button>
            </div>

            {categories.length === 0 ? (
              <EmptyState
                icon={Layers}
                title="No categories yet"
                description="Start with a group such as Frontend, Backend, Design or Tools."
                action={
                  <Button type="button" size="sm" variant="secondary" onClick={() => setDialog({ kind: 'category', category: null })}>
                    <Plus className="size-4" aria-hidden="true" />
                    Create category
                  </Button>
                }
                className="py-8"
              />
            ) : (
              <SortableList
                table="skill_categories"
                rows={categories}
                itemLabel={(category) => category.name}
                itemClassName="bg-background/40"
                renderItem={(category) => (
                  <CategoryRow
                    category={category}
                    skillCount={skills.filter((skill) => skill.category_id === category.id).length}
                    onEdit={() => setDialog({ kind: 'category', category })}
                  />
                )}
              />
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card/75 p-5 shadow-soft backdrop-blur sm:p-6 xl:col-span-8">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
                  <Zap className="size-5 text-primary-ink" aria-hidden="true" />
                  Skills
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {skills.length} skill{skills.length === 1 ? '' : 's'} · drag to control the order on your site.
                </p>
              </div>
            </div>

            {skills.length === 0 ? (
              <EmptyState
                icon={Zap}
                title="No skills added yet"
                description="Add languages, frameworks, tools and human skills you want visitors to know about."
                action={
                  <Button type="button" size="sm" variant="secondary" onClick={() => setDialog({ kind: 'skill', skill: null })}>
                    <Plus className="size-4" aria-hidden="true" />
                    Add skill
                  </Button>
                }
              />
            ) : (
              <SortableList
                table="skills"
                rows={skills}
                itemLabel={(skill) => skill.name}
                itemClassName="bg-background/40"
                renderItem={(skill) => (
                  <SkillRow
                    skill={skill}
                    categoryName={skill.category_id ? (categoryNameById.get(skill.category_id) ?? null) : null}
                    onEdit={() => setDialog({ kind: 'skill', skill })}
                  />
                )}
              />
            )}
          </section>
        </div>
      )}

      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null)
        }}
      >
        <DialogContent className="max-w-xl">
          {dialog?.kind === 'category' ? (
            <CategoryDialog
              key={dialog.category?.id ?? 'new-category'}
              category={dialog.category}
              nextOrder={nextCategoryOrder}
              onClose={() => setDialog(null)}
            />
          ) : null}
          {dialog?.kind === 'skill' ? (
            <SkillDialog
              key={dialog.skill?.id ?? 'new-skill'}
              skill={dialog.skill}
              categories={categories}
              nextOrder={nextSkillOrder}
              onClose={() => setDialog(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
