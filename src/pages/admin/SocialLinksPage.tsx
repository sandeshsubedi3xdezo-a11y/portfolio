import { useState, type ChangeEvent } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link2, LoaderCircle, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAdminRows, useDeleteRow, useSaveRow } from '@/features/admin/api'
import { socialLinkSchema, type SocialLinkFormValues } from '@/features/admin/schemas'
import {
  AdminErrorState,
  AdminListSkeleton,
  AdminPageHeader,
  Field,
  IconField,
  StatusPill,
  SwitchField,
} from '@/features/admin/components/AdminUI'
import { SortableList } from '@/features/admin/components/SortableList'
import { useSeo } from '@/hooks/useSeo'
import { getErrorMessage } from '@/lib/errors'
import { DynamicIcon, SOCIAL_ICON_OPTIONS, suggestSocialIcon } from '@/lib/icons'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/States'
import type { SocialLink } from '@/types/portfolio'

const PLATFORM_SUGGESTIONS = [
  'GitHub',
  'LinkedIn',
  'X (Twitter)',
  'Instagram',
  'YouTube',
  'Facebook',
  'Dribbble',
  'Behance',
  'Email',
]

function toFormValues(link: SocialLink | null): SocialLinkFormValues {
  return {
    platform: link?.platform ?? '',
    label: link?.label ?? '',
    url: link?.url ?? '',
    icon: link?.icon ?? '',
    is_visible: link?.is_visible ?? true,
  }
}

