import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Info,
  LoaderCircle,
  Trash2,
  Upload,
  UploadCloud,
} from 'lucide-react'
import { toast } from 'sonner'
import { adminKeys, invalidateAdmin, useAdminRows, useDeleteRow } from '@/features/admin/api'
import { AdminErrorState, AdminListSkeleton, AdminPageHeader, StatusPill } from '@/features/admin/components/AdminUI'
import { useSeo } from '@/hooks/useSeo'
import { getErrorMessage } from '@/lib/errors'
import {
  BUCKET_RULES,
  buildResumeUrls,
  removeStorageObject,
  removeUploadedMedia,
  uploadMediaFile,
  validateFileForBucket,
} from '@/lib/storage'
import { supabase } from '@/lib/supabase'
import { formatBytes, formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/States'
import type { ResumeRow } from '@/types/portfolio'

interface UploadState {
  fileName: string
  progress: number
}

function ResumeCard({
  resume,
  onActivate,
  activating,
  onDelete,
}: {
  resume: ResumeRow
  onActivate: () => void
  activating: boolean
  onDelete: () => Promise<void>
}) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const { url, downloadUrl } = buildResumeUrls(resume.file_path, resume.file_name)
  const uploaded = formatDate(resume.created_at, 'en-US', { year: 'numeric', month: 'short', day: 'numeric' })

  return (
    <li
      className={`flex flex-col gap-4 rounded-2xl border bg-card p-4  sm:flex-row sm:items-center sm:p-5 ${
        resume.is_active ? 'border-success/35 ring-1 ring-success/15' : 'border-border'
      }`}
    >
      <span
        className={`flex size-12 shrink-0 items-center justify-center rounded-2xl border ${
          resume.is_active
            ? 'border-success/25 bg-success/10 text-success'
            : 'border-border bg-background text-muted-foreground'
        }`}
      >
        <FileText className="size-6" aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="break-all text-sm font-semibold text-foreground">{resume.file_name}</h2>
          <StatusPill published={resume.is_active} labels={['Active', 'Inactive']} />
          {resume.is_active ? (
            <span className="inline-flex items-center gap-1 text-[0.64rem] font-medium text-success">
              <CheckCircle2 className="size-3" aria-hidden="true" />
              Shown alongside the generated CV
            </span>
          ) : null}
        </div>
        <p className="mt-1 font-mono text-[0.68rem] text-muted-foreground">
          PDF · {formatBytes(resume.file_size)}
          {uploaded ? ` · Uploaded ${uploaded}` : ''}
        </p>
        <p className="mt-1 truncate font-mono text-[0.62rem] text-muted-foreground/70">{resume.file_path}</p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Button asChild variant="secondary" size="sm">
          <a href={url} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-3.5" aria-hidden="true" />
            View
          </a>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <a href={downloadUrl} target="_blank" rel="noopener noreferrer">
            <Download className="size-3.5" aria-hidden="true" />
            Download
          </a>
        </Button>
        {!resume.is_active ? (
          <Button type="button" size="sm" onClick={onActivate} disabled={activating}>
            {activating ? (
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
            )}
            Set active
          </Button>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setConfirmOpen(true)}
          aria-label={`Delete ${resume.file_name}`}
          title="Delete résumé"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this résumé?"
        description={
          resume.is_active
            ? `“${resume.file_name}” is currently live as the secondary PDF. Deleting it removes that upload — visitors can still download the live generated CV.`
            : `“${resume.file_name}” and its stored PDF will be deleted permanently.`
        }
        confirmLabel="Delete résumé"
        onConfirm={onDelete}
      />
    </li>
  )
}

export default function ResumePage() {
  const query = useAdminRows<ResumeRow>('resumes')
  const remove = useDeleteRow('resumes')
  const queryClient = useQueryClient()
  const [upload, setUpload] = useState<UploadState | null>(null)
  const [activatingId, setActivatingId] = useState<string | null>(null)

  useSeo({ title: 'Résumé · Portfolio Studio', noindex: true })

  const resumes = query.data ?? []
  const rule = BUCKET_RULES.resumes
  const hasActive = resumes.some((resume) => resume.is_active)
  const uploading = upload !== null

  async function activateResume(resume: ResumeRow) {
    setActivatingId(resume.id)
    try {
      const { error } = await supabase.rpc('admin_activate_resume', { p_id: resume.id })
      if (error) throw error
      invalidateAdmin(queryClient, 'resumes')
      toast.success(`“${resume.file_name}” is now the active résumé`)
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setActivatingId(null)
    }
  }

  async function handleDelete(resume: ResumeRow) {
    try {
      await remove.mutateAsync(resume.id)
    } catch (error) {
      toast.error(getErrorMessage(error))
      return
    }

    let cleanupFailed = false
    try {
      await removeStorageObject('resumes', resume.file_path)
    } catch {
      cleanupFailed = true
    }
    try {
      const { error } = await supabase
        .from('media')
        .delete()
        .eq('bucket', 'resumes')
        .eq('path', resume.file_path)
      if (error) cleanupFailed = true
    } catch {
      cleanupFailed = true
    }
    void queryClient.invalidateQueries({ queryKey: adminKeys.table('media') })
    void queryClient.invalidateQueries({ queryKey: adminKeys.mediaUsage })

    if (cleanupFailed) {
      toast.warning('Résumé removed from the site, but its stored PDF could not be cleaned up. Delete it from Supabase Storage.')
    } else {
      toast.success('Résumé deleted')
    }
  }

  async function handleFile(file: File) {
    const validation = validateFileForBucket(file, 'resumes')
    if (validation) {
      toast.error(validation)
      return
    }

    setUpload({ fileName: file.name, progress: 0 })
    try {
      const uploaded = await uploadMediaFile({
        file,
        bucket: 'resumes',
        folder: 'documents',
        onProgress: (progress) => setUpload((current) => (current ? { ...current, progress } : current)),
      })

      const { data: inserted, error } = await supabase
        .from('resumes')
        .insert({
          file_name: file.name,
          file_path: uploaded.path,
          file_size: uploaded.sizeBytes,
          mime_type: 'application/pdf',
        })
        .select('id')
        .single()

      if (error) {
        await removeUploadedMedia('resumes', uploaded.path, uploaded.mediaId)
        throw error
      }

      const newId = (inserted as { id: string }).id
      invalidateAdmin(queryClient, 'resumes')
      void queryClient.invalidateQueries({ queryKey: adminKeys.table('media') })
      void queryClient.invalidateQueries({ queryKey: adminKeys.mediaUsage })

      if (!hasActive) {
        const { error: activateError } = await supabase.rpc('admin_activate_resume', { p_id: newId })
        if (activateError) {
          toast.success('Résumé uploaded')
          toast.error(`Uploaded, but it could not be activated automatically: ${getErrorMessage(activateError)}`)
        } else {
          invalidateAdmin(queryClient, 'resumes')
          toast.success('Résumé uploaded and set as active')
        }
      } else {
        toast.success('Résumé uploaded. Use “Set active” to publish it on the site.')
      }
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setUpload(null)
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Résumé"
        description="Visitors always get a live CV generated from your published content. Upload an optional PDF here as a secondary download."
      />

      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-start sm:gap-4 sm:p-6">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary-ink">
          <FileText className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-xl font-normal tracking-tight">Live generated CV</h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            The public Download CV button builds a fresh PDF in the visitor&apos;s browser from your published profile,
            experience, education, certifications, skills, projects and achievements. Every edit you save in the
            dashboard is reflected the next time someone downloads it — no upload needed.
          </p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 xl:col-span-4">
          <h2 className="font-display text-xl font-normal tracking-tight">Upload an optional PDF</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Only the active uploaded PDF is offered publicly alongside the generated CV. Activating a new one automatically deactivates the previous file.
          </p>

          <label
            className={`mt-5 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-colors ${
              uploading
                ? 'cursor-wait border-primary/40 bg-primary/5'
                : 'cursor-pointer border-border bg-muted/50 hover:border-primary/50 hover:bg-muted/50'
            }`}
          >
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/12 text-primary-ink">
              {uploading ? (
                <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
              ) : (
                <UploadCloud className="size-5" aria-hidden="true" />
              )}
            </span>
            <span className="text-sm font-semibold text-foreground">
              {uploading ? `Uploading ${upload.progress}%` : 'Choose a PDF file'}
            </span>
            <span className="text-xs leading-relaxed text-muted-foreground">
              {uploading ? upload.fileName : `PDF only · up to ${formatBytes(rule.maxBytes)}`}
            </span>
            {uploading ? (
              <span className="mt-1 h-1.5 w-full max-w-56 overflow-hidden rounded-xl bg-muted">
                <span
                  className="block h-full rounded-xl bg-primary transition-[width] duration-200"
                  style={{ width: `${upload.progress}%` }}
                />
              </span>
            ) : (
              <span className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-primary-ink">
                <Upload className="size-3.5" aria-hidden="true" />
                Browse files
              </span>
            )}
            <input
              type="file"
              accept={rule.accept}
              className="sr-only"
              disabled={uploading}
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) void handleFile(file)
              }}
            />
          </label>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-border bg-muted/50 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0 text-primary-ink" aria-hidden="true" />
            <span>
              The résumé bucket is public-read so visitors can open your PDF. Never upload confidential documents such as
              your passport, ID or signed contracts.
            </span>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 xl:col-span-8">
          <div className="mb-5">
            <h2 className="font-display text-xl font-normal tracking-tight">Uploaded PDFs</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {resumes.length} file{resumes.length === 1 ? '' : 's'}
              {hasActive ? ' · one is shown alongside the generated CV' : ' · generated CV is still live without an upload'}
            </p>
          </div>

          {query.isPending ? (
            <AdminListSkeleton rows={2} />
          ) : query.isError ? (
            <AdminErrorState description={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />
          ) : resumes.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No PDF uploaded yet"
              description="The live generated CV already works. Upload a hand-formatted PDF if you want a secondary download."
            />
          ) : (
            <ul className="grid gap-3">
              {resumes.map((resume) => (
                <ResumeCard
                  key={resume.id}
                  resume={resume}
                  activating={activatingId === resume.id}
                  onActivate={() => void activateResume(resume)}
                  onDelete={() => handleDelete(resume)}
                />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
