import { useState, type ChangeEvent } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ImagePlus, Images, Layers, LoaderCircle, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAdminRows, useDeleteRow, useSaveRow } from '@/features/admin/api'
import {
  galleryCategorySchema,
  galleryImageSchema,
  type GalleryCategoryFormValues,
  type GalleryImageFormValues,
} from '@/features/admin/schemas'
import {
  AdminErrorState,
  AdminListSkeleton,
  AdminPageHeader,
  Field,
  NONE_VALUE,
  StatusPill,
  SwitchField,
} from '@/features/admin/components/AdminUI'
import { GalleryUploadDialog } from '@/features/admin/components/GalleryUploadDialog'
import { MediaUploadField } from '@/features/admin/components/MediaUpload'
import { SortableList } from '@/features/admin/components/SortableList'
import { useSeo } from '@/hooks/useSeo'
import { getErrorMessage } from '@/lib/errors'
import { slugify } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/States'
import type { GalleryCategory, GalleryImage } from '@/types/portfolio'

type DialogState =
  | { kind: 'category'; category: GalleryCategory | null }
  | { kind: 'image'; image: GalleryImage | null }

/* -------------------------------------------------------------------------- */
/* Category dialog                                                            */
/* -------------------------------------------------------------------------- */
function CategoryDialog({
  category,
  nextOrder,
  onClose,
}: {
  category: GalleryCategory | null
  nextOrder: number
  onClose: () => void
}) {
  const save = useSaveRow<GalleryCategory>('gallery_categories')
  const [manualSlug, setManualSlug] = useState(Boolean(category))
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<GalleryCategoryFormValues>({
    resolver: zodResolver(galleryCategorySchema),
    defaultValues: { name: category?.name ?? '', slug: category?.slug ?? '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        id: category?.id,
        values: {
          name: values.name,
          slug: values.slug,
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
        <DialogTitle>{category ? 'Edit gallery category' : 'New gallery category'}</DialogTitle>
        <DialogDescription>Categories become filter tabs above the public gallery.</DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="gallery-cat-name" error={errors.name?.message} required>
          <Input
            id="gallery-cat-name"
            placeholder="Travel"
            {...register('name', {
              onChange: (event: ChangeEvent<HTMLInputElement>) => {
                if (!manualSlug) setValue('slug', slugify(event.target.value), { shouldValidate: true })
              },
            })}
          />
        </Field>
        <Field label="Slug" htmlFor="gallery-cat-slug" error={errors.slug?.message} hint="Lowercase, hyphens" required>
          <Input
            id="gallery-cat-slug"
            placeholder="travel"
            className="font-mono text-xs"
            {...register('slug', { onChange: () => setManualSlug(true) })}
          />
        </Field>
      </div>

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
/* Image dialog                                                               */
/* -------------------------------------------------------------------------- */
function ImageDialog({
  image,
  categories,
  nextOrder,
  onClose,
}: {
  image: GalleryImage | null
  categories: GalleryCategory[]
  nextOrder: number
  onClose: () => void
}) {
  const save = useSaveRow<GalleryImage>('gallery_images')
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<GalleryImageFormValues>({
    resolver: zodResolver(galleryImageSchema),
    defaultValues: {
      title: image?.title ?? '',
      caption: image?.caption ?? '',
      category_id:
        image?.category_id && categories.some((category) => category.id === image.category_id)
          ? image.category_id
          : NONE_VALUE,
      image_url: image?.image_url ?? '',
      is_featured: image?.is_featured ?? false,
      is_visible: image?.is_visible ?? true,
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        id: image?.id,
        values: {
          title: values.title,
          caption: values.caption,
          category_id: values.category_id === NONE_VALUE ? null : values.category_id,
          image_url: values.image_url,
          is_featured: values.is_featured,
          is_visible: values.is_visible,
          ...(image ? {} : { display_order: nextOrder }),
        },
      })
      toast.success(image ? 'Photo updated' : 'Photo added')
      onClose()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  const pending = isSubmitting || save.isPending

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{image ? 'Edit gallery photo' : 'Add a gallery photo'}</DialogTitle>
        <DialogDescription>Add a title and caption for the lightbox, or keep things minimal.</DialogDescription>
      </DialogHeader>

      <Controller
        control={control}
        name="image_url"
        render={({ field, fieldState }) => (
          <MediaUploadField
            id="gallery-image-url"
            label="Image"
            bucket="gallery"
            folder="photos"
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
            required
            hint="JPG, PNG, WebP, GIF or AVIF · up to 5 MB"
          />
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" htmlFor="gallery-image-title" error={errors.title?.message} hint="Optional">
          <Input id="gallery-image-title" placeholder="Sunrise over Phewa Lake" {...register('title')} />
        </Field>
        <Field label="Category" htmlFor="gallery-image-category" error={errors.category_id?.message}>
          <Controller
            control={control}
            name="category_id"
            render={({ field }) => (
              <Select value={field.value || NONE_VALUE} onValueChange={field.onChange}>
                <SelectTrigger id="gallery-image-category">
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

      <Field label="Caption" htmlFor="gallery-image-caption" error={errors.caption?.message} hint="Optional · max 400 chars">
        <Textarea
          id="gallery-image-caption"
          rows={2}
          placeholder="A sentence about where this was taken or why it matters."
          {...register('caption')}
        />
      </Field>

      <div className="grid gap-3 sm:grid-cols-2">
        <Controller
          control={control}
          name="is_featured"
          render={({ field }) => (
            <SwitchField
              label="Featured photo"
              description="Adds a golden star badge in the gallery."
              checked={field.value}
              onCheckedChange={field.onChange}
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
      </div>

      <div className="flex justify-end gap-2 border-t border-border/70 pt-4">
        <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
          {image ? 'Save photo' : 'Add photo'}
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
  imageCount,
  onEdit,
}: {
  category: GalleryCategory
  imageCount: number
  onEdit: () => void
}) {
  const remove = useDeleteRow('gallery_categories')
  const [confirmOpen, setConfirmOpen] = useState(false)

  return (
    <div className="flex items-center gap-2 py-0.5">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{category.name}</p>
        <p className="mt-0.5 truncate font-mono text-[0.66rem] text-muted-foreground">
          /{category.slug} · {imageCount} photo{imageCount === 1 ? '' : 's'}
        </p>
      </div>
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
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this gallery category?"
        description={
          imageCount > 0
            ? `Photos in “${category.name}” will remain in the gallery without a category.`
            : `“${category.name}” will be removed permanently.`
        }
        onConfirm={async () => {
          await remove.mutateAsync(category.id)
          toast.success('Gallery category deleted')
        }}
      />
    </div>
  )
}

function ImageVisibilitySwitch({ image }: { image: GalleryImage }) {
  const save = useSaveRow<GalleryImage>('gallery_images')

  async function toggle(checked: boolean) {
    try {
      await save.mutateAsync({ id: image.id, values: { is_visible: checked } })
      toast.success(checked ? 'Photo is now visible' : 'Photo hidden from the public gallery')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Switch
        checked={image.is_visible}
        onCheckedChange={(checked) => void toggle(checked)}
        disabled={save.isPending}
        aria-label={image.is_visible ? 'Hide photo from public gallery' : 'Show photo in public gallery'}
      />
      <span className="hidden text-[0.66rem] font-medium text-muted-foreground sm:inline">
        {image.is_visible ? 'Visible' : 'Hidden'}
      </span>
    </div>
  )
}

function ImageRow({
  image,
  categoryName,
  onEdit,
}: {
  image: GalleryImage
  categoryName: string | null
  onEdit: () => void
}) {
  const remove = useDeleteRow('gallery_images')
  const [confirmOpen, setConfirmOpen] = useState(false)

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl border border-border bg-muted sm:w-24">
        <img src={image.image_url} alt="" loading="lazy" className="size-full object-cover" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-sm font-semibold text-foreground">{image.title || 'Untitled photo'}</h3>
          {image.is_featured ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#f0b35c]/35 bg-[#f0b35c]/10 px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-wider text-[#a56a16]">
              <Star className="size-2.5 fill-current" aria-hidden="true" />
              Featured
            </span>
          ) : null}
        </div>
        {image.caption ? (
          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{image.caption}</p>
        ) : null}
        <p className="mt-1 flex flex-wrap items-center gap-2 text-[0.66rem] text-muted-foreground">
          {categoryName ? (
            <span className="rounded-full border border-border bg-muted/50 px-2 py-0.5 font-medium">{categoryName}</span>
          ) : (
            <span className="text-muted-foreground/70">Uncategorized</span>
          )}
          <StatusPill published={image.is_visible} labels={['Visible', 'Hidden']} />
        </p>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-1 sm:justify-end">
        <ImageVisibilitySwitch image={image} />
        <Button type="button" variant="ghost" size="icon-sm" onClick={onEdit} aria-label="Edit photo" title="Edit">
          <Pencil className="size-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setConfirmOpen(true)}
          aria-label="Delete photo"
          title="Delete"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </Button>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Remove this photo from the gallery?"
        description="The gallery entry will be deleted. The uploaded file stays in the media library."
        confirmLabel="Remove photo"
        onConfirm={async () => {
          await remove.mutateAsync(image.id)
          toast.success('Photo removed from gallery')
        }}
      />
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */
export default function GalleryPage() {
  const imagesQuery = useAdminRows<GalleryImage>('gallery_images')
  const categoriesQuery = useAdminRows<GalleryCategory>('gallery_categories')
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const [uploadOpen, setUploadOpen] = useState(false)

  useSeo({ title: 'Gallery · Portfolio Studio', noindex: true })

  const images = imagesQuery.data ?? []
  const categories = categoriesQuery.data ?? []
  const categoryNameById = new Map(categories.map((category) => [category.id, category.name]))
  const nextImageOrder = images.reduce((max, item) => Math.max(max, item.display_order), 0) + 10
  const nextCategoryOrder = categories.reduce((max, item) => Math.max(max, item.display_order), 0) + 10

  const loading = imagesQuery.isPending || categoriesQuery.isPending
  const failed = imagesQuery.isError || categoriesQuery.isError

  return (
    <div>
      <AdminPageHeader
        title="Gallery"
        description="A masonry photo gallery with lightbox, filters and optional captions."
        actions={
          <>
            <Button
              type="button"
              size="sm"
              onClick={() => setUploadOpen(true)}
              disabled={loading || failed}
            >
              <ImagePlus className="size-4" aria-hidden="true" />
              Upload photos
            </Button>
          </>
        }
      />

      {loading ? (
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="space-y-3 xl:col-span-8">
            <AdminListSkeleton rows={4} />
          </div>
          <div className="space-y-3 xl:col-span-4">
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-20 w-full rounded-2xl" />
          </div>
        </div>
      ) : failed ? (
        <AdminErrorState
          description={getErrorMessage(imagesQuery.error ?? categoriesQuery.error)}
          onRetry={() => {
            void imagesQuery.refetch()
            void categoriesQuery.refetch()
          }}
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-12">
          <section className="rounded-2xl border border-border bg-card/75 p-5 shadow-soft backdrop-blur sm:p-6 xl:col-span-8">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
                  <Images className="size-5 text-primary-ink" aria-hidden="true" />
                  Photos
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {images.length} photo{images.length === 1 ? '' : 's'} · drag to set their order in the gallery.
                </p>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={() => setDialog({ kind: 'image', image: null })}>
                <Plus className="size-4" aria-hidden="true" />
                Add one
              </Button>
            </div>

            {images.length === 0 ? (
              <EmptyState
                icon={Images}
                title="Your gallery is empty"
                description="Upload several photos at once and organize them into categories. Hidden photos stay available here for later."
                action={
                  <Button type="button" size="sm" variant="secondary" onClick={() => setUploadOpen(true)}>
                    <ImagePlus className="size-4" aria-hidden="true" />
                    Upload photos
                  </Button>
                }
              />
            ) : (
              <SortableList
                table="gallery_images"
                rows={images}
                itemLabel={(image) => image.title || 'photo'}
                renderItem={(image) => (
                  <ImageRow
                    image={image}
                    categoryName={image.category_id ? (categoryNameById.get(image.category_id) ?? null) : null}
                    onEdit={() => setDialog({ kind: 'image', image })}
                  />
                )}
              />
            )}
          </section>

          <section className="h-fit rounded-2xl border border-border bg-card/75 p-5 shadow-soft backdrop-blur sm:p-6 xl:col-span-4">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
                  <Layers className="size-5 text-primary-ink" aria-hidden="true" />
                  Categories
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Tabs visitors can use to filter the gallery.
                </p>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={() => setDialog({ kind: 'category', category: null })}>
                <Plus className="size-4" aria-hidden="true" />
                Add
              </Button>
            </div>

            {categories.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-muted/25 p-4 text-xs leading-relaxed text-muted-foreground">
                No categories yet. Add options like Travel, Work or Events to help visitors explore your photos.
              </p>
            ) : (
              <SortableList
                table="gallery_categories"
                rows={categories}
                itemLabel={(category) => category.name}
                itemClassName="bg-background/40"
                renderItem={(category) => (
                  <CategoryRow
                    category={category}
                    imageCount={images.filter((image) => image.category_id === category.id).length}
                    onEdit={() => setDialog({ kind: 'category', category })}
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
          {dialog?.kind === 'image' ? (
            <ImageDialog
              key={dialog.image?.id ?? 'new-image'}
              image={dialog.image}
              categories={categories}
              nextOrder={nextImageOrder}
              onClose={() => setDialog(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <GalleryUploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        categories={categories}
        nextOrder={nextImageOrder}
      />
    </div>
  )
}
