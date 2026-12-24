import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { BarChart3, LoaderCircle, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAdminRows, useDeleteRow, useSaveRow } from '@/features/admin/api'
import { aboutSchema, statSchema, type AboutFormValues, type StatFormValues } from '@/features/admin/schemas'
import {
  AdminErrorState,
  AdminPageHeader,
  Field,
  FormActions,
  SwitchField,
} from '@/features/admin/components/AdminUI'
import { MediaUploadField } from '@/features/admin/components/MediaUpload'
import { SortableList } from '@/features/admin/components/SortableList'
import { useSeo } from '@/hooks/useSeo'
import { getErrorMessage } from '@/lib/errors'
import { emptyToNull, listToText, splitList } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/States'
import type { About, AboutStat } from '@/types/portfolio'

function toFormValues(about: About | null): AboutFormValues {
  return {
    heading: about?.heading ?? '',
    bio: about?.bio ?? '',
    background: about?.background ?? '',
    interests: listToText(about?.interests ?? []),
    image_url: about?.image_url ?? '',
    is_published: about?.is_published ?? false,
  }
}

function StatDialog({
  aboutId,
  stat,
  nextOrder,
  onClose,
}: {
  aboutId: string
  stat: AboutStat | null
  nextOrder: number
  onClose: () => void
}) {
  const save = useSaveRow<AboutStat>('about_stats')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<StatFormValues>({
    resolver: zodResolver(statSchema),
    defaultValues: { label: stat?.label ?? '', value: stat?.value ?? '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        id: stat?.id,
        values: {
          label: values.label,
          value: values.value,
          ...(stat ? {} : { about_id: aboutId, display_order: nextOrder }),
        },
      })
      toast.success(stat ? 'Highlight updated' : 'Highlight added')
      onClose()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{stat ? 'Edit highlight' : 'Add highlight'}</DialogTitle>
        <DialogDescription>
          Short facts shown as a stat grid in the About section — for example “5+ Years experience”.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
        <Field label="Value" htmlFor="stat-value" error={errors.value?.message} required>
          <Input id="stat-value" placeholder="5+" maxLength={40} {...register('value')} />
        </Field>
        <Field label="Label" htmlFor="stat-label" error={errors.label?.message} required>
          <Input id="stat-label" placeholder="Years of experience" maxLength={80} {...register('label')} />
        </Field>
      </div>
      <div className="flex justify-end gap-2 border-t border-border/70 pt-4">
        <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting || save.isPending}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting || save.isPending}>
          {isSubmitting || save.isPending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
          {stat ? 'Save highlight' : 'Add highlight'}
        </Button>
      </div>
    </form>
  )
}

