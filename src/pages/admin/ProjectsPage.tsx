import { useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, FolderOpen, Images, LoaderCircle, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAdminRows, useDeleteRow, useSaveRow } from '@/features/admin/api'
import { projectSchema, type ProjectFormValues } from '@/features/admin/schemas'
import {
  AdminErrorState,
  AdminListSkeleton,
  AdminPageHeader,
  Field,
  StatusPill,
  SwitchField,
} from '@/features/admin/components/AdminUI'
import { MediaUploadField } from '@/features/admin/components/MediaUpload'
import { ProjectImagesDialog, type ProjectImageRow } from '@/features/admin/components/ProjectImagesDialog'
import { SortableList } from '@/features/admin/components/SortableList'
import { useSeo } from '@/hooks/useSeo'
import { getErrorMessage } from '@/lib/errors'
import { emptyToNull, formatDate, listToText, slugify, splitList } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/States'
import type { Project } from '@/types/portfolio'

function toFormValues(item: Project | null): ProjectFormValues {
  return {
    title: item?.title ?? '',
    slug: item?.slug ?? '',
    short_description: item?.short_description ?? '',
    detailed_description: item?.detailed_description ?? '',
    cover_image_url: item?.cover_image_url ?? '',
    technologies: listToText(item?.technologies ?? []),
    github_url: item?.github_url ?? '',
    live_url: item?.live_url ?? '',
    category: item?.category ?? '',
    completion_date: item?.completion_date ?? '',
    is_featured: item?.is_featured ?? false,
    is_published: item?.is_published ?? false,
  }
}

