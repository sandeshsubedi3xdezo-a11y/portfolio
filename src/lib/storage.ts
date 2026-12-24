import { env } from './env'
import { supabase, type StorageBucket } from './supabase'
import { getErrorMessage } from './errors'
import { formatBytes } from './utils'

export interface BucketRule {
  label: string
  description: string
  accept: string
  mimeTypes: readonly string[]
  extensions: readonly string[]
  maxBytes: number
  defaultFolder: string
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'] as const
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'] as const
const MB = 1024 * 1024

export const BUCKET_RULES: Record<StorageBucket, BucketRule> = {
  profile: {
    label: 'Profile',
    description: 'Portrait, about photo and avatar images.',
    accept: 'image/jpeg,image/png,image/webp,image/gif,image/avif',
    mimeTypes: IMAGE_TYPES,
    extensions: IMAGE_EXTENSIONS,
    maxBytes: 5 * MB,
    defaultFolder: 'avatar',
  },
  projects: {
    label: 'Projects',
    description: 'Project cover images and screenshots.',
    accept: 'image/jpeg,image/png,image/webp,image/gif,image/avif',
    mimeTypes: IMAGE_TYPES,
    extensions: IMAGE_EXTENSIONS,
    maxBytes: 5 * MB,
    defaultFolder: 'covers',
  },
  gallery: {
    label: 'Gallery',
    description: 'Personal gallery photographs.',
    accept: 'image/jpeg,image/png,image/webp,image/gif,image/avif',
    mimeTypes: IMAGE_TYPES,
    extensions: IMAGE_EXTENSIONS,
    maxBytes: 5 * MB,
    defaultFolder: 'photos',
  },
  certifications: {
    label: 'Certifications',
    description: 'Certificate images or PDF documents.',
    accept: 'image/jpeg,image/png,image/webp,image/gif,image/avif,application/pdf',
    mimeTypes: [...IMAGE_TYPES, 'application/pdf'],
    extensions: [...IMAGE_EXTENSIONS, 'pdf'],
    maxBytes: 10 * MB,
    defaultFolder: 'certificates',
  },
  organizations: {
    label: 'Organizations',
    description: 'Company, school and issuer logos.',
    accept: 'image/jpeg,image/png,image/webp,image/gif,image/avif',
    mimeTypes: IMAGE_TYPES,
    extensions: IMAGE_EXTENSIONS,
    maxBytes: 5 * MB,
    defaultFolder: 'logos',
  },
  resumes: {
    label: 'Resumes',
    description: 'PDF résumé documents only.',
    accept: 'application/pdf,.pdf',
    mimeTypes: ['application/pdf'],
    extensions: ['pdf'],
    maxBytes: 10 * MB,
    defaultFolder: 'documents',
  },
}

export function validateFileForBucket(file: File, bucket: StorageBucket): string | null {
  const rule = BUCKET_RULES[bucket]
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  const mimeOk = rule.mimeTypes.includes(file.type) || (bucket === 'resumes' && ext === 'pdf' && file.type === '')
  if (!mimeOk) {
    if (rule.mimeTypes.length === 1 && rule.mimeTypes[0] === 'application/pdf') {
      return 'Only PDF files are allowed here.'
    }
    return bucket === 'certifications'
      ? 'Upload a JPG, PNG, WebP, GIF, AVIF image or a PDF.'
      : 'Upload a JPG, PNG, WebP, GIF or AVIF image.'
  }
  if (file.size <= 0) return 'That file is empty.'
  if (file.size > rule.maxBytes) {
    return `File is too large (${formatBytes(file.size)}). The limit is ${formatBytes(rule.maxBytes)}.`
  }
  return null
}

function sanitizeFileName(name: string): string {
  const parts = name.split('.')
  const ext = parts.length > 1 ? parts.pop()!.toLowerCase().replace(/[^a-z0-9]/g, '') : ''
  const base = parts
    .join('-')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'file'
  return ext ? `${base}.${ext}` : base
}

function sanitizeFolder(folder: string): string {
  return folder
    .split('/')
    .map((part) => part.trim().toLowerCase().replace(/[^a-z0-9_-]/g, ''))
    .filter(Boolean)
    .slice(0, 3)
    .join('/')
}

export interface UploadOptions {
  file: File
  bucket: StorageBucket
  folder?: string
  onProgress?: (percent: number) => void
  signal?: AbortSignal
}

export interface UploadedMedia {
  mediaId?: string
  bucket: StorageBucket
  path: string
  url: string
  fileName: string
  mimeType: string
  sizeBytes: number
  folder: string
}

/**
 * Upload a file to Supabase Storage with real progress events (XHR), register
 * its metadata in public.media, and return the public URL.
 *
 * Uses the same multipart request shape as supabase-js so it works with the
 * current Storage API, while giving us upload progress.
 */
export async function uploadMediaFile(options: UploadOptions): Promise<UploadedMedia> {
  const { file, bucket, onProgress, signal } = options
  const rule = BUCKET_RULES[bucket]

  const validation = validateFileForBucket(file, bucket)
  if (validation) throw new Error(validation)

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession()
  if (sessionError) throw sessionError
  if (!session?.access_token) {
    throw new Error('Your session has expired. Please sign in again before uploading.')
  }

  const folder = sanitizeFolder(options.folder || rule.defaultFolder)
  const unique = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  const fileName = `${unique}-${sanitizeFileName(file.name)}`
  const path = folder ? `${folder}/${fileName}` : fileName
  const encodedPath = path.split('/').map(encodeURIComponent).join('/')
  const endpoint = `${env.supabaseUrl}/storage/v1/object/${bucket}/${encodedPath}`

  const form = new FormData()
  form.append('cacheControl', '3600')
  form.append('', file, file.name)

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', endpoint, true)
    xhr.setRequestHeader('Authorization', `Bearer ${session.access_token}`)
    xhr.setRequestHeader('apikey', env.supabaseAnonKey)
    xhr.setRequestHeader('x-upsert', 'false')
    xhr.responseType = 'text'

    const abortHandler = () => xhr.abort()
    if (signal) {
      if (signal.aborted) {
        reject(new DOMException('Upload cancelled', 'AbortError'))
        return
      }
      signal.addEventListener('abort', abortHandler, { once: true })
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)))
      }
    }
    xhr.onerror = () => {
      signal?.removeEventListener('abort', abortHandler)
      reject(new Error('Network error while uploading. Check your connection and try again.'))
    }
    xhr.onabort = () => {
      signal?.removeEventListener('abort', abortHandler)
      reject(new DOMException('Upload cancelled', 'AbortError'))
    }
    xhr.onload = () => {
      signal?.removeEventListener('abort', abortHandler)
      let parsed: Record<string, unknown> | null
      try {
        parsed = xhr.responseText ? (JSON.parse(xhr.responseText) as Record<string, unknown>) : null
      } catch {
        parsed = null
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100)
        resolve()
      } else {
        const message =
          (parsed && (parsed.message as string | undefined)) ||
          (parsed && (parsed.error as string | undefined)) ||
          `Upload failed (HTTP ${xhr.status}).`
        reject(new Error(getErrorMessage({ message, status: xhr.status })))
      }
    }
    xhr.send(form)
  })

  const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(path)
  const url = publicData.publicUrl

  const { data: mediaRow, error: mediaError } = await supabase
    .from('media')
    .insert({
      bucket,
      path,
      url,
      file_name: file.name,
      mime_type: file.type || (bucket === 'resumes' ? 'application/pdf' : 'application/octet-stream'),
      size_bytes: file.size,
      folder,
    })
    .select('id')
    .single()

  if (mediaError) {
    // Roll back the stored object so failed uploads do not leave orphan files.
    await supabase.storage.from(bucket).remove([path]).catch(() => undefined)
    throw new Error(`File uploaded but its metadata could not be saved: ${getErrorMessage(mediaError)}`)
  }

  return {
    mediaId: (mediaRow as { id: string } | null)?.id,
    bucket,
    path,
    url,
    fileName: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
    folder,
  }
}

/** Remove a stored object. Used when deleting unused media or a résumé. */
export async function removeStorageObject(bucket: StorageBucket, path: string): Promise<void> {
  const { error } = await supabase.storage.from(bucket).remove([path])
  if (error) throw error
}

/** Best-effort cleanup of an uploaded object and its media row. */
export async function removeUploadedMedia(bucket: StorageBucket, path: string, mediaId?: string): Promise<void> {
  await supabase.storage.from(bucket).remove([path]).catch(() => undefined)
  if (mediaId) {
    try {
      await supabase.from('media').delete().eq('id', mediaId)
    } catch {
      // Best-effort cleanup only; the stored file removal already ran.
    }
  }
}

/** Build a forced-download URL for a stored object. */
export function buildResumeUrls(path: string, fileName: string): { url: string; downloadUrl: string } {
  const { data: view } = supabase.storage.from('resumes').getPublicUrl(path)
  const { data: download } = supabase.storage.from('resumes').getPublicUrl(path, { download: fileName })
  return { url: view.publicUrl, downloadUrl: download.publicUrl }
}
