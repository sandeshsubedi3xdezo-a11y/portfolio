import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Check, ImagePlus, Images, LoaderCircle, Save, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { adminKeys, invalidateAdmin, useDeleteRow, useSaveRow } from '../api'
import { BUCKET_RULES, removeUploadedMedia, uploadMediaFile, validateFileForBucket } from '@/lib/storage'
import { supabase } from '@/lib/supabase'
import { getErrorMessage } from '@/lib/errors'
import { formatBytes } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/States'
import { SortableList } from './SortableList'
import type { Project, ProjectImage } from '@/types/portfolio'

export type ProjectImageRow = ProjectImage & { project_id: string }

interface UploadEntry {
  key: string
  name: string
  progress: number
  status: 'uploading' | 'done' | 'error'
  error?: string
}

function ImageCaptionRow({ image }: { image: ProjectImageRow }) {
  const save = useSaveRow('project_images')
  const remove = useDeleteRow('project_images')
  const [caption, setCaption] = useState(image.caption)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const dirty = caption.trim() !== image.caption

  async function handleSave() {
    try {
      await save.mutateAsync({ id: image.id, values: { caption: caption.trim() } })
      toast.success('Caption saved')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl border border-border/70 bg-muted sm:w-28">
        <img src={image.image_url} alt="" loading="lazy" className="size-full object-cover" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Input
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            placeholder="Screenshot caption (optional)"
            maxLength={240}
            aria-label="Screenshot caption"
            className="h-10 text-sm"
          />
          {dirty ? (
            <Button
              type="button"
              size="icon"
              variant="default"
              onClick={() => void handleSave()}
              disabled={save.isPending}
              aria-label="Save caption"
              title="Save caption"
              className="size-10 shrink-0"
            >
              {save.isPending ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="size-4" aria-hidden="true" />
              )}
            </Button>
          ) : (
            <span className="hidden size-10 shrink-0 items-center justify-center text-muted-foreground/40 sm:flex">
              <Save className="size-4" aria-hidden="true" />
            </span>
          )}
        </div>
        <p className="mt-1.5 truncate font-mono text-[0.66rem] text-muted-foreground">{image.image_url}</p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setConfirmOpen(true)}
        aria-label="Delete screenshot"
        title="Delete screenshot"
        className="size-9 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </Button>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this screenshot?"
        description="It will be removed from the project gallery immediately. The uploaded file stays in the media library."
        confirmLabel="Delete screenshot"
        onConfirm={async () => {
          await remove.mutateAsync(image.id)
          toast.success('Screenshot removed')
        }}
      />
    </div>
  )
}