function ProjectDialog({
  item,
  nextOrder,
  onClose,
}: {
  item: Project | null
  nextOrder: number
  onClose: () => void
}) {
  const save = useSaveRow<Project>('projects')
  const [manualSlug, setManualSlug] = useState(Boolean(item))
  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: toFormValues(item),
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        id: item?.id,
        values: {
          title: values.title,
          slug: values.slug,
          short_description: values.short_description,
          detailed_description: values.detailed_description,
          cover_image_url: emptyToNull(values.cover_image_url),
          technologies: splitList(values.technologies).slice(0, 40),
          github_url: values.github_url,
          live_url: values.live_url,
          category: values.category,
          completion_date: emptyToNull(values.completion_date),
          is_featured: values.is_featured,
          is_published: values.is_published,
          ...(item ? {} : { display_order: nextOrder }),
        },
      })
      toast.success(item ? 'Project updated' : 'Project created')
      onClose()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  const pending = isSubmitting || save.isPending
  const slugPreview = watch('slug') || 'project-slug'

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{item ? 'Edit project' : 'New project'}</DialogTitle>
        <DialogDescription>
          Projects power the Selected Work section and each own a public case-study page at /projects/&lt;slug&gt;.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Project title" htmlFor="project-title" error={errors.title?.message} required>
          <Input
            id="project-title"
            placeholder="Himalayan Trail Finder"
            {...register('title', {
              onChange: (event: ChangeEvent<HTMLInputElement>) => {
                if (!manualSlug && !item) {
                  setValue('slug', slugify(event.target.value), { shouldValidate: true })
                }
              },
            })}
          />
        </Field>
        <Field label="Slug" htmlFor="project-slug" error={errors.slug?.message} hint="Lowercase, hyphens" required>
          <Input
            id="project-slug"
            placeholder="himalayan-trail-finder"
            className="font-mono text-xs"
            {...register('slug', { onChange: () => setManualSlug(true) })}
          />
        </Field>
      </div>
      <p className="-mt-1 text-xs text-muted-foreground">
        Public link: <code className="font-mono text-foreground">/projects/{slugPreview}</code>
      </p>

      <Field
        label="Short description"
        htmlFor="project-short"
        error={errors.short_description?.message}
        hint={`${(watch('short_description') ?? '').length}/360 · shown on cards`}
        required
      >
        <Textarea
          id="project-short"
          rows={2}
          placeholder="A one or two sentence hook for the project card and search previews."
          {...register('short_description')}
        />
      </Field>

      <Field
        label="Detailed description"
        htmlFor="project-detail"
        error={errors.detailed_description?.message}
        hint="Case study body · supports ## subheadings, - lists and blank-line paragraphs"
        required
      >
        <Textarea
          id="project-detail"
          rows={12}
          className="min-h-56 font-mono text-[0.82rem] leading-relaxed"
          placeholder={'## The problem\n…\n\n## What I built\n- Feature one\n- Feature two\n\n## Outcome\n…'}
          {...register('detailed_description')}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category" htmlFor="project-category" error={errors.category?.message} hint="Optional · e.g. Web app, Mobile">
          <Input id="project-category" placeholder="Web app" {...register('category')} />
        </Field>
        <Field label="Completion date" htmlFor="project-completion" error={errors.completion_date?.message} hint="Optional">
          <Input id="project-completion" type="date" {...register('completion_date')} />
        </Field>
      </div>

      <Field
        label="Technologies"
        htmlFor="project-tech"
        error={errors.technologies?.message}
        hint="Comma or newline separated"
      >
        <Textarea id="project-tech" rows={2} placeholder="React, TypeScript, Supabase, Mapbox" {...register('technologies')} />
      </Field>

      <Controller
        control={control}
        name="cover_image_url"
        render={({ field, fieldState }) => (
          <MediaUploadField
            id="project-cover"
            label="Cover image"
            bucket="projects"
            folder="covers"
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
            hint="Shown on cards and as the case-study hero · JPG, PNG, WebP · up to 5 MB"
          />
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="GitHub URL" htmlFor="project-github" error={errors.github_url?.message} hint="Optional · https://">
          <Input id="project-github" type="url" placeholder="https://github.com/you/project" {...register('github_url')} />
        </Field>
        <Field label="Live demo URL" htmlFor="project-live" error={errors.live_url?.message} hint="Optional · https://">
          <Input id="project-live" type="url" placeholder="https://project.example.com" {...register('live_url')} />
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Controller
          control={control}
          name="is_featured"
          render={({ field }) => (
            <SwitchField
              label="Featured project"
              description="Highlights the card and raises it visually."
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
              label="Published"
              description="Draft projects are visible only in admin preview."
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
          {item ? 'Save project' : 'Create project'}
        </Button>
      </div>
    </form>
  )
}

function ProjectRow({
  project,
  imageCount,
  onEdit,
  onImages,
}: {
  project: Project
  imageCount: number
  onEdit: () => void
  onImages: () => void
}) {
  const remove = useDeleteRow('projects')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [coverFailed, setCoverFailed] = useState(false)
  const showCover = Boolean(project.cover_image_url && !coverFailed)
  const completion = project.completion_date
    ? formatDate(project.completion_date, 'en-US', { year: 'numeric', month: 'short' })
    : ''

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <div className="relative flex aspect-[16/10] w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-[radial-gradient(circle_at_25%_20%,color-mix(in_oklab,var(--primary)_38%,#101511),#0d120f_78%)] sm:w-36">
        {showCover ? (
          <img
            src={project.cover_image_url!}
            alt=""
            loading="lazy"
            className="size-full object-cover"
            onError={() => setCoverFailed(true)}
          />
        ) : (
          <FolderOpen className="size-6 text-white/65" aria-hidden="true" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">{project.title}</h3>
          {project.is_featured ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#f0b35c]/35 bg-[#f0b35c]/10 px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-wider text-[#a56a16]">
              <Star className="size-2.5 fill-current" aria-hidden="true" />
              Featured
            </span>
          ) : null}
          <StatusPill published={project.is_published} />
        </div>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[0.66rem] text-muted-foreground">
          <span className="normal-case">/projects/{project.slug}</span>
          {project.category ? <span>· {project.category}</span> : null}
          {completion ? <span>· {completion}</span> : null}
          <span>· {imageCount} screenshot{imageCount === 1 ? '' : 's'}</span>
        </p>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{project.short_description}</p>
      </div>

      <div className="flex shrink-0 items-center gap-0.5 self-end sm:self-start">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onImages}
          aria-label={`Manage screenshots for ${project.title}`}
          title="Screenshots"
        >
          <Images className="size-3.5" aria-hidden="true" />
        </Button>
        <Button asChild variant="ghost" size="icon-sm" title="Preview project">
          <Link to={`/admin/preview/projects/${project.slug}`} aria-label={`Preview ${project.title}`}>
            <Eye className="size-3.5" aria-hidden="true" />
          </Link>
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Edit ${project.title}`} title="Edit">
          <Pencil className="size-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setConfirmOpen(true)}
          aria-label={`Delete ${project.title}`}
          title="Delete"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this project?"
        description={`“${project.title}” and its ${imageCount} screenshot${imageCount === 1 ? '' : 's'} will be permanently removed. Uploaded files remain in the media library.`}
        onConfirm={async () => {
          await remove.mutateAsync(project.id)
          toast.success('Project deleted')
        }}
      />
    </div>
  )
}

export default function ProjectsPage() {
  const projectsQuery = useAdminRows<Project>('projects')
  const imagesQuery = useAdminRows<ProjectImageRow>('project_images')
  const [dialog, setDialog] = useState<{ item: Project | null } | null>(null)
  const [imagesProjectId, setImagesProjectId] = useState<string | null>(null)
  useSeo({ title: 'Projects · Portfolio Studio', noindex: true })

  const projects = projectsQuery.data ?? []
  const allImages = imagesQuery.data ?? []
  const nextOrder = projects.reduce((max, item) => Math.max(max, item.display_order), 0) + 10

  const imagesProject = projects.find((project) => project.id === imagesProjectId) ?? null
  const imagesForProject = imagesProject
    ? allImages
        .filter((image) => image.project_id === imagesProject.id)
        .sort((a, b) => a.display_order - b.display_order)
    : []
  const nextImageOrder = imagesForProject.reduce((max, image) => Math.max(max, image.display_order), 0) + 10

  const loading = projectsQuery.isPending || imagesQuery.isPending
  const failed = projectsQuery.isError || imagesQuery.isError

  return (
    <div>
      <AdminPageHeader
        title="Projects"
        description="Case studies with cover images, tech stacks, links and screenshot galleries."
        actions={
          <>
            <Button asChild variant="secondary" size="sm">
              <Link to="/admin/preview">
                <Eye className="size-4" aria-hidden="true" />
                Preview site
              </Link>
            </Button>
            <Button type="button" size="sm" onClick={() => setDialog({ item: null })} disabled={loading || failed}>
              <Plus className="size-4" aria-hidden="true" />
              New project
            </Button>
          </>
        }
      />

      {loading ? (
        <AdminListSkeleton rows={4} />
      ) : failed ? (
        <AdminErrorState
          description={getErrorMessage(projectsQuery.error ?? imagesQuery.error)}
          onRetry={() => {
            void projectsQuery.refetch()
            void imagesQuery.refetch()
          }}
        />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No projects yet"
          description="Add your first case study with a cover image, outcomes and screenshots to fill the Selected Work section."
          action={
            <Button type="button" size="sm" variant="secondary" onClick={() => setDialog({ item: null })}>
              <Plus className="size-4" aria-hidden="true" />
              Create your first project
            </Button>
          }
        />
      ) : (
        <SortableList
          table="projects"
          rows={projects}
          itemLabel={(project) => project.title}
          renderItem={(project) => (
            <ProjectRow
              project={project}
              imageCount={allImages.filter((image) => image.project_id === project.id).length}
              onEdit={() => setDialog({ item: project })}
              onImages={() => setImagesProjectId(project.id)}
            />
          )}
        />
      )}

      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null)
        }}
      >
        <DialogContent className="max-w-3xl">
          {dialog ? (
            <ProjectDialog
              key={dialog.item?.id ?? 'new'}
              item={dialog.item}
              nextOrder={nextOrder}
              onClose={() => setDialog(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <ProjectImagesDialog
        project={imagesProject}
        images={imagesForProject}
        nextOrder={nextImageOrder}
        onClose={() => setImagesProjectId(null)}
      />
    </div>
  )
}