function SocialLinkDialog({
  link,
  nextOrder,
  onClose,
}: {
  link: SocialLink | null
  nextOrder: number
  onClose: () => void
}) {
  const save = useSaveRow<SocialLink>('social_links')
  const [manualIcon, setManualIcon] = useState(Boolean(link?.icon))
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SocialLinkFormValues>({
    resolver: zodResolver(socialLinkSchema),
    defaultValues: toFormValues(link),
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        id: link?.id,
        values: {
          platform: values.platform,
          label: values.label,
          url: values.url,
          icon: values.icon || suggestSocialIcon(values.platform),
          is_visible: values.is_visible,
          ...(link ? {} : { display_order: nextOrder }),
        },
      })
      toast.success(link ? 'Social link updated' : 'Social link added')
      onClose()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  const pending = isSubmitting || save.isPending

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{link ? 'Edit social link' : 'Add social link'}</DialogTitle>
        <DialogDescription>
          These links appear in the hero, contact section and footer. Drag rows on the list to reorder them.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Platform" htmlFor="social-platform" error={errors.platform?.message} required>
          <Input
            id="social-platform"
            list="social-platform-suggestions"
            placeholder="GitHub"
            autoComplete="off"
            {...register('platform', {
              onChange: (event: ChangeEvent<HTMLInputElement>) => {
                if (!manualIcon) {
                  setValue('icon', suggestSocialIcon(event.target.value), { shouldValidate: true })
                }
              },
            })}
          />
          <datalist id="social-platform-suggestions">
            {PLATFORM_SUGGESTIONS.map((platform) => (
              <option key={platform} value={platform} />
            ))}
          </datalist>
        </Field>
        <Field label="Label" htmlFor="social-label" error={errors.label?.message} hint="Optional · e.g. @yourhandle">
          <Input id="social-label" placeholder="@yourhandle" {...register('label')} />
        </Field>
      </div>

      <Field label="URL" htmlFor="social-url" error={errors.url?.message} hint="Must start with https://" required>
        <Input id="social-url" type="url" placeholder="https://github.com/yourname" {...register('url')} />
      </Field>

      <Field
        label="Icon"
        htmlFor="social-icon"
        error={errors.icon?.message}
        hint="Brand glyphs (github, linkedin, x, instagram…) or a Lucide icon name"
      >
        <Controller
          control={control}
          name="icon"
          render={({ field }) => (
            <IconField
              id="social-icon"
              value={field.value}
              onChange={(value) => {
                setManualIcon(true)
                field.onChange(value)
              }}
              options={SOCIAL_ICON_OPTIONS}
              placeholder="github"
            />
          )}
        />
      </Field>

      <Controller
        control={control}
        name="is_visible"
        render={({ field }) => (
          <SwitchField
            label="Visible on the public site"
            description="Hidden links stay here but disappear from every public section."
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
          {link ? 'Save link' : 'Add link'}
        </Button>
      </div>
    </form>
  )
}

function VisibilitySwitch({ link }: { link: SocialLink }) {
  const save = useSaveRow<SocialLink>('social_links')

  async function toggle(checked: boolean) {
    try {
      await save.mutateAsync({ id: link.id, values: { is_visible: checked } })
      toast.success(checked ? `${link.platform} is now visible` : `${link.platform} hidden from the site`)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <Switch
      checked={link.is_visible}
      onCheckedChange={(checked) => void toggle(checked)}
      disabled={save.isPending}
      aria-label={link.is_visible ? `Hide ${link.platform}` : `Show ${link.platform}`}
    />
  )
}

function SocialLinkRow({ link, onEdit }: { link: SocialLink; onEdit: () => void }) {
  const remove = useDeleteRow('social_links')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const iconName = link.icon || suggestSocialIcon(link.platform)

  return (
    <div className="flex items-center gap-3 py-0.5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background/60 text-primary-ink">
        <DynamicIcon name={iconName} className="size-4.5" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-foreground">{link.platform}</p>
          {link.label ? <span className="text-xs text-muted-foreground">{link.label}</span> : null}
          <StatusPill published={link.is_visible} labels={['Visible', 'Hidden']} />
        </div>
        <p className="mt-0.5 truncate font-mono text-[0.66rem] text-muted-foreground">{link.url}</p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <VisibilitySwitch link={link} />
        <Button type="button" variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Edit ${link.platform}`} title="Edit">
          <Pencil className="size-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setConfirmOpen(true)}
          aria-label={`Delete ${link.platform}`}
          title="Delete"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this social link?"
        description={`“${link.platform}” will be removed from the hero, contact section and footer.`}
        onConfirm={async () => {
          await remove.mutateAsync(link.id)
          toast.success('Social link deleted')
        }}
      />
    </div>
  )
}

export default function SocialLinksPage() {
  const query = useAdminRows<SocialLink>('social_links')
  const [dialog, setDialog] = useState<{ link: SocialLink | null } | null>(null)
  useSeo({ title: 'Social links · Portfolio Studio', noindex: true })

  const links = query.data ?? []
  const nextOrder = links.reduce((max, link) => Math.max(max, link.display_order), 0) + 10

  return (
    <div>
      <AdminPageHeader
        title="Social links"
        description="Connect GitHub, LinkedIn, X and anywhere else visitors can find your work."
        actions={
          <Button
            type="button"
            size="sm"
            onClick={() => setDialog({ link: null })}
            disabled={query.isPending || query.isError}
          >
            <Plus className="size-4" aria-hidden="true" />
            Add social link
          </Button>
        }
      />

      {query.isPending ? (
        <AdminListSkeleton rows={4} />
      ) : query.isError ? (
        <AdminErrorState description={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : links.length === 0 ? (
        <EmptyState
          icon={Link2}
          title="No social links yet"
          description="Add the profiles you want visitors and recruiters to find first."
          action={
            <Button type="button" size="sm" variant="secondary" onClick={() => setDialog({ link: null })}>
              <Plus className="size-4" aria-hidden="true" />
              Add your first link
            </Button>
          }
        />
      ) : (
        <SortableList
          table="social_links"
          rows={links}
          itemLabel={(link) => link.platform}
          renderItem={(link) => <SocialLinkRow link={link} onEdit={() => setDialog({ link })} />}
        />
      )}

      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null)
        }}
      >
        <DialogContent className="max-w-xl">
          {dialog ? (
            <SocialLinkDialog
              key={dialog.link?.id ?? 'new'}
              link={dialog.link}
              nextOrder={nextOrder}
              onClose={() => setDialog(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
