import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { GraduationCap, LoaderCircle, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAdminRows, useDeleteRow, useSaveRow } from '@/features/admin/api'
import { educationSchema, type EducationFormValues } from '@/features/admin/schemas'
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
import { emptyToNull, formatDateRange } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/States'
import type { Education } from '@/types/portfolio'

function toFormValues(item: Education | null): EducationFormValues {
  return {
    institution_name: item?.institution_name ?? '',
    degree: item?.degree ?? '',
    field_of_study: item?.field_of_study ?? '',
    start_date: item?.start_date ?? '',
    end_date: item?.end_date ?? '',
    grade: item?.grade ?? '',
    description: item?.description ?? '',
    institution_logo_url: item?.institution_logo_url ?? '',
    is_published: item?.is_published ?? true,
  }
}

function EducationDialog({
  item,
  nextOrder,
  onClose,
}: {
  item: Education | null
  nextOrder: number
  onClose: () => void
}) {
  const save = useSaveRow<Education>('education')
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EducationFormValues>({
    resolver: zodResolver(educationSchema),
    defaultValues: toFormValues(item),
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        id: item?.id,
        values: {
          institution_name: values.institution_name,
          degree: values.degree,
          field_of_study: values.field_of_study,
          start_date: values.start_date,
          end_date: emptyToNull(values.end_date),
          grade: values.grade,
          description: values.description,
          institution_logo_url: emptyToNull(values.institution_logo_url),
          is_published: values.is_published,
          ...(item ? {} : { display_order: nextOrder }),
        },
      })
      toast.success(item ? 'Education updated' : 'Education added')
      onClose()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  const pending = isSubmitting || save.isPending

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{item ? 'Edit education' : 'Add education'}</DialogTitle>
        <DialogDescription>Degrees, diplomas and programs that shaped your foundation.</DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Degree" htmlFor="edu-degree" error={errors.degree?.message} required>
          <Input id="edu-degree" placeholder="BSc Computer Science" {...register('degree')} />
        </Field>
        <Field label="Field of study" htmlFor="edu-field" error={errors.field_of_study?.message} hint="Optional">
          <Input id="edu-field" placeholder="Software Engineering" {...register('field_of_study')} />
        </Field>
      </div>

      <Field label="Institution" htmlFor="edu-institution" error={errors.institution_name?.message} required>
        <Input id="edu-institution" placeholder="Tribhuvan University" {...register('institution_name')} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Start date" htmlFor="edu-start" error={errors.start_date?.message} required>
          <Input id="edu-start" type="date" {...register('start_date')} />
        </Field>
        <Field label="End date" htmlFor="edu-end" error={errors.end_date?.message} hint="Blank = ongoing">
          <Input id="edu-end" type="date" {...register('end_date')} />
        </Field>
        <Field label="Grade / honors" htmlFor="edu-grade" error={errors.grade?.message} hint="Optional">
          <Input id="edu-grade" placeholder="First class honors" {...register('grade')} />
        </Field>
      </div>

      <Field label="Description" htmlFor="edu-description" error={errors.description?.message} hint="Optional · coursework, thesis, activities">
        <Textarea id="edu-description" rows={3} placeholder="Focus areas, thesis or notable projects…" {...register('description')} />
      </Field>

      <Controller
        control={control}
        name="institution_logo_url"
        render={({ field, fieldState }) => (
          <MediaUploadField
            id="edu-logo"
            label="Institution logo"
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
          {item ? 'Save education' : 'Add education'}
        </Button>
      </div>
    </form>
  )
}

function EducationRow({ item, onEdit }: { item: Education; onEdit: () => void }) {
  const remove = useDeleteRow('education')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [logoFailed, setLogoFailed] = useState(false)
  const logo = item.institution_logo_url && !logoFailed ? item.institution_logo_url : null

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-background text-primary-ink">
        {logo ? (
          <img src={logo} alt="" className="size-full object-contain p-1.5" onError={() => setLogoFailed(true)} />
        ) : (
          <GraduationCap className="size-5" aria-hidden="true" />
        )}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">
            {item.degree}
            {item.field_of_study ? <span className="font-normal text-muted-foreground"> · {item.field_of_study}</span> : null}
          </h3>
          <StatusPill published={item.is_published} />
        </div>
        <p className="mt-0.5 text-xs font-medium text-muted-foreground">{item.institution_name}</p>
        <p className="mt-1 font-mono text-[0.66rem] text-muted-foreground/80">
          {formatDateRange(item.start_date, item.end_date, 'en-US', 'Present')}
          {item.grade ? ` · ${item.grade}` : ''}
        </p>
        {item.description ? (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-0.5 self-end sm:self-start">
        <Button type="button" variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Edit ${item.degree}`} title="Edit">
          <Pencil className="size-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setConfirmOpen(true)}
          aria-label={`Delete ${item.degree}`}
          title="Delete"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this education entry?"
        description={`“${item.degree} — ${item.institution_name}” will be removed from your timeline.`}
        onConfirm={async () => {
          await remove.mutateAsync(item.id)
          toast.success('Education entry deleted')
        }}
      />
    </div>
  )
}

export default function EducationPage() {
  const query = useAdminRows<Education>('education')
  const [dialog, setDialog] = useState<{ item: Education | null } | null>(null)
  useSeo({ title: 'Education · Portfolio Studio', noindex: true })

  const items = query.data ?? []
  const nextOrder = items.reduce((max, item) => Math.max(max, item.display_order), 0) + 10

  return (
    <div>
      <AdminPageHeader
        title="Education"
        description="Degrees and learning experiences shown in the education section."
        actions={
          <Button type="button" size="sm" onClick={() => setDialog({ item: null })} disabled={query.isPending || query.isError}>
            <Plus className="size-4" aria-hidden="true" />
            Add education
          </Button>
        }
      />

      {query.isPending ? (
        <AdminListSkeleton rows={3} />
      ) : query.isError ? (
        <AdminErrorState description={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No education entries yet"
          description="Add your degrees, diplomas or specialized programs."
          action={
            <Button type="button" size="sm" variant="secondary" onClick={() => setDialog({ item: null })}>
              <Plus className="size-4" aria-hidden="true" />
              Add education
            </Button>
          }
        />
      ) : (
        <SortableList
          table="education"
          rows={items}
          itemLabel={(item) => item.degree}
          renderItem={(item) => <EducationRow item={item} onEdit={() => setDialog({ item })} />}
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
            <EducationDialog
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
