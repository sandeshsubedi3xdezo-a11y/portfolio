import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  Copy,
  Database,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Search,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { adminKeys, invalidateAdmin, useAdminRows, useMediaUsage } from '@/features/admin/api'
import { AdminErrorState, AdminPageHeader } from '@/features/admin/components/AdminUI'
import { MediaUploadButton } from '@/features/admin/components/MediaUpload'
import { useSeo } from '@/hooks/useSeo'
import { getErrorMessage } from '@/lib/errors'
import { BUCKET_RULES, removeStorageObject } from '@/lib/storage'
import { STORAGE_BUCKETS, supabase, type StorageBucket } from '@/lib/supabase'
import { cn, formatBytes, formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/States'
import type { MediaItem } from '@/types/portfolio'

function MediaCard({
  media,
  usage,
  usageKnown,
  usageFailed,
  deleting,
  onDelete,
}: {
  media: MediaItem
  usage: number
  usageKnown: boolean
  usageFailed: boolean
  deleting: boolean
  onDelete: () => void
}) {
  const [imageFailed, setImageFailed] = useState(false)
  const isImage = media.mime_type.startsWith('image/')
  const isPdf = media.mime_type === 'application/pdf' || media.file_name.toLowerCase().endsWith('.pdf')
  const showImage = isImage && !imageFailed
  const inUse = usage > 0
  const deleteDisabled = deleting || !usageKnown || usageFailed || inUse
  const uploaded = formatDate(media.created_at, 'en-US', { year: 'numeric', month: 'short', day: 'numeric' })

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(media.url)
      toast.success('File URL copied to clipboard')
    } catch {
      toast.error('Could not copy automatically. Open the file and copy the URL from the address bar.')
    }
  }

  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card/75 shadow-soft backdrop-blur transition-colors hover:border-primary/30">
      <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden border-b border-border/70 bg-muted/50">
        {showImage ? (
          <img
            src={media.url}
            alt={media.file_name}
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : isPdf ? (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <FileText className="size-9" aria-hidden="true" />
            <span className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.18em]">PDF document</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <ImageIcon className="size-9" aria-hidden="true" />
            <span className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.18em]">File</span>
          </div>
        )}

        <span className="absolute left-2.5 top-2.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur">
          {media.bucket}
        </span>

        {usageFailed ? (
          <span className="absolute right-2.5 top-2.5 rounded-full border border-destructive/30 bg-destructive/90 px-2.5 py-1 text-[0.6rem] font-semibold text-white">
            Usage unknown
          </span>
        ) : !usageKnown ? (
          <span className="absolute right-2.5 top-2.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[0.6rem] font-semibold text-white/80 backdrop-blur">
            Checking…
          </span>
        ) : inUse ? (
          <span className="absolute right-2.5 top-2.5 rounded-full border border-primary/30 bg-primary/90 px-2.5 py-1 text-[0.6rem] font-semibold text-primary-foreground shadow-sm">
            In use · {usage}
          </span>
        ) : (
          <span className="absolute right-2.5 top-2.5 rounded-full border border-success/30 bg-success/90 px-2.5 py-1 text-[0.6rem] font-semibold text-white shadow-sm">
            Unused
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="truncate text-sm font-semibold text-foreground" title={media.file_name}>
          {media.file_name}
        </h3>
        <p className="mt-0.5 truncate font-mono text-[0.64rem] text-muted-foreground" title={media.path}>
          {media.path}
        </p>
        <p className="mt-2 font-mono text-[0.64rem] text-muted-foreground/80">
          {formatBytes(media.size_bytes)}
          {uploaded ? ` · ${uploaded}` : ''}
        </p>

        {inUse && !usageFailed ? (
          <p className="mt-2 text-[0.68rem] leading-relaxed text-muted-foreground">
            Referenced in {usage} place{usage === 1 ? '' : 's'}. Remove those references before deleting.
          </p>
        ) : null}
        {usageFailed ? (
          <p className="mt-2 text-[0.68rem] leading-relaxed text-destructive">
            Could not verify where this file is used, so deleting is disabled for safety.
          </p>
        ) : null}

        <div className="mt-auto flex items-center justify-end gap-1 border-t border-border/60 pt-3">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => void copyUrl()}
            aria-label={`Copy URL for ${media.file_name}`}
            title="Copy URL"
          >
            <Copy className="size-3.5" aria-hidden="true" />
          </Button>
          <Button asChild variant="ghost" size="icon-sm" title="Open file">
            <a href={media.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${media.file_name}`}>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onDelete}
            disabled={deleteDisabled}
            aria-label={`Delete ${media.file_name}`}
            title={
              usageFailed
                ? 'Usage check failed'
                : !usageKnown
                  ? 'Checking usage…'
                  : inUse
                    ? `Used in ${usage} place${usage === 1 ? '' : 's'} — remove references first`
                    : 'Delete unused file'
            }
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className={cn('size-3.5', deleting && 'animate-pulse')} aria-hidden="true" />
          </Button>
        </div>
      </div>
    </li>
  )
}

export default function MediaPage() {
  const mediaQuery = useAdminRows<MediaItem>('media')
  const usageQuery = useMediaUsage()
  const queryClient = useQueryClient()

  const [bucketFilter, setBucketFilter] = useState<'all' | StorageBucket>('all')
  const [uploadBucket, setUploadBucket] = useState<StorageBucket>('gallery')
  const [search, setSearch] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<MediaItem | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useSeo({ title: 'Media library · Portfolio Studio', noindex: true })

  const items = useMemo(() => mediaQuery.data ?? [], [mediaQuery.data])
  const usageMap = useMemo(() => usageQuery.data ?? {}, [usageQuery.data])
  const usageKnown = usageQuery.isSuccess
  const usageFailed = usageQuery.isError

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return items.filter((item) => {
      if (bucketFilter !== 'all' && item.bucket !== bucketFilter) return false
      if (!term) return true
      return `${item.file_name} ${item.path} ${item.folder} ${item.bucket}`.toLowerCase().includes(term)
    })
  }, [bucketFilter, items, search])

  const totalBytes = useMemo(() => items.reduce((sum, item) => sum + (item.size_bytes ?? 0), 0), [items])
  const unusedCount = useMemo(() => {
    if (!usageKnown) return null
    return items.filter((item) => (usageMap[item.id] ?? 0) === 0 && item.bucket !== 'resumes').length
  }, [items, usageKnown, usageMap])

  async function handleDelete() {
    if (!deleteTarget) return
    const item = deleteTarget
    setDeletingId(item.id)
    try {
      await removeStorageObject(item.bucket as StorageBucket, item.path)
      const { data, error } = await supabase.from('media').delete().eq('id', item.id).select('id')
      if (error) throw error
      if (!data || data.length === 0) {
        throw new Error('The file was not found or you do not have permission to delete it.')
      }
      invalidateAdmin(queryClient, 'media')
      void queryClient.invalidateQueries({ queryKey: adminKeys.mediaUsage })
      toast.success('Unused file deleted')
      setDeleteTarget(null)
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setDeletingId(null)
    }
  }

  const loading = mediaQuery.isPending
  const failed = mediaQuery.isError
  const deleteUsage = deleteTarget ? (usageMap[deleteTarget.id] ?? 0) : 0

  return (
    <div>
      <AdminPageHeader
        title="Media library"
        description="Every file uploaded through the dashboard, with live usage tracking so you can safely clean up unused assets."
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card/75 p-4 shadow-soft backdrop-blur">
          <p className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Files stored
          </p>
          <p className="mt-2 font-display text-3xl font-semibold leading-none tracking-tight text-foreground">
            {loading ? '—' : items.length}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card/75 p-4 shadow-soft backdrop-blur">
          <p className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Total size
          </p>
          <p className="mt-2 font-display text-3xl font-semibold leading-none tracking-tight text-foreground">
            {loading ? '—' : formatBytes(totalBytes)}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card/75 p-4 shadow-soft backdrop-blur">
          <p className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Unused images &amp; docs
          </p>
          <p className="mt-2 font-display text-3xl font-semibold leading-none tracking-tight text-foreground">
            {unusedCount === null ? '—' : unusedCount}
          </p>
        </div>
      </div>

      <section className="mb-6 rounded-2xl border border-border bg-card/75 p-5 shadow-soft backdrop-blur sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-tight">Upload a file</h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Choose a storage bucket, then upload. Uploaded files are also recorded here when you use upload fields inside
              content forms.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="grid gap-1.5">
              <label
                htmlFor="media-upload-bucket"
                className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
              >
                Storage bucket
              </label>
              <Select value={uploadBucket} onValueChange={(value) => setUploadBucket(value as StorageBucket)}>
                <SelectTrigger id="media-upload-bucket" className="w-full sm:w-60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STORAGE_BUCKETS.map((bucket) => (
                    <SelectItem key={bucket} value={bucket}>
                      {bucket} — {BUCKET_RULES[bucket].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <MediaUploadButton
              bucket={uploadBucket}
              folder={BUCKET_RULES[uploadBucket].defaultFolder}
              label={`Upload to ${uploadBucket}`}
              variant="default"
              size="default"
              className="h-11"
              onUploaded={() => {
                // Metadata is already inserted and the library + usage queries invalidated.
                setSearch('')
                if (bucketFilter !== 'all' && bucketFilter !== uploadBucket) setBucketFilter('all')
              }}
            />
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          {BUCKET_RULES[uploadBucket].description} Max {formatBytes(BUCKET_RULES[uploadBucket].maxBytes)} ·{' '}
          {BUCKET_RULES[uploadBucket].mimeTypes.some((type) => type.includes('pdf'))
            ? 'images or PDF'
            : BUCKET_RULES[uploadBucket].mimeTypes.includes('application/pdf')
              ? 'PDF only'
              : 'images only'}
          .
        </p>
      </section>

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setBucketFilter('all')}
            aria-pressed={bucketFilter === 'all'}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
              bucketFilter === 'all'
                ? 'border-primary/40 bg-primary/12 text-primary-ink'
                : 'border-border bg-card/60 text-muted-foreground hover:text-foreground',
            )}
          >
            All files
            <span className="ml-1.5 font-mono text-[0.62rem] opacity-70">{items.length}</span>
          </button>
          {STORAGE_BUCKETS.map((bucket) => {
            const count = items.filter((item) => item.bucket === bucket).length
            return (
              <button
                key={bucket}
                type="button"
                onClick={() => setBucketFilter(bucket)}
                aria-pressed={bucketFilter === bucket}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors',
                  bucketFilter === bucket
                    ? 'border-primary/40 bg-primary/12 text-primary-ink'
                    : 'border-border bg-card/60 text-muted-foreground hover:text-foreground',
                )}
              >
                {bucket}
                <span className="ml-1.5 font-mono text-[0.62rem] opacity-70">{count}</span>
              </button>
            )
          })}
        </div>

        <div className="relative w-full lg:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/70"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search files, paths or folders"
            aria-label="Search media"
            className="pl-10"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-2xl border border-border bg-card/60 p-0">
              <Skeleton className="aspect-[16/10] w-full rounded-none" />
              <div className="space-y-2.5 p-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-3 w-2/5" />
              </div>
            </div>
          ))}
        </div>
      ) : failed ? (
        <AdminErrorState
          description={getErrorMessage(mediaQuery.error)}
          onRetry={() => {
            void mediaQuery.refetch()
            void usageQuery.refetch()
          }}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Database}
          title="No media uploaded yet"
          description="Images and documents you upload from Hero, About, Projects, Gallery, Certifications, Résumé and other forms are collected here."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No files match"
          description="Try another bucket or clear the search to see every uploaded file."
          action={
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setBucketFilter('all')
                setSearch('')
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((media) => (
            <MediaCard
              key={media.id}
              media={media}
              usage={usageMap[media.id] ?? 0}
              usageKnown={usageKnown}
              usageFailed={usageFailed}
              deleting={deletingId === media.id}
              onDelete={() => setDeleteTarget(media)}
            />
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deletingId) setDeleteTarget(null)
        }}
        title="Delete this file permanently?"
        description={
          deleteTarget
            ? usageFailed
              ? 'Usage data is unavailable, so deletion is disabled. Refresh and try again.'
              : deleteUsage > 0
                ? `“${deleteTarget.file_name}” is still referenced in ${deleteUsage} place${deleteUsage === 1 ? '' : 's'}. Remove those references first.`
                : deleteTarget.bucket === 'resumes'
                  ? 'Résumé files are managed from the Résumé page, where the matching résumé record is removed too.'
                  : `“${deleteTarget.file_name}” will be removed from Supabase Storage and this library. Existing pages using its URL will lose the image.`
            : ''
        }
        confirmLabel="Delete file"
        onConfirm={() => {
          if (usageFailed || deleteUsage > 0 || !deleteTarget || deleteTarget.bucket === 'resumes') {
            throw new Error('This file cannot be deleted from the media library right now.')
          }
          return handleDelete()
        }}
      />
    </div>
  )
}
