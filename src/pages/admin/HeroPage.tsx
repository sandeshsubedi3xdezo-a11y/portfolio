import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router-dom'
import { Eye, IdCard, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { useAdminRows, useSaveRow } from '@/features/admin/api'
import { profileSchema, type ProfileFormValues } from '@/features/admin/schemas'
import {
  AdminErrorState,
  AdminPageHeader,
  Field,
  FormActions,
  SwitchField,
} from '@/features/admin/components/AdminUI'
import { MediaUploadField } from '@/features/admin/components/MediaUpload'
import { useSeo } from '@/hooks/useSeo'
import { getErrorMessage } from '@/lib/errors'
import { emptyToNull, linesToText, splitLines } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import type { Profile } from '@/types/portfolio'

function toFormValues(profile: Profile | null): ProfileFormValues {
  return {
    full_name: profile?.full_name ?? '',
    professional_title: profile?.professional_title ?? '',
    short_intro: profile?.short_intro ?? '',
    location: profile?.location ?? '',
    availability_status: profile?.availability_status ?? true,
    availability_label: profile?.availability_label ?? 'Available for new opportunities',
    typing_titles: linesToText(profile?.typing_titles ?? []),
    profile_image_url: profile?.profile_image_url ?? '',
    portrait_style: profile?.portrait_style ?? 'photo',
    is_published: profile?.is_published ?? false,
  }
}

function ProfileForm({ profile }: { profile: Profile | null }) {
  const save = useSaveRow<Profile>('profiles')

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: toFormValues(profile),
  })

  const watched = watch()

  const onSubmit = handleSubmit(async (values) => {
    const payload = {
      full_name: values.full_name,
      professional_title: values.professional_title,
      short_intro: values.short_intro,
      location: values.location,
      availability_status: values.availability_status,
      availability_label: values.availability_label,
      typing_titles: splitLines(values.typing_titles).slice(0, 12),
      profile_image_url: emptyToNull(values.profile_image_url),
      portrait_style: values.portrait_style,
      is_published: values.is_published,
    }
    try {
      const saved = await save.mutateAsync({ id: profile?.id, values: payload })
      reset(toFormValues(saved))
      toast.success('Hero profile saved')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  const pending = isSubmitting || save.isPending

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6 xl:grid-cols-12">
      <div className="grid gap-6 xl:col-span-8">
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="font-display text-xl font-bold tracking-tight">Introduction</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              The first thing visitors read. Keep it confident, specific and human.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="profile-name" error={errors.full_name?.message} required>
              <Input id="profile-name" placeholder="Aarav Sharma" autoComplete="name" {...register('full_name')} />
            </Field>
            <Field label="Professional title" htmlFor="profile-title" error={errors.professional_title?.message} required>
              <Input id="profile-title" placeholder="Full-stack engineer & product designer" {...register('professional_title')} />
            </Field>
          </div>

          <div className="mt-4 grid gap-4">
            <Field
              label="Short introduction"
              htmlFor="profile-intro"
              error={errors.short_intro?.message}
              hint={`${(watched.short_intro ?? '').length}/700`}
              required
            >
              <Textarea
                id="profile-intro"
                rows={4}
                placeholder="I design and build thoughtful digital products that feel effortless to use…"
                className="min-h-28"
                {...register('short_intro')}
              />
            </Field>
            <Field label="Location" htmlFor="profile-location" error={errors.location?.message}>
              <Input id="profile-location" placeholder="Kathmandu, Nepal" {...register('location')} />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="font-display text-xl font-bold tracking-tight">Availability &amp; specialties</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Show whether you are open to work, and optionally list a few specialties that appear under your name.
            </p>
          </div>

          <div className="grid gap-4">
            <Controller
              control={control}
              name="availability_status"
              render={({ field }) => (
                <SwitchField
                  label="Available for opportunities"
                  description="Drives the green status dot in the hero."
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
            <Field
              label="Availability label"
              htmlFor="profile-availability"
              error={errors.availability_label?.message}
              hint="Shown next to the status dot"
            >
              <Input
                id="profile-availability"
                placeholder="Available for freelance projects"
                {...register('availability_label')}
              />
            </Field>
            <Field
              label="Specialties"
              htmlFor="profile-typing"
              error={errors.typing_titles?.message}
              hint="One per line · optional · shown as a short list under your title"
            >
              <Textarea
                id="profile-typing"
                rows={4}
                placeholder={'Full-stack Engineer\nProduct Designer\nProblem Solver'}
                {...register('typing_titles')}
              />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="font-display text-xl font-bold tracking-tight">Portrait &amp; publishing</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Upload a profile photo and decide when the hero becomes visible to the public.
            </p>
          </div>

          <div className="grid gap-4">
            <Controller
              control={control}
              name="profile_image_url"
              render={({ field, fieldState }) => (
                <MediaUploadField
                  id="profile-image"
                  label="Profile photo"
                  bucket="profile"
                  folder="avatar"
                  value={field.value}
                  onChange={field.onChange}
                  error={fieldState.error?.message}
                  hint="Standard photo: square JPG/PNG/WebP. Cutout: transparent-background PNG/WebP · up to 5 MB"
                />
              )}
            />
            <Controller
              control={control}
              name="portrait_style"
              render={({ field }) => (
                <Field
                  label="Portrait presentation"
                  htmlFor="profile-portrait-style"
                  error={errors.portrait_style?.message}
                  hint={
                    field.value === 'cutout'
                      ? 'Shown freestanding in the hero portrait area. Transparent PNG/WebP works best; opaque images fall back to the round portrait.'
                      : 'Shown in the round hero portrait with object-cover cropping.'
                  }
                >
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="profile-portrait-style">
                      <SelectValue placeholder="Choose a portrait style" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="photo">Standard photo — round portrait</SelectItem>
                      <SelectItem value="cutout">Cutout — transparent PNG/WebP in the hero portrait area</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/40 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-primary-ink" aria-hidden="true" />
              <span>
                No cutout yet? Keep “Standard photo” selected — any normal photo still renders cleanly. If a cutout image
                has an opaque background, the hero frames it gracefully instead of clipping the subject.
              </span>
            </div>
            <Controller
              control={control}
              name="is_published"
              render={({ field }) => (
                <SwitchField
                  label="Publish hero profile"
                  description={
                    field.value
                      ? 'Live: visitors see your portfolio. Unpublished sections stay hidden.'
                      : 'Draft: visitors currently see the “Coming soon” page.'
                  }
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>
        </section>

        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <FormActions
            pending={pending}
            submitLabel="Save hero profile"
            note={
              isDirty
                ? 'You have unsaved changes.'
                : profile
                  ? 'Everything is saved.'
                  : 'Save once to create your profile record.'
            }
          />
        </div>
      </div>

      <aside className="grid content-start gap-4 xl:col-span-4">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <IdCard className="size-4 text-primary-ink" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-foreground">Live summary</h2>
          </div>
          <div className="rounded-2xl bg-surface-ink p-5 text-surface-ink-foreground">
            <div className="flex items-center gap-3">
              {watched.profile_image_url ? (
                <img
                  src={watched.profile_image_url}
                  alt=""
                  className={
                    watched.portrait_style === 'cutout'
                      ? 'size-16 rounded-xl border border-surface-ink-foreground/15 bg-white/5 object-contain p-1'
                      : 'size-16 rounded-xl border border-surface-ink-foreground/15 object-cover'
                  }
                />
              ) : (
                <span className="flex size-16 items-center justify-center rounded-xl border border-dashed border-surface-ink-foreground/20 bg-white/5 text-xs text-surface-ink-muted">
                  Photo
                </span>
              )}
              <span className="rounded-full border border-surface-ink-foreground/15 px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-surface-ink-muted">
                {watched.portrait_style === 'cutout' ? 'Cutout' : 'Standard photo'}
              </span>
            </div>
            <p className="mt-4 text-[0.66rem] font-semibold uppercase tracking-[0.2em] text-surface-ink-accent">
              {watched.availability_status ? watched.availability_label || 'Available' : 'Currently unavailable'}
            </p>
            <p className="mt-2 font-display text-2xl font-bold leading-tight tracking-[-0.02em]">
              {watched.full_name || 'Your name'}
            </p>
            <p className="mt-1 text-sm text-surface-ink-muted">{watched.professional_title || 'Your professional title'}</p>
            <p className="mt-3 line-clamp-4 text-xs leading-relaxed text-surface-ink-muted">
              {watched.short_intro || 'Your short introduction will appear here.'}
            </p>
            {watched.location ? (
              <p className="mt-3 text-[0.68rem] text-surface-ink-muted/80">Based in {watched.location}</p>
            ) : null}
          </div>
        </div>

        {profile && !profile.is_published ? (
          <div className="flex items-start gap-2.5 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-xs leading-relaxed text-warning">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>Your hero is still a draft. Public visitors see the “Coming soon” screen until you publish it.</span>
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          <Button asChild variant="secondary">
            <Link to="/admin/preview">
              <Eye className="size-4" aria-hidden="true" />
              Preview draft site
            </Link>
          </Button>
          <p className="text-center text-[0.68rem] leading-relaxed text-muted-foreground">
            Preview shows unpublished sections and drafts only to signed-in administrators.
          </p>
        </div>
      </aside>
    </form>
  )
}

export default function HeroPage() {
  const query = useAdminRows<Profile>('profiles')
  useSeo({ title: 'Hero · Portfolio Studio', noindex: true })

  const profile = query.data?.[0] ?? null

  return (
    <div>
      <AdminPageHeader
        title="Hero"
        description="Your name, title, first impression and availability at the top of the portfolio."
      />

      {query.isPending ? (
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="grid gap-4 rounded-2xl border border-border bg-card p-6 xl:col-span-8">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
          <Skeleton className="h-72 w-full rounded-2xl xl:col-span-4" />
        </div>
      ) : query.isError ? (
        <AdminErrorState
          description={getErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <ProfileForm key={profile?.id ?? 'new'} profile={profile} />
      )}
    </div>
  )
}
