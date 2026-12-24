import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Briefcase, Building2, LoaderCircle, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAdminRows, useDeleteRow, useSaveRow } from '@/features/admin/api'
import { experienceSchema, type ExperienceFormValues } from '@/features/admin/schemas'
import {
  AdminErrorState,
  AdminListSkeleton,
  AdminPageHeader,
  Field,
  StatusPill,
  SwitchField,
} from '@/features/admin/components/AdminUI'
import { MediaUploadField } from '@/features/admin/components/MediaUpload'
import { SortableList } from '@/features/admin/components/SortableList'
import { useSeo } from '@/hooks/useSeo'
import { getErrorMessage } from '@/lib/errors'
import { emptyToNull, formatDateRange, linesToText, listToText, splitLines, splitList } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/States'
import { EMPLOYMENT_TYPES, type Experience } from '@/types/portfolio'

function toFormValues(item: Experience | null): ExperienceFormValues {
  return {
    company_name: item?.company_name ?? '',
    position: item?.position ?? '',
    employment_type: item?.employment_type ?? '',
    location: item?.location ?? '',
    start_date: item?.start_date ?? '',
    end_date: item?.end_date ?? '',
    is_current: item?.is_current ?? false,
    description: item?.description ?? '',
    responsibilities: linesToText(item?.responsibilities ?? []),
    technologies: listToText(item?.technologies ?? []),
    company_logo_url: item?.company_logo_url ?? '',
    is_published: item?.is_published ?? true,
  }
}

function ExperienceDialog({
  item,
  nextOrder,
  onClose,
}: {
  item: Experience | null
  nextOrder: number
  onClose: () => void
}) {
  const save = useSaveRow<Experience>('experiences')
  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ExperienceFormValues>({
    resolver: zodResolver(experienceSchema),
    defaultValues: toFormValues(item),
  })
  const isCurrent = watch('is_current')

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        id: item?.id,
        values: {
          company_name: values.company_name,
          position: values.position,
          employment_type: values.employment_type,
          location: values.location,
          start_date: values.start_date,
          end_date: values.is_current ? null : emptyToNull(values.end_date),
          is_current: values.is_current,
          description: values.description,
          responsibilities: splitLines(values.responsibilities).slice(0, 30),
          technologies: splitList(values.technologies).slice(0, 40),
          company_logo_url: emptyToNull(values.company_logo_url),
          is_published: values.is_published,
          ...(item ? {} : { display_order: nextOrder }),
        },
      })
      toast.success(item ? 'Experience updated' : 'Experience added')
      onClose()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  const pending = isSubmitting || save.isPending

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{item ? 'Edit experience' : 'Add experience'}</DialogTitle>
        <DialogDescription>Roles appear newest-first in your timeline according to the order you set.</DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Position" htmlFor="exp-position" error={errors.position?.message} required>
          <Input id="exp-position" placeholder="Senior Frontend Engineer" {...register('position')} />
        </Field>
        <Field label="Company" htmlFor="exp-company" error={errors.company_name?.message} required>
          <Input id="exp-company" placeholder="Acme Studio" {...register('company_name')} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Employment type" htmlFor="exp-type" error={errors.employment_type?.message} hint="Optional">
          <Input id="exp-type" list="employment-type-options" placeholder="Full-time" {...register('employment_type')} />
          <datalist id="employment-type-options">
            {EMPLOYMENT_TYPES.map((type) => (
              <option key={type} value={type} />
            ))}
          </datalist>
        </Field>
        <Field label="Location" htmlFor="exp-location" error={errors.location?.message} hint="e.g. Remote or Kathmandu">
          <Input id="exp-location" placeholder="Remote" {...register('location')} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Start date" htmlFor="exp-start" error={errors.start_date?.message} required>
          <Input id="exp-start" type="date" {...register('start_date')} />
        </Field>
        <Field label="End date" htmlFor="exp-end" error={errors.end_date?.message} hint={isCurrent ? 'Current role — no end date' : 'Optional'}>
          <Input id="exp-end" type="date" disabled={isCurrent} {...register('end_date')} />
        </Field>
      </div>

      <Controller
        control={control}
        name="is_current"
        render={({ field }) => (
          <SwitchField
            label="I currently work here"
            description="Shows “Present” in the timeline and clears the end date."
            checked={field.value}
            onCheckedChange={(checked) => {
              field.onChange(checked)
              if (checked) setValue('end_date', '', { shouldValidate: true })
            }}
          />
        )}
      />

      <Field label="Summary" htmlFor="exp-description" error={errors.description?.message} hint="Optional · short overview of the role">
        <Textarea id="exp-description" rows={3} placeholder="What you owned and the team you worked with…" {...register('description')} />
      </Field>

      <Field
        label="Key achievements"
        htmlFor="exp-responsibilities"
        error={errors.responsibilities?.message}
        hint="One per line · shown as bullets"
      >
        <Textarea
          id="exp-responsibilities"
          rows={4}
          placeholder={'Led the migration to a design-system driven interface\nCut initial load time by 42%'}
          {...register('responsibilities')}
        />
      </Field>

      <Field
        label="Technologies"
        htmlFor="exp-technologies"
        error={errors.technologies?.message}
        hint="Comma or newline separated"
      >
        <Textarea id="exp-technologies" rows={2} placeholder="React, TypeScript, Node.js, PostgreSQL" {...register('technologies')} />
      </Field>

      <Controller
        control={control}
        name="company_logo_url"
        render={({ field, fieldState }) => (
          <MediaUploadField
            id="exp-logo"
            label="Company logo"
            bucket="organizations"
            folder="logos"
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
            hint="Optional · square logo looks best"
          />
        )}
      />

      <Controller
        control={control}
        name="is_published"
        render={({ field }) => (
          <SwitchField label="Published on the public site" checked={field.value} onCheckedChange={field.onChange} />
        )}
      />

      <div className="flex justify-end gap-2 border-t border-border/70 pt-4">
        <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
          {item ? 'Save experience' : 'Add experience'}
        </Button>
      </div>
    </form>
  )
}

