import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Award, BadgeCheck, FileText, LoaderCircle, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAdminRows, useDeleteRow, useSaveRow } from '@/features/admin/api'
import { certificationSchema, type CertificationFormValues } from '@/features/admin/schemas'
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
import { emptyToNull, formatDate, isPdfUrl } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/States'
import type { Certification } from '@/types/portfolio'

function toFormValues(item: Certification | null): CertificationFormValues {
  return {
    title: item?.title ?? '',
    issuing_organization: item?.issuing_organization ?? '',
    issue_date: item?.issue_date ?? '',
    expiration_date: item?.expiration_date ?? '',
    credential_id: item?.credential_id ?? '',
    credential_url: item?.credential_url ?? '',
    image_url: item?.image_url ?? '',
    organization_logo_url: item?.organization_logo_url ?? '',
    description: item?.description ?? '',
    is_featured: item?.is_featured ?? false,
    is_published: item?.is_published ?? true,
  }
}

function CertificationDialog({
  item,
  nextOrder,
  onClose,
}: {
  item: Certification | null
  nextOrder: number
  onClose: () => void
}) {
  const save = useSaveRow<Certification>('certifications')
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CertificationFormValues>({
    resolver: zodResolver(certificationSchema),
    defaultValues: toFormValues(item),
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        id: item?.id,
        values: {
          title: values.title,
          issuing_organization: values.issuing_organization,
          issue_date: values.issue_date,
          expiration_date: emptyToNull(values.expiration_date),
          credential_id: values.credential_id,
          credential_url: values.credential_url,
          image_url: emptyToNull(values.image_url),
          organization_logo_url: emptyToNull(values.organization_logo_url),
          description: values.description,
          is_featured: values.is_featured,
          is_published: values.is_published,
          ...(item ? {} : { display_order: nextOrder }),
        },
      })
      toast.success(item ? 'Certification updated' : 'Certification added')
      onClose()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  const pending = isSubmitting || save.isPending

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{item ? 'Edit certification' : 'Add certification'}</DialogTitle>
        <DialogDescription>
          Credentials appear as cards with a detail dialog, certificate preview and optional verification link.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Certification title" htmlFor="cert-title" error={errors.title?.message} required>
          <Input id="cert-title" placeholder="AWS Certified Solutions Architect" {...register('title')} />
        </Field>
        <Field label="Issuing organization" htmlFor="cert-org" error={errors.issuing_organization?.message} required>
          <Input id="cert-org" placeholder="Amazon Web Services" {...register('issuing_organization')} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Issue date" htmlFor="cert-issue" error={errors.issue_date?.message} required>
          <Input id="cert-issue" type="date" {...register('issue_date')} />
        </Field>
        <Field label="Expiration date" htmlFor="cert-expiry" error={errors.expiration_date?.message} hint="Optional">
          <Input id="cert-expiry" type="date" {...register('expiration_date')} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Credential ID" htmlFor="cert-credential-id" error={errors.credential_id?.message} hint="Optional">
          <Input id="cert-credential-id" placeholder="ABC-123456" className="font-mono text-xs" {...register('credential_id')} />
        </Field>
        <Field
          label="Verification URL"
          htmlFor="cert-credential-url"
          error={errors.credential_url?.message}
          hint="Optional · https://"
        >
          <Input id="cert-credential-url" type="url" placeholder="https://verify.example.com/…" {...register('credential_url')} />
        </Field>
      </div>

      <Controller
        control={control}
        name="image_url"
        render={({ field, fieldState }) => (
          <MediaUploadField
            id="cert-image"
            label="Certificate preview"
            bucket="certifications"
            folder="certificates"
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
            hint="Image or PDF · up to 10 MB"
          />
        )}
      />

      <Controller
        control={control}
        name="organization_logo_url"
        render={({ field, fieldState }) => (
          <MediaUploadField
            id="cert-logo"
            label="Organization logo"
            bucket="organizations"
            folder="logos"
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
            hint="Optional · square logo looks best"
          />
        )}
      />

      <Field label="Description" htmlFor="cert-description" error={errors.description?.message} hint="Optional">
        <Textarea id="cert-description" rows={3} placeholder="What the certification validates and what you learned…" {...register('description')} />
      </Field>

      <div className="grid gap-3 sm:grid-cols-2">
        <Controller
          control={control}
          name="is_featured"
          render={({ field }) => (
            <SwitchField
              label="Featured credential"
              description="Shows a star badge on the card."
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
        <Controller
          control={control}
          name="is_published"
          render={({ field }) => (
            <SwitchField
              label="Published on the public site"
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </div>

      <div className="flex justify-end gap-2 border-t border-border/70 pt-4">
        <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
          {item ? 'Save certification' : 'Add certification'}
        </Button>
      </div>
    </form>
  )
}

function CertificationRow({ item, onEdit }: { item: Certification; onEdit: () => void }) {
  const remove = useDeleteRow('certifications')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [previewFailed, setPreviewFailed] = useState(false)
  const isPdf = isPdfUrl(item.image_url)
  const showPreview = Boolean(item.image_url && !isPdf && !previewFailed)
  const dateOptions: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short' }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <span className="relative flex aspect-[16/10] w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted text-muted-foreground sm:w-28">
        {showPreview ? (
          <img src={item.image_url!} alt="" className="size-full object-cover" loading="lazy" onError={() => setPreviewFailed(true)} />
        ) : isPdf ? (
          <FileText className="size-6" aria-hidden="true" />
        ) : (
          <Award className="size-6" aria-hidden="true" />
        )}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
          {item.is_featured ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#f0b35c]/35 bg-[#f0b35c]/10 px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-wider text-[#a56a16]">
              <Star className="size-2.5 fill-current" aria-hidden="true" />
              Featured
            </span>
          ) : null}
          <StatusPill published={item.is_published} />
        </div>
        <p className="mt-0.5 text-xs font-medium text-muted-foreground">{item.issuing_organization}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[0.66rem] text-muted-foreground/80">
          <span>Issued {formatDate(item.issue_date, 'en-US', dateOptions)}</span>
          {item.expiration_date ? <span>· Expires {formatDate(item.expiration_date, 'en-US', dateOptions)}</span> : null}
          {item.credential_id ? <span className="truncate">· ID {item.credential_id}</span> : null}
        </p>
        {item.credential_url ? (
          <p className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-[0.66rem] text-primary-ink">
            <BadgeCheck className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.credential_url}</span>
          </p>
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
        title="Delete this certification?"
        description={`“${item.title}” from ${item.issuing_organization} will be removed from your portfolio.`}
        onConfirm={async () => {
          await remove.mutateAsync(item.id)
          toast.success('Certification deleted')
        }}
      />
    </div>
  )
}

export default function CertificationsPage() {
  const query = useAdminRows<Certification>('certifications')
  const [dialog, setDialog] = useState<{ item: Certification | null } | null>(null)
  useSeo({ title: 'Certifications · Portfolio Studio', noindex: true })

  const items = query.data ?? []
  const nextOrder = items.reduce((max, item) => Math.max(max, item.display_order), 0) + 10

  return (
    <div>
      <AdminPageHeader
        title="Certifications"
        description="Professional credentials with certificate previews and verification links."
        actions={
          <Button type="button" size="sm" onClick={() => setDialog({ item: null })} disabled={query.isPending || query.isError}>
            <Plus className="size-4" aria-hidden="true" />
            Add certification
          </Button>
        }
      />

      {query.isPending ? (
        <AdminListSkeleton rows={3} />
      ) : query.isError ? (
        <AdminErrorState description={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={BadgeCheck}
          title="No certifications yet"
          description="Add certificates and credentials to build trust with visitors and recruiters."
          action={
            <Button type="button" size="sm" variant="secondary" onClick={() => setDialog({ item: null })}>
              <Plus className="size-4" aria-hidden="true" />
              Add certification
            </Button>
          }
        />
      ) : (
        <SortableList
          table="certifications"
          rows={items}
          itemLabel={(item) => item.title}
          renderItem={(item) => <CertificationRow item={item} onEdit={() => setDialog({ item })} />}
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
            <CertificationDialog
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
