import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ExternalLink, LoaderCircle, Pencil, Plus, Trash2, Trophy } from 'lucide-react'
import { toast } from 'sonner'
import { useAdminRows, useDeleteRow, useSaveRow } from '@/features/admin/api'
import { achievementSchema, type AchievementFormValues } from '@/features/admin/schemas'
import {
  AdminErrorState,
  AdminListSkeleton,
  AdminPageHeader,
  Field,
  NONE_VALUE,
  StatusPill,
  SwitchField,
} from '@/features/admin/components/AdminUI'
import { MediaUploadField } from '@/features/admin/components/MediaUpload'
import { SortableList } from '@/features/admin/components/SortableList'
import { useSeo } from '@/hooks/useSeo'
import { getErrorMessage } from '@/lib/errors'
import { emptyToNull, formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/States'
import { ACHIEVEMENT_CATEGORIES, type Achievement, type AchievementCategory } from '@/types/portfolio'

const CATEGORY_LABELS: Record<AchievementCategory, string> = {
  award: 'Award',
  competition: 'Competition',
  hackathon: 'Hackathon',
  leadership: 'Leadership',
  volunteering: 'Volunteering',
  community: 'Community',
  other: 'Other',
}

function toFormValues(item: Achievement | null): AchievementFormValues {
  return {
    title: item?.title ?? '',
    description: item?.description ?? '',
    category: item?.category ?? 'other',
    date: item?.date ?? '',
    organization: item?.organization ?? '',
    image_url: item?.image_url ?? '',
    external_url: item?.external_url ?? '',
    is_published: item?.is_published ?? true,
  }
}

function AchievementDialog({
  item,
  nextOrder,
  onClose,
}: {
  item: Achievement | null
  nextOrder: number
  onClose: () => void
}) {
  const save = useSaveRow<Achievement>('achievements')
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AchievementFormValues>({
    resolver: zodResolver(achievementSchema),
    defaultValues: toFormValues(item),
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        id: item?.id,
        values: {
          title: values.title,
          description: values.description,
          category: values.category,
          date: emptyToNull(values.date),
          organization: values.organization,
          image_url: emptyToNull(values.image_url),
          external_url: values.external_url,
          is_published: values.is_published,
          ...(item ? {} : { display_order: nextOrder }),
        },
      })
      toast.success(item ? 'Achievement updated' : 'Achievement added')
      onClose()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  const pending = isSubmitting || save.isPending

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{item ? 'Edit achievement' : 'Add achievement'}</DialogTitle>
        <DialogDescription>
          Awards, competitions, hackathons, leadership and community work appear as milestone cards.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" htmlFor="achievement-title" error={errors.title?.message} required>
          <Input id="achievement-title" placeholder="Winner — National Hackathon 2025" {...register('title')} />
        </Field>
        <Field label="Category" htmlFor="achievement-category" error={errors.category?.message} required>
          <Controller
            control={control}
            name="category"
            render={({ field }) => (
              <Select value={field.value || NONE_VALUE} onValueChange={field.onChange}>
                <SelectTrigger id="achievement-category">
                  <SelectValue placeholder="Choose a category" />
                </SelectTrigger>
                <SelectContent>
                  {ACHIEVEMENT_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {CATEGORY_LABELS[category]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Organization" htmlFor="achievement-org" error={errors.organization?.message} hint="Optional">
          <Input id="achievement-org" placeholder="Hackathon Nepal" {...register('organization')} />
        </Field>
        <Field label="Date" htmlFor="achievement-date" error={errors.date?.message} hint="Optional">
          <Input id="achievement-date" type="date" {...register('date')} />
        </Field>
        <Field label="External link" htmlFor="achievement-url" error={errors.external_url?.message} hint="Optional · https://">
          <Input id="achievement-url" type="url" placeholder="https://…" {...register('external_url')} />
        </Field>
      </div>

      <Field label="Description" htmlFor="achievement-description" error={errors.description?.message} hint="Optional · what happened and why it matters">
        <Textarea
          id="achievement-description"
          rows={3}
          placeholder="Led a team of four to build…"
          {...register('description')}
        />
      </Field>

      <Controller
        control={control}
        name="image_url"
        render={({ field, fieldState }) => (
          <MediaUploadField
            id="achievement-image"
            label="Photo"
            bucket="gallery"
            folder="achievements"
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
            hint="Optional · event photo or certificate · up to 5 MB"
          />
        )}
      />

      <Controller
        control={control}
        name="is_published"
        render={({ field }) => (
          <SwitchField
            label="Published on the public site"
            description="Drafts stay visible only in admin preview."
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
          {item ? 'Save achievement' : 'Add achievement'}
        </Button>
      </div>
    </form>
  )
}

function AchievementRow({ item, onEdit }: { item: Achievement; onEdit: () => void }) {
  const remove = useDeleteRow('achievements')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)
  const showImage = Boolean(item.image_url && !imageFailed)
  const date = item.date ? formatDate(item.date, 'en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : ''

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <div className="relative flex aspect-[16/10] w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted text-muted-foreground sm:w-32">
        {showImage ? (
          <img
            src={item.image_url!}
            alt=""
            loading="lazy"
            className="size-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <Trophy className="size-6" aria-hidden="true" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
          <span className="rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-wider text-primary-ink">
            {CATEGORY_LABELS[item.category]}
          </span>
          <StatusPill published={item.is_published} />
        </div>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[0.66rem] text-muted-foreground">
          {item.organization ? <span>{item.organization}</span> : null}
          {item.organization && date ? <span aria-hidden="true">·</span> : null}
          {date ? <span>{date}</span> : null}
          {item.external_url ? (
            <span className="inline-flex items-center gap-1 text-primary-ink">
              <ExternalLink className="size-3" aria-hidden="true" />
              Link
            </span>
          ) : null}
        </p>
        {item.description ? (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-0.5 self-end sm:self-start">
        <Button type="button" variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Edit ${item.title}`} title="Edit">
          <Pencil className="size-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setConfirmOpen(true)}
          aria-label={`Delete ${item.title}`}
          title="Delete"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this achievement?"
        description={`“${item.title}” will be removed from your achievements section.`}
        onConfirm={async () => {
          await remove.mutateAsync(item.id)
          toast.success('Achievement deleted')
        }}
      />
    </div>
  )
}

export default function AchievementsPage() {
  const query = useAdminRows<Achievement>('achievements')
  const [dialog, setDialog] = useState<{ item: Achievement | null } | null>(null)
  useSeo({ title: 'Achievements · Portfolio Studio', noindex: true })

  const items = query.data ?? []
  const nextOrder = items.reduce((max, item) => Math.max(max, item.display_order), 0) + 10

  return (
    <div>
      <AdminPageHeader
        title="Achievements & activities"
        description="Awards, competitions, hackathons, volunteering and community milestones."
        actions={
          <Button
            type="button"
            size="sm"
            onClick={() => setDialog({ item: null })}
            disabled={query.isPending || query.isError}
          >
            <Plus className="size-4" aria-hidden="true" />
            Add achievement
          </Button>
        }
      />

      {query.isPending ? (
        <AdminListSkeleton rows={3} />
      ) : query.isError ? (
        <AdminErrorState description={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No achievements yet"
          description="Celebrate the moments that show your craft, initiative and impact beyond job titles."
          action={
            <Button type="button" size="sm" variant="secondary" onClick={() => setDialog({ item: null })}>
              <Plus className="size-4" aria-hidden="true" />
              Add your first achievement
            </Button>
          }
        />
      ) : (
        <SortableList
          table="achievements"
          rows={items}
          itemLabel={(item) => item.title}
          renderItem={(item) => <AchievementRow item={item} onEdit={() => setDialog({ item })} />}
        />
      )}

      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null)
        }}
      >
        <DialogContent className="max-w-2xl">
          {dialog ? (
            <AchievementDialog
              key={dialog.item?.id ?? 'new'}
              item={dialog.item}
              nextOrder={nextOrder}
              onClose={() => setDialog(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