function ExperienceRow({ item, onEdit }: { item: Experience; onEdit: () => void }) {
  const remove = useDeleteRow('experiences')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [logoFailed, setLogoFailed] = useState(false)
  const logo = item.company_logo_url && !logoFailed ? item.company_logo_url : null

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-background text-primary-ink">
        {logo ? (
          <img src={logo} alt="" className="size-full object-contain p-1.5" onError={() => setLogoFailed(true)} />
        ) : (
          <Building2 className="size-5" aria-hidden="true" />
        )}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">
            {item.position} <span className="font-normal text-muted-foreground">· {item.company_name}</span>
          </h3>
          <StatusPill published={item.is_published} />
        </div>
        <p className="mt-0.5 font-mono text-[0.68rem] text-muted-foreground">
          {formatDateRange(item.start_date, item.end_date, 'en-US', 'Present')}
          {item.is_current ? ' · Current' : ''}
          {item.employment_type ? ` · ${item.employment_type}` : ''}
          {item.location ? ` · ${item.location}` : ''}
        </p>
        {item.description ? (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
        ) : null}
        {item.technologies.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {item.technologies.slice(0, 6).map((tech) => (
              <span
                key={tech}
                className="rounded-md border border-border bg-background/60 px-1.5 py-0.5 font-mono text-[0.62rem] text-muted-foreground"
              >
                {tech}
              </span>
            ))}
            {item.technologies.length > 6 ? (
              <span className="px-1 font-mono text-[0.62rem] text-muted-foreground/70">+{item.technologies.length - 6}</span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-0.5 self-end sm:self-start">
        <Button type="button" variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Edit ${item.position}`} title="Edit">
          <Pencil className="size-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setConfirmOpen(true)}
          aria-label={`Delete ${item.position}`}
          title="Delete"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this experience?"
        description={`“${item.position} at ${item.company_name}” will be removed from your timeline.`}
        onConfirm={async () => {
          await remove.mutateAsync(item.id)
          toast.success('Experience deleted')
        }}
      />
    </div>
  )
}

export default function ExperiencePage() {
  const query = useAdminRows<Experience>('experiences')
  const [dialog, setDialog] = useState<{ item: Experience | null } | null>(null)
  useSeo({ title: 'Experience · Portfolio Studio', noindex: true })

  const items = query.data ?? []
  const nextOrder = items.reduce((max, item) => Math.max(max, item.display_order), 0) + 10

  return (
    <div>
      <AdminPageHeader
        title="Experience"
        description="Your professional timeline — roles, impact and the tools you used."
        actions={
          <Button type="button" size="sm" onClick={() => setDialog({ item: null })} disabled={query.isPending || query.isError}>
            <Plus className="size-4" aria-hidden="true" />
            Add experience
          </Button>
        }
      />

      {query.isPending ? (
        <AdminListSkeleton rows={4} />
      ) : query.isError ? (
        <AdminErrorState description={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No experience entries yet"
          description="Add your roles so visitors can see your journey and the impact you delivered."
          action={
            <Button type="button" size="sm" variant="secondary" onClick={() => setDialog({ item: null })}>
              <Plus className="size-4" aria-hidden="true" />
              Add your first role
            </Button>
          }
        />
      ) : (
        <SortableList
          table="experiences"
          rows={items}
          itemLabel={(item) => `${item.position} at ${item.company_name}`}
          renderItem={(item) => <ExperienceRow item={item} onEdit={() => setDialog({ item })} />}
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
            <ExperienceDialog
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
