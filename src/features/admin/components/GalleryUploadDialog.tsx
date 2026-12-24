import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { CircleAlert, CircleCheck, ImagePlus, LoaderCircle, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { invalidateAdmin, adminKeys } from '../api'
import { BUCKET_RULES, removeUploadedMedia, uploadMediaFile, validateFileForBucket } from '@/lib/storage'
import { supabase } from '@/lib/supabase'
import { getErrorMessage } from '@/lib/errors'
import { formatBytes } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { NONE_VALUE } from './AdminUI'
import type { GalleryCategory } from '@/types/portfolio'

interface SelectedFile {
  key: string
  file: File
  previewUrl: string
  progress: number
  status: 'pending' | 'uploading' | 'error'
  error?: string
}

function makeKey() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function titleFromFileName(name: string): string {
  return (
    name
      .replace(/\.[^.]+$/, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 140) || 'Gallery photo'
  )
}

function GalleryUploadForm({
  categories,
  nextOrder,
  defaultCategoryId,
  onClose,
}: {
  categories: GalleryCategory[]
  nextOrder: number
  defaultCategoryId?: string | null
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<SelectedFile[]>([])
  const [categoryId, setCategoryId] = useState<string>(
    defaultCategoryId && categories.some((c) => c.id === defaultCategoryId) ? defaultCategoryId : NONE_VALUE,
  )
  const [visible, setVisible] = useState(true)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [selectionError, setSelectionError] = useState<string | null>(null)

  const rule = BUCKET_RULES.gallery
  const filesRef = useRef(files)
  useEffect(() => {
    filesRef.current = files
  }, [files])

  useEffect(
    () => () => {
      for (const item of filesRef.current) URL.revokeObjectURL(item.previewUrl)
    },
    [],
  )

  function addFiles(incoming: FileList | File[]) {
    setSelectionError(null)
    const accepted: SelectedFile[] = []
    const rejected: string[] = []
    for (const file of Array.from(incoming)) {
      const error = validateFileForBucket(file, 'gallery')
      if (error) {
        rejected.push(`${file.name}: ${error}`)
        continue
      }
      accepted.push({
        key: makeKey(),
        file,
        previewUrl: URL.createObjectURL(file),
        progress: 0,
        status: 'pending',
      })
    }
    if (accepted.length > 0) setFiles((current) => [...current, ...accepted])
    if (rejected.length > 0) setSelectionError(rejected.slice(0, 3).join(' '))
  }

  function removeFile(key: string) {
    setFiles((current) => {
      const target = current.find((item) => item.key === key)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return current.filter((item) => item.key !== key)
    })
  }

  function patchFile(key: string, patch: Partial<SelectedFile>) {
    setFiles((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)))
  }

  async function handleUpload() {
    if (files.length === 0 || uploading) return
    setUploading(true)
    setSelectionError(null)

    const failed: SelectedFile[] = []
    let succeeded = 0
    let order = nextOrder

    for (const item of files) {
      patchFile(item.key, { status: 'uploading', progress: 0, error: undefined })
      try {
        const uploaded = await uploadMediaFile({
          file: item.file,
          bucket: 'gallery',
          folder: 'photos',
          onProgress: (progress) => patchFile(item.key, { progress }),
        })

        const { error } = await supabase.from('gallery_images').insert({
          title: titleFromFileName(item.file.name),
          caption: '',
          category_id: categoryId === NONE_VALUE ? null : categoryId,
          image_url: uploaded.url,
          is_featured: false,
          is_visible: visible,
          display_order: order,
        })
        if (error) {
          // The file is not referenced by gallery content; roll it back.
          await removeUploadedMedia('gallery', uploaded.path, uploaded.mediaId)
          throw error
        }

        order += 10
        succeeded += 1
        URL.revokeObjectURL(item.previewUrl)
      } catch (error) {
        failed.push({
          ...item,
          status: 'error',
          progress: 0,
          error: getErrorMessage(error),
        })
      }
    }

    setFiles(failed)
    setUploading(false)

    if (succeeded > 0) {
      invalidateAdmin(queryClient, 'gallery_images')
      void queryClient.invalidateQueries({ queryKey: adminKeys.table('media') })
      void queryClient.invalidateQueries({ queryKey: adminKeys.mediaUsage })
    }

    if (failed.length === 0) {
      toast.success(`${succeeded} ${succeeded === 1 ? 'photo' : 'photos'} added to the gallery`)
      onClose()
    } else {
      toast.error(
        succeeded > 0
          ? `${succeeded} uploaded, ${failed.length} failed. Review the errors and try again.`
          : 'The upload failed. Review the errors and try again.',
      )
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Add gallery photos</DialogTitle>
        <DialogDescription>
          Upload JPG, PNG, WebP, GIF or AVIF images up to {formatBytes(rule.maxBytes)} each. You can edit titles,
          captions and categories afterwards.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4">
        <div
          role="button"
          tabIndex={0}
          onClick={() => !uploading && inputRef.current?.click()}
          onKeyDown={(event) => {
            if ((event.key === 'Enter' || event.key === ' ') && !uploading) {
              event.preventDefault()
              inputRef.current?.click()
            }
          }}
          onDragOver={(event) => {
            event.preventDefault()
            if (!uploading) setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            if (!uploading && event.dataTransfer.files.length > 0) addFiles(event.dataTransfer.files)
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-colors ${
            dragging ? 'border-primary bg-primary/10' : 'border-border bg-muted/25 hover:border-primary/50 hover:bg-muted/40'
          } ${uploading ? 'pointer-events-none opacity-60' : ''}`}
        >
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary/12 text-primary-ink">
            <ImagePlus className="size-5" aria-hidden="true" />
          </span>
          <p className="text-sm font-semibold text-foreground">Drag photos here or click to browse</p>
          <p className="text-xs text-muted-foreground">Select several images at once to upload them together.</p>
          <input
            ref={inputRef}
            type="file"
            accept={rule.accept}
            multiple
            className="sr-only"
            tabIndex={-1}
            onChange={(event) => {
              if (event.target.files?.length) addFiles(event.target.files)
              event.target.value = ''
            }}
          />
        </div>

        {selectionError ? (
          <p role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/8 px-3 py-2 text-xs leading-relaxed text-destructive">
            <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {selectionError}
          </p>
        ) : null}

        {files.length > 0 ? (
          <ul className="grid max-h-72 gap-2 overflow-y-auto pr-1">
            {files.map((item) => (
              <li
                key={item.key}
                className="flex items-center gap-3 rounded-xl border border-border bg-background/50 p-2.5"
              >
                <img
                  src={item.previewUrl}
                  alt=""
                  className="size-14 shrink-0 rounded-lg border border-border/70 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{item.file.name}</p>
                  <p className="text-xs text-muted-foreground">{formatBytes(item.file.size)}</p>
                  {item.status === 'uploading' ? (
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full bg-primary transition-[width] duration-200"
                          style={{ width: `${item.progress}%` }}
                        />
                      </span>
                      <span className="w-9 text-right font-mono text-[0.66rem] text-muted-foreground">
                        {item.progress}%
                      </span>
                    </div>
                  ) : null}
                  {item.status === 'error' && item.error ? (
                    <p className="mt-1 flex items-start gap-1 text-xs leading-snug text-destructive">
                      <CircleAlert className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                      {item.error}
                    </p>
                  ) : null}
                </div>
                {item.status === 'error' ? (
                  <CircleAlert className="size-4 shrink-0 text-destructive" aria-hidden="true" />
                ) : null}
                {item.status === 'pending' ? (
                  <CircleCheck className="size-4 shrink-0 text-muted-foreground/50" aria-hidden="true" />
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={uploading}
                  onClick={() => removeFile(item.key)}
                  aria-label={`Remove ${item.file.name}`}
                  title="Remove"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="gallery-upload-category">Category</Label>
            <Select value={categoryId} onValueChange={setCategoryId} disabled={uploading}>
              <SelectTrigger id="gallery-upload-category">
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
          </div>
          <div className="flex items-end">
            <label className="flex h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-background/45 px-3.5">
              <span className="text-sm font-medium text-foreground">Visible on the public site</span>
              <Switch checked={visible} onCheckedChange={setVisible} disabled={uploading} />
            </label>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onClose} disabled={uploading}>
          Cancel
        </Button>
        <Button type="button" onClick={() => void handleUpload()} disabled={files.length === 0 || uploading}>
          {uploading ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Upload className="size-4" aria-hidden="true" />
          )}
          {uploading
            ? 'Uploading…'
            : files.some((item) => item.status === 'error')
              ? `Retry ${files.length} ${files.length === 1 ? 'photo' : 'photos'}`
              : `Upload ${files.length || ''} ${files.length === 1 ? 'photo' : 'photos'}`}
        </Button>
      </DialogFooter>
    </>
  )
}

export function GalleryUploadDialog({
  open,
  onOpenChange,
  categories,
  nextOrder,
  defaultCategoryId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  categories: GalleryCategory[]
  nextOrder: number
  defaultCategoryId?: string | null
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogContent className="max-w-2xl">
        {open ? (
          <GalleryUploadForm
            categories={categories}
            nextOrder={nextOrder}
            defaultCategoryId={defaultCategoryId}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