function ProjectImagesManager({
  project,
  images,
  nextOrder,
  onClose,
}: {
  project: Project
  images: ProjectImageRow[]
  nextOrder: number
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploads, setUploads] = useState<UploadEntry[]>([])
  const [uploading, setUploading] = useState(false)
  const mountedRef = useRef(true)
  const rule = BUCKET_RULES.projects

  useEffect(
    () => () => {
      mountedRef.current = false
    },
    [],
  )

  async function handleFiles(fileList: FileList) {
    const files = Array.from(fileList)
    if (files.length === 0 || uploading) return
    const accepted: File[] = []
    const entries: UploadEntry[] = []
    for (const file of files) {
      const validation = validateFileForBucket(file, 'projects')
      if (validation) {
        toast.error(`${file.name}: ${validation}`)
        continue
      }
      accepted.push(file)
      entries.push({ key: `${file.name}-${file.size}-${file.lastModified}`, name: file.name, progress: 0, status: 'uploading' })
    }
    if (accepted.length === 0) return

    setUploads(entries)
    setUploading(true)
    let order = nextOrder
    let succeeded = 0
    const results: UploadEntry[] = []

    for (let index = 0; index < accepted.length; index += 1) {
      const file = accepted[index]!
      const entry = entries[index]!
      try {
        const uploaded = await uploadMediaFile({
          file,
          bucket: 'projects',
          folder: 'screenshots',
          onProgress: (progress) => {
            if (!mountedRef.current) return
            setUploads((current) => current.map((item) => (item.key === entry.key ? { ...item, progress } : item)))
          },
        })
        const { error } = await supabase.from('project_images').insert({
          project_id: project.id,
          image_url: uploaded.url,
          caption: '',
          display_order: order,
        })
        if (error) {
          await removeUploadedMedia('projects', uploaded.path, uploaded.mediaId)
          throw error
        }
        order += 10
        succeeded += 1
        results.push({ ...entry, progress: 100, status: 'done' })
      } catch (error) {
        results.push({ ...entry, progress: 0, status: 'error', error: getErrorMessage(error) })
      }
      if (mountedRef.current) setUploads([...results])
    }

    if (succeeded > 0) {
      invalidateAdmin(queryClient, 'project_images')
      void queryClient.invalidateQueries({ queryKey: adminKeys.table('media') })
      void queryClient.invalidateQueries({ queryKey: adminKeys.mediaUsage })
      toast.success(`${succeeded} ${succeeded === 1 ? 'screenshot' : 'screenshots'} added`)
    }
    if (results.some((item) => item.status === 'error')) {
      toast.error('Some screenshots could not be uploaded. See the details above.')
    }
    setUploading(false)
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Screenshots — {project.title}</DialogTitle>
        <DialogDescription>
          Images shown in this project’s public gallery. Drag the handle or use the arrows to reorder them. Each image
          can be up to {formatBytes(rule.maxBytes)}.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-border bg-muted/25 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary-ink">
              <ImagePlus className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">Add project screenshots</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                PNG, JPG, WebP, GIF or AVIF. Select several files at once.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept={rule.accept}
              multiple
              className="sr-only"
              tabIndex={-1}
              onChange={(event) => {
                if (event.target.files?.length) void handleFiles(event.target.files)
                event.target.value = ''
              }}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="size-4" aria-hidden="true" />
              )}
              {uploading ? 'Uploading…' : 'Choose images'}
            </Button>
          </div>
        </div>

        {uploads.length > 0 ? (
          <ul className="grid max-h-44 gap-2 overflow-y-auto pr-1">
            {uploads.map((item) => (
              <li
                key={item.key}
                className="flex items-center gap-3 rounded-xl border border-border bg-background/50 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-foreground">{item.name}</p>
                  {item.status === 'uploading' ? (
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full bg-primary transition-[width] duration-200"
                          style={{ width: `${item.progress}%` }}
                        />
                      </span>
                      <span className="w-9 text-right font-mono text-[0.64rem] text-muted-foreground">
                        {item.progress}%
                      </span>
                    </div>
                  ) : null}
                  {item.status === 'error' ? (
                    <p className="mt-0.5 text-xs leading-snug text-destructive">{item.error}</p>
                  ) : null}
                </div>
                {item.status === 'done' ? (
                  <Check className="size-4 shrink-0 text-success" aria-hidden="true" />
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}

        {images.length > 0 ? (
          <SortableList
            table="project_images"
            rows={images}
            itemLabel={(image) => image.caption || 'screenshot'}
            itemClassName="bg-background/40"
            renderItem={(image) => <ImageCaptionRow image={image} />}
          />
        ) : (
          <EmptyState
            icon={Images}
            title="No screenshots yet"
            description="Upload product views, interface details or demo stills. They will appear in a gallery on the project page."
          />
        )}
      </div>

      <div className="flex justify-end border-t border-border/70 pt-4">
        <Button type="button" variant="secondary" onClick={onClose} disabled={uploading}>
          Done
        </Button>
      </div>
    </>
  )
}

export function ProjectImagesDialog({
  project,
  images,
  nextOrder,
  onClose,
}: {
  project: Project | null
  images: ProjectImageRow[]
  nextOrder: number
  onClose: () => void
}) {
  return (
    <Dialog
      open={project !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className="max-w-3xl">
        {project ? (
          <ProjectImagesManager
            key={project.id}
            project={project}
            images={images}
            nextOrder={nextOrder}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