function StatRow({
  stat,
  onEdit,
}: {
  stat: AboutStat
  onEdit: () => void
}) {
  const remove = useDeleteRow('about_stats')
  const [confirmOpen, setConfirmOpen] = useState(false)
  return (
    <div className="flex items-center gap-3 py-1">
      <div className="min-w-0 flex-1">
        <p className="font-display text-2xl font-semibold leading-none tracking-tight text-foreground">{stat.value}</p>
        <p className="mt-1 truncate text-xs font-medium text-muted-foreground">{stat.label}</p>
      </div>
      <Button type="button" variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Edit ${stat.label}`} title="Edit">
        <Pencil className="size-3.5" aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => setConfirmOpen(true)}
        aria-label={`Delete ${stat.label}`}
        title="Delete"
        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
      </Button>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this highlight?"
        description={`“${stat.value} ${stat.label}” will be removed from the About section.`}
        onConfirm={async () => {
          await remove.mutateAsync(stat.id)
          toast.success('Highlight deleted')
        }}
      />
    </div>
  )
}

function AboutForm({ about, stats }: { about: About | null; stats: AboutStat[] }) {
  const save = useSaveRow<About>('about')
  const [dialog, setDialog] = useState<{ stat: AboutStat | null } | null>(null)

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<AboutFormValues>({
    resolver: zodResolver(aboutSchema),
    defaultValues: toFormValues(about),
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = await save.mutateAsync({
        id: about?.id,
        values: {
          heading: values.heading,
          bio: values.bio,
          background: values.background,
          interests: splitList(values.interests).slice(0, 30),
          image_url: emptyToNull(values.image_url),
          is_published: values.is_published,
        },
      })
      reset(toFormValues(saved))
      toast.success('About section saved')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  const pending = isSubmitting || save.isPending
  const nextOrder = stats.reduce((max, item) => Math.max(max, item.display_order), 0) + 10
  const interestsCount = splitList(watch('interests')).length

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      <form onSubmit={onSubmit} noValidate className="grid content-start gap-6 xl:col-span-7">
        <section className="rounded-2xl border border-border bg-card/75 p-5 shadow-soft backdrop-blur sm:p-6">
          <div className="mb-5">
            <h2 className="font-display text-xl font-semibold tracking-tight">Your story</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              A friendly overview of who you are, how you work and what you care about.
            </p>
          </div>

          <div className="grid gap-4">
            <Field label="Heading" htmlFor="about-heading" error={errors.heading?.message} hint="Optional · e.g. “Designing calm, useful software”">
              <Input id="about-heading" placeholder="A short headline for the section" {...register('heading')} />
            </Field>
            <Field label="Bio" htmlFor="about-bio" error={errors.bio?.message} hint={`${(watch('bio') ?? '').length}/8000`} required>
              <Textarea
                id="about-bio"
                rows={8}
                placeholder="Write in your own voice. Separate paragraphs with a blank line, and start lines with “- ” for bullet points."
                className="min-h-44"
                {...register('bio')}
              />
            </Field>
            <Field
              label="Professional background"
              htmlFor="about-background"
              error={errors.background?.message}
              hint="Optional"
            >
              <Textarea
                id="about-background"
                rows={4}
                placeholder="Roles, industries and domains you have worked in…"
                {...register('background')}
              />
            </Field>
            <Field
              label="Interests"
              htmlFor="about-interests"
              error={errors.interests?.message}
              hint={`Comma-separated · ${interestsCount} added`}
            >
              <Textarea
                id="about-interests"
                rows={3}
                placeholder="Open source, street photography, chess, mentoring"
                {...register('interests')}
              />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card/75 p-5 shadow-soft backdrop-blur sm:p-6">
          <div className="mb-5">
            <h2 className="font-display text-xl font-semibold tracking-tight">Photo &amp; publishing</h2>
            <p className="mt-1 text-sm text-muted-foreground">A portrait or workspace photo adds warmth to the story.</p>
          </div>
          <div className="grid gap-4">
            <Controller
              control={control}
              name="image_url"
              render={({ field, fieldState }) => (
                <MediaUploadField
                  id="about-image"
                  label="About photo"
                  bucket="profile"
                  folder="about"
                  value={field.value}
                  onChange={field.onChange}
                  error={fieldState.error?.message}
                  hint="Landscape or square · JPG, PNG, WebP · up to 5 MB"
                />
              )}
            />
            <Controller
              control={control}
              name="is_published"
              render={({ field }) => (
                <SwitchField
                  label="Publish About section"
                  description="Only published sections appear on the public site."
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>
        </section>

        <div className="rounded-2xl border border-border bg-card/75 p-5 shadow-soft backdrop-blur sm:p-6">
          <FormActions
            pending={pending}
            submitLabel="Save About section"
            note={isDirty ? 'You have unsaved changes.' : about ? 'Everything is saved.' : 'Save to create the About record.'}
          />
        </div>
      </form>

      <aside className="grid content-start gap-4 xl:col-span-5">
        <section className="rounded-2xl border border-border bg-card/75 p-5 shadow-soft backdrop-blur sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
                <BarChart3 className="size-5 text-primary-ink" aria-hidden="true" />
                Highlights
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Quick facts displayed alongside your bio. Drag to reorder.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => setDialog({ stat: null })}
              disabled={!about}
              title={about ? 'Add highlight' : 'Save the About section first'}
            >
              <Plus className="size-4" aria-hidden="true" />
              Add
            </Button>
          </div>

          {!about ? (
            <p className="rounded-xl border border-dashed border-border bg-muted/25 p-4 text-xs leading-relaxed text-muted-foreground">
              Save the About section once, then add highlights such as years of experience, projects shipped or happy
              clients.
            </p>
          ) : stats.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No highlights yet"
              description="Add short stats that give visitors a quick sense of your experience."
              action={
                <Button type="button" size="sm" variant="secondary" onClick={() => setDialog({ stat: null })}>
                  <Plus className="size-4" aria-hidden="true" />
                  Add highlight
                </Button>
              }
              className="py-8"
            />
          ) : (
            <SortableList
              table="about_stats"
              rows={stats}
              itemLabel={(stat) => stat.label}
              itemClassName="bg-background/40"
              renderItem={(stat) => <StatRow stat={stat} onEdit={() => setDialog({ stat })} />}
            />
          )}
        </section>

        {about && about.is_published ? (
          <p className="rounded-2xl border border-border bg-muted/25 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            The About section is live. The first highlight is also reused as a hero stat badge when available.
          </p>
        ) : (
          <p className="rounded-2xl border border-warning/25 bg-warning/8 px-4 py-3 text-xs leading-relaxed text-warning">
            The About section is currently a draft and hidden from visitors.
          </p>
        )}
      </aside>

      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null)
        }}
      >
        <DialogContent className="max-w-lg">
          {dialog && about ? (
            <StatDialog
              key={dialog.stat?.id ?? 'new'}
              aboutId={about.id}
              stat={dialog.stat}
              nextOrder={nextOrder}
              onClose={() => setDialog(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function AboutPage() {
  const aboutQuery = useAdminRows<About>('about')
  const statsQuery = useAdminRows<AboutStat>('about_stats')
  useSeo({ title: 'About · Portfolio Studio', noindex: true })

  const about = aboutQuery.data?.[0] ?? null
  const stats = (statsQuery.data ?? [])
    .filter((stat) => !about || !stat.about_id || stat.about_id === about.id)
    .sort((a, b) => a.display_order - b.display_order)

  return (
    <div>
      <AdminPageHeader
        title="About"
        description="Tell your story, add a photo and highlight the numbers that matter."
      />

      {aboutQuery.isPending || statsQuery.isPending ? (
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="grid gap-4 rounded-2xl border border-border bg-card/70 p-6 xl:col-span-7">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
          <Skeleton className="h-64 w-full rounded-2xl xl:col-span-5" />
        </div>
      ) : aboutQuery.isError || statsQuery.isError ? (
        <AdminErrorState
          description={getErrorMessage(aboutQuery.error ?? statsQuery.error)}
          onRetry={() => {
            void aboutQuery.refetch()
            void statsQuery.refetch()
          }}
        />
      ) : (
        <AboutForm key={about?.id ?? 'new'} about={about} stats={stats} />
      )}
    </div>
  )
}
