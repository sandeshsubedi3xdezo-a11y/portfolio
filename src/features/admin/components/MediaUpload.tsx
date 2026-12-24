import { useId, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { FileText, ImageIcon, LoaderCircle, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import {
  BUCKET_RULES,
  uploadMediaFile,
  validateFileForBucket,
  type UploadedMedia,
} from '@/lib/storage'
import type { StorageBucket } from '@/lib/supabase'
import { getErrorMessage } from '@/lib/errors'
import { formatBytes, isPdfUrl } from '@/lib/utils'
import { Button, type ButtonProps } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { adminKeys } from '../api'
import { Field } from './AdminUI'

interface UploadState {
  fileName: string
  progress: number
}

/**
 * Upload a single file to Supabase Storage with real progress, register it in
 * the media table, refresh the media library and hand the result to the caller.
 */
export function MediaUploadButton({
  bucket,
  folder,
  onUploaded,
  label = 'Upload file',
  variant = 'secondary',
  size = 'sm',
  className,
  disabled,
  accept,
}: {
  bucket: StorageBucket
  folder?: string
  onUploaded: (media: UploadedMedia) => void
  label?: string
  variant?: ButtonProps['variant']
  size?: ButtonProps['size']
  className?: string
  disabled?: boolean
  accept?: string
}) {
  const rule = BUCKET_RULES[bucket]
  const inputRef = useRef<HTMLInputElement>(null)
  const [upload, setUpload] = useState<UploadState | null>(null)
  const queryClient = useQueryClient()

  async function handleFile(file: File) {
    const validation = validateFileForBucket(file, bucket)
    if (validation) {
      toast.error(validation)
      return
    }
    setUpload({ fileName: file.name, progress: 0 })
    try {
      const uploaded = await uploadMediaFile({
        file,
        bucket,
        folder: folder ?? rule.defaultFolder,
        onProgress: (progress) => setUpload((current) => (current ? { ...current, progress } : current)),
      })
      void queryClient.invalidateQueries({ queryKey: adminKeys.table('media') })
      void queryClient.invalidateQueries({ queryKey: adminKeys.mediaUsage })
      onUploaded(uploaded)
      toast.success(`${file.name} uploaded`)
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setUpload(null)
    }
  }

  const busy = upload !== null

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept ?? rule.accept}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void handleFile(file)
        }}
      />
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        disabled={disabled || busy}
        onClick={() => inputRef.current?.click()}
      >
        {busy ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Upload className="size-4" aria-hidden="true" />
        )}
        <span className="relative z-10">
          {busy ? `Uploading ${upload.progress}%` : label}
        </span>
        {busy ? (
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-0.5 bg-primary/30"
          >
            <span
              className="block h-full bg-primary transition-[width] duration-200"
              style={{ width: `${upload.progress}%` }}
            />
          </span>
        ) : null}
      </Button>
    </>
  )
}

/**
 * URL field with preview, upload button and clear control. Works for image
 * and PDF buckets (certificate scans, résumé PDFs, etc.).
 */
export function MediaUploadField({
  id,
  label,
  value,
  onChange,
  bucket,
  folder,
  error,
  hint,
  required,
  disabled,
  placeholder = 'https://… or upload a file',
}: {
  id?: string
  label: string
  value: string
  onChange: (value: string) => void
  bucket: StorageBucket
  folder?: string
  error?: string
  hint?: string
  required?: boolean
  disabled?: boolean
  placeholder?: string
}) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const rule = BUCKET_RULES[bucket]
  const trimmed = value.trim()
  const isPdf = isPdfUrl(trimmed)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showPreview = Boolean(trimmed) && !isPdf && failedUrl !== trimmed

  return (
    <Field label={label} htmlFor={fieldId} error={error} hint={hint ?? rule.description} required={required}>
      <div className="grid gap-2">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id={fieldId}
            type="url"
            inputMode="url"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            className="font-mono text-xs"
          />
          <div className="flex shrink-0 items-center gap-2">
            <MediaUploadButton
              bucket={bucket}
              folder={folder}
              label="Upload"
              onUploaded={(uploaded) => {
                setFailedUrl(null)
                onChange(uploaded.url)
              }}
            />
            {trimmed ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => onChange('')}
                disabled={disabled}
                aria-label={`Remove ${label}`}
                title="Remove"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </Button>
            ) : null}
          </div>
        </div>

        {trimmed ? (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-background/50 p-2.5">
            <div className="relative flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-muted">
              {showPreview ? (
                <img
                  src={trimmed}
                  alt=""
                  className="size-full object-cover"
                  onError={() => setFailedUrl(trimmed)}
                />
              ) : isPdf ? (
                <FileText className="size-6 text-muted-foreground" aria-hidden="true" />
              ) : (
                <ImageIcon className="size-5 text-muted-foreground/70" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1 text-xs leading-relaxed text-muted-foreground">
              <p className="font-medium text-foreground">
                {isPdf ? 'PDF document' : failedUrl === trimmed ? 'Image could not be previewed' : 'Image preview'}
              </p>
              <p className="mt-0.5 truncate font-mono text-[0.68rem]">{trimmed}</p>
              <p className="mt-0.5">
                Max {formatBytes(rule.maxBytes)} · {rule.mimeTypes.some((m) => m.includes('pdf')) ? 'images or PDF' : 'images'}
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </Field>
  )
}
