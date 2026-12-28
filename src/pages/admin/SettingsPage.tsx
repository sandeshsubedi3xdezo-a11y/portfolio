import { useState } from 'react'
import { Controller, useForm, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  FileText,
  Globe,
  Info,
  Layers,
  Link as LinkIcon,
  LoaderCircle,
  Mail,
  Palette,
  Pencil,
  Plus,
  Settings as SettingsIcon,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAdminRows, useDeleteRow, useSaveRow } from '@/features/admin/api'
import {
  navigationItemSchema,
  sectionSettingSchema,
  settingsSchema,
  type NavigationItemFormValues,
  type SectionSettingFormValues,
  type SettingsFormValues,
} from '@/features/admin/schemas'
import {
  AdminErrorState,
  AdminPageHeader,
  Field,
  FormActions,
  StatusPill,
  SwitchField,
} from '@/features/admin/components/AdminUI'
import { MediaUploadField } from '@/features/admin/components/MediaUpload'
import { SortableList } from '@/features/admin/components/SortableList'
import { useSeo } from '@/hooks/useSeo'
import { getErrorMessage } from '@/lib/errors'
import { DEFAULT_BRAND_COLOR, THEME_COLOR_PRESETS } from '@/lib/theme'
import { cn, emptyToNull, isValidHexColor, readableForeground } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/States'
import type { NavigationItem, SectionSetting, SiteSettings } from '@/types/portfolio'

/* -------------------------------------------------------------------------- */
/* Website settings form                                                      */
/* -------------------------------------------------------------------------- */
type TabId = 'general' | 'branding' | 'seo' | 'contact' | 'footer'

const TABS: Array<{ id: TabId; label: string; icon: LucideIcon }> = [
  { id: 'general', label: 'General', icon: SettingsIcon },
  { id: 'branding', label: 'Branding', icon: Palette },
  { id: 'seo', label: 'SEO & sharing', icon: Globe },
  { id: 'contact', label: 'Contact', icon: Mail },
  { id: 'footer', label: 'Footer', icon: FileText },
]

const TAB_FIELDS: Record<TabId, Array<keyof SettingsFormValues>> = {
  general: ['site_name', 'default_theme'],
  branding: ['site_logo_url', 'favicon_url', 'primary_color'],
  seo: ['seo_title', 'seo_description', 'og_image_url'],
  contact: ['contact_email', 'contact_phone', 'location'],
  footer: ['footer_heading', 'footer_description'],
}

function toFormValues(settings: SiteSettings | null): SettingsFormValues {
  return {
    site_name: settings?.site_name ?? 'Portfolio',
    site_logo_url: settings?.site_logo_url ?? '',
    favicon_url: settings?.favicon_url ?? '',
    primary_color: settings?.primary_color ?? DEFAULT_BRAND_COLOR,
    default_theme: settings?.default_theme ?? 'light',
    seo_title: settings?.seo_title ?? '',
    seo_description: settings?.seo_description ?? '',
    og_image_url: settings?.og_image_url ?? '',
    contact_email: settings?.contact_email ?? '',
    contact_phone: settings?.contact_phone ?? '',
    location: settings?.location ?? '',
    footer_heading: settings?.footer_heading ?? '',
    footer_description: settings?.footer_description ?? '',
  }
}

function SettingsForm({ settings }: { settings: SiteSettings | null }) {
  const save = useSaveRow<SiteSettings>('site_settings')
  const [activeTab, setActiveTab] = useState<TabId>('general')

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: toFormValues(settings),
  })

  const watched = watch()

  const onSubmit = handleSubmit(
    async (values) => {
      try {
        const saved = await save.mutateAsync({
          id: settings?.id,
          values: {
            site_name: values.site_name,
            site_logo_url: emptyToNull(values.site_logo_url),
            favicon_url: emptyToNull(values.favicon_url),
            primary_color: values.primary_color.toLowerCase(),
            default_theme: values.default_theme,
            seo_title: values.seo_title,
            seo_description: values.seo_description,
            og_image_url: emptyToNull(values.og_image_url),
            contact_email: values.contact_email,
            contact_phone: values.contact_phone,
            location: values.location,
            footer_heading: values.footer_heading,
            footer_description: values.footer_description,
          },
        })
        reset(toFormValues(saved))
        toast.success('Website settings saved')
      } catch (error) {
        toast.error(getErrorMessage(error))
      }
    },
    (formErrors: FieldErrors<SettingsFormValues>) => {
      const firstTab = TABS.find((tab) => TAB_FIELDS[tab.id].some((field) => Boolean(formErrors[field])))
      if (firstTab) setActiveTab(firstTab.id)
      toast.error('Please fix the highlighted fields before saving.')
    },
  )

  const pending = isSubmitting || save.isPending
  const panelClass = (tab: TabId) => (activeTab === tab ? 'grid gap-4' : 'hidden')

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-2xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold tracking-tight text-foreground">Website settings</h2>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Name, branding, search previews, contact details and footer copy — saved together in one place.
          </p>
        </div>
        <div
          role="tablist"
          aria-label="Website settings sections"
          className="flex max-w-full shrink-0 flex-wrap gap-1 rounded-2xl border border-border bg-muted/50 p-1"
        >
          {TABS.map((tab) => {
            const selected = activeTab === tab.id
            const hasError = TAB_FIELDS[tab.id].some((field) => Boolean(errors[field]))
            return (
              <button
                key={tab.id}
                id={`settings-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`settings-panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-colors',
                  selected ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <tab.icon className="size-3.5" aria-hidden="true" />
                {tab.label}
                {hasError ? <span className="size-1.5 rounded-xl bg-destructive" aria-hidden="true" /> : null}
              </button>
            )
          })}
        </div>
      </div>

      {/* General ----------------------------------------------------------- */}
      <div
        id="settings-panel-general"
        role="tabpanel"
        aria-labelledby="settings-tab-general"
        className={panelClass('general')}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Website name"
            htmlFor="settings-site-name"
            error={errors.site_name?.message}
            hint="Shown in the header, footer and browser tab"
            required
          >
            <Input id="settings-site-name" placeholder="Aarav Sharma" {...register('site_name')} />
          </Field>
          <Field
            label="Default theme"
            htmlFor="settings-default-theme"
            error={errors.default_theme?.message}
            hint="Visitors can still switch; their own choice wins"
          >
            <Controller
              control={control}
              name="default_theme"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="settings-default-theme">
                    <SelectValue placeholder="Choose a theme" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Light — warm paper canvas, charcoal ink (recommended)</SelectItem>
                    <SelectItem value="dark">Dark — deep umber canvas, warm ivory</SelectItem>
                    <SelectItem value="system">System — follow the device</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
        </div>
        <p className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/50 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0 text-primary-ink" aria-hidden="true" />
          <span>
            The default theme is applied only for first-time visitors. Anyone who has already used the theme toggle keeps
            their own preference on this device.
          </span>
        </p>
      </div>

      {/* Branding ---------------------------------------------------------- */}
      <div
        id="settings-panel-branding"
        role="tabpanel"
        aria-labelledby="settings-tab-branding"
        className={panelClass('branding')}
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <Controller
            control={control}
            name="site_logo_url"
            render={({ field, fieldState }) => (
              <MediaUploadField
                id="settings-site-logo"
                label="Site logo"
                bucket="organizations"
                folder="brand"
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
                hint="Optional · replaces the initials mark · PNG or WebP, transparent works best"
              />
            )}
          />
          <Controller
            control={control}
            name="favicon_url"
            render={({ field, fieldState }) => (
              <MediaUploadField
                id="settings-favicon"
                label="Favicon"
                bucket="organizations"
                folder="brand"
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
                hint="Optional · square image (64×64 or larger) shown in browser tabs"
              />
            )}
          />
        </div>

        <Controller
          control={control}
          name="primary_color"
          render={({ field, fieldState }) => {
            const hex = field.value ?? ''
            const valid = isValidHexColor(hex)
            const previewColor = valid ? hex : DEFAULT_BRAND_COLOR
            const foreground = readableForeground(previewColor)
            return (
              <Field
                label="Primary color"
                htmlFor="settings-primary-color"
                error={fieldState.error?.message}
                hint="Default accent for buttons, links and highlights — visitors can preview other colors from the header palette"
                required
              >
                <div className="grid gap-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={previewColor}
                        onChange={(event) => field.onChange(event.target.value)}
                        aria-label="Pick primary color"
                        className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-input bg-background p-1"
                      />
                      <Input
                        id="settings-primary-color"
                        value={hex}
                        onChange={(event) => field.onChange(event.target.value)}
                        placeholder={DEFAULT_BRAND_COLOR}
                        maxLength={7}
                        spellCheck={false}
                        autoComplete="off"
                        className="w-36 font-mono text-xs"
                        aria-invalid={fieldState.error ? true : undefined}
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {THEME_COLOR_PRESETS.map((preset) => {
                        const selected = hex.toLowerCase() === preset.value
                        return (
                          <button
                            key={preset.value}
                            type="button"
                            onClick={() => field.onChange(preset.value)}
                            title={`${preset.name} · ${preset.value}`}
                            aria-label={`Use ${preset.name} (${preset.value})`}
                            aria-pressed={selected}
                            className={cn(
                              'size-8 rounded-xl border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                              selected
                                ? 'border-foreground ring-2 ring-primary/35 ring-offset-2 ring-offset-card'
                                : 'border-border',
                            )}
                            style={{ backgroundColor: preset.value }}
                          />
                        )
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background p-4">
                    <span
                      className="inline-flex h-10 items-center rounded-xl px-5 text-sm font-semibold"
                      style={{ backgroundColor: previewColor, color: foreground }}
                    >
                      Primary button
                    </span>
                    <span className="inline-flex h-10 items-center rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground">
                      Secondary
                    </span>
                    <span className="text-sm font-semibold" style={{ color: previewColor }}>
                      Accent text
                    </span>
                    <span className="h-2 w-28 overflow-hidden rounded-xl bg-muted">
                      <span className="block h-full w-3/4 rounded-xl" style={{ backgroundColor: previewColor }} />
                    </span>
                  </div>
                </div>
              </Field>
            )
          }}
        />
      </div>

      {/* SEO --------------------------------------------------------------- */}
      <div id="settings-panel-seo" role="tabpanel" aria-labelledby="settings-tab-seo" className={panelClass('seo')}>
        <Field
          label="SEO title"
          htmlFor="settings-seo-title"
          error={errors.seo_title?.message}
          hint={`${(watched.seo_title ?? '').length}/120 · leave blank to use name + title`}
        >
          <Input
            id="settings-seo-title"
            placeholder="Aarav Sharma — Product Engineer & Designer"
            {...register('seo_title')}
          />
        </Field>

        <Field
          label="SEO description"
          htmlFor="settings-seo-description"
          error={errors.seo_description?.message}
          hint={`${(watched.seo_description ?? '').length}/320 · shown in search results`}
        >
          <Textarea
            id="settings-seo-description"
            rows={4}
            placeholder="I design and build thoughtful digital products…"
            {...register('seo_description')}
          />
        </Field>

        <Controller
          control={control}
          name="og_image_url"
          render={({ field, fieldState }) => (
            <MediaUploadField
              id="settings-og-image"
              label="Social sharing image"
              bucket="organizations"
              folder="seo"
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
              hint="Optional · 1200×630 works best for link previews on social platforms"
            />
          )}
        />

        <div className="rounded-xl border border-border bg-background p-4">
          <p className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Search &amp; social preview
          </p>
          <p className="mt-2 truncate text-base font-semibold text-primary-ink">
            {watched.site_name?.trim() || 'Portfolio'}
            {watched.seo_title?.trim() ? ` — ${watched.seo_title.trim()}` : ''}
          </p>
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {watched.seo_description?.trim() ||
              'Add a description so search engines and social cards know what this site is about.'}
          </p>
        </div>
      </div>

      {/* Contact ----------------------------------------------------------- */}
      <div
        id="settings-panel-contact"
        role="tabpanel"
        aria-labelledby="settings-tab-contact"
        className={panelClass('contact')}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Contact email"
            htmlFor="settings-contact-email"
            error={errors.contact_email?.message}
            hint="Optional · shown publicly for direct enquiries"
          >
            <Input
              id="settings-contact-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="hello@example.com"
              {...register('contact_email')}
            />
          </Field>
          <Field
            label="Phone number"
            htmlFor="settings-contact-phone"
            error={errors.contact_phone?.message}
            hint="Optional"
          >
            <Input
              id="settings-contact-phone"
              type="tel"
              inputMode="tel"
              placeholder="+977 98…"
              {...register('contact_phone')}
            />
          </Field>
        </div>
        <Field label="Location" htmlFor="settings-location" error={errors.location?.message} hint="Optional · city, country">
          <Input id="settings-location" placeholder="Kathmandu, Nepal" {...register('location')} />
        </Field>
        <p className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/50 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0 text-primary-ink" aria-hidden="true" />
          <span>
            The contact form saves every message directly to your Inbox here — no email service required. Details entered
            above are only displayed publicly in the Contact section.
          </span>
        </p>
      </div>

      {/* Footer ------------------------------------------------------------ */}
      <div id="settings-panel-footer" role="tabpanel" aria-labelledby="settings-tab-footer" className={panelClass('footer')}>
        <Field
          label="Footer heading"
          htmlFor="settings-footer-heading"
          error={errors.footer_heading?.message}
          hint="Optional · a short closing line"
        >
          <Input
            id="settings-footer-heading"
            placeholder="Let’s build something thoughtful."
            {...register('footer_heading')}
          />
        </Field>
        <Field
          label="Footer description"
          htmlFor="settings-footer-description"
          error={errors.footer_description?.message}
          hint={`${(watched.footer_description ?? '').length}/1000 · optional`}
        >
          <Textarea
            id="settings-footer-description"
            rows={4}
            placeholder="A short note about the kind of work you love doing."
            {...register('footer_description')}
          />
        </Field>
        <p className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/50 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0 text-primary-ink" aria-hidden="true" />
          <span>
            The footer automatically includes the current year, your quick navigation links, social links and a
            back-to-top button.
          </span>
        </p>
      </div>

      <div className="mt-6">
        <FormActions
          pending={pending}
          submitLabel="Save settings"
          note={isDirty ? 'You have unsaved changes.' : 'All website settings are saved.'}
        />
      </div>
    </form>
  )
}

/* -------------------------------------------------------------------------- */
/* Sections manager                                                           */
/* -------------------------------------------------------------------------- */
function SectionDialog({ section, onClose }: { section: SectionSetting; onClose: () => void }) {
  const save = useSaveRow<SectionSetting>('section_settings')
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SectionSettingFormValues>({
    resolver: zodResolver(sectionSettingSchema),
    defaultValues: { label: section.label, is_visible: section.is_visible },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        id: section.id,
        values: { label: values.label, is_visible: values.is_visible },
      })
      toast.success('Section updated')
      onClose()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  const pending = isSubmitting || save.isPending

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Edit section</DialogTitle>
        <DialogDescription>
          Rename the section heading or control whether it appears on the public site.
        </DialogDescription>
      </DialogHeader>

      <Field label="Section key" htmlFor="section-key" hint="Fixed by the page layout">
        <Input
          id="section-key"
          value={section.section_key}
          readOnly
          disabled
          className="font-mono text-xs"
        />
      </Field>

      <Field label="Section label" htmlFor="section-label" error={errors.label?.message} required>
        <Input id="section-label" placeholder="Selected Work" {...register('label')} />
      </Field>

      <Controller
        control={control}
        name="is_visible"
        render={({ field }) => (
          <SwitchField
            label="Visible on the public site"
            description="Hidden sections are removed from the public site, the home previews and the navigation."
            checked={field.value}
            onCheckedChange={field.onChange}
          />
        )}
      />

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
          Save section
        </Button>
      </div>
    </form>
  )
}

function SectionRow({
  section,
  position,
  onEdit,
}: {
  section: SectionSetting
  position: number
  onEdit: () => void
}) {
  const save = useSaveRow<SectionSetting>('section_settings')

  async function toggle(checked: boolean) {
    try {
      await save.mutateAsync({ id: section.id, values: { is_visible: checked } })
      toast.success(checked ? `“${section.label}” is visible again` : `“${section.label}” hidden from visitors`)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <div className="flex items-center gap-3 py-0.5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-foreground">{section.label}</p>
          <StatusPill published={section.is_visible} labels={['Visible', 'Hidden']} />
        </div>
        <p className="mt-0.5 font-mono text-[0.66rem] text-muted-foreground">
          #{section.section_key} · position {String(position).padStart(2, '0')}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Switch
          checked={section.is_visible}
          onCheckedChange={(checked) => void toggle(checked)}
          disabled={save.isPending}
          aria-label={section.is_visible ? `Hide ${section.label}` : `Show ${section.label}`}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onEdit}
          aria-label={`Edit ${section.label}`}
          title="Edit"
        >
          <Pencil className="size-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}

function SectionsManager({ sections }: { sections: SectionSetting[] }) {
  const [dialog, setDialog] = useState<SectionSetting | null>(null)

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="mb-5">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold tracking-tight">
          <Layers className="size-5 text-primary-ink" aria-hidden="true" />
          Page sections
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Choose which sections appear as dedicated pages and preview cards on the home page, rename their headings
          and drag to change their order.
        </p>
      </div>

      {sections.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No section settings found"
          description="Run the seed migration (supabase/migrations/20260101000003_seed_defaults.sql) to create the default page sections."
        />
      ) : (
        <SortableList
          table="section_settings"
          rows={sections}
          itemLabel={(section) => section.label}
          itemClassName="bg-background"
          renderItem={(section, index) => (
            <SectionRow section={section} position={index + 1} onEdit={() => setDialog(section)} />
          )}
        />
      )}

      <p className="mt-4 flex items-start gap-2.5 rounded-xl border border-border bg-muted/50 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0 text-primary-ink" aria-hidden="true" />
        <span>
          The hero always stays at the top of the home page. A section page is skipped automatically when it is hidden
          or has no published content, and navigation links that point to it are hidden until it is visible again.
        </span>
      </p>

      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null)
        }}
      >
        <DialogContent className="max-w-lg">
          {dialog ? (
            <SectionDialog key={dialog.id} section={dialog} onClose={() => setDialog(null)} />
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/* Navigation manager                                                         */
/* -------------------------------------------------------------------------- */
function NavigationDialog({
  item,
  nextOrder,
  onClose,
}: {
  item: NavigationItem | null
  nextOrder: number
  onClose: () => void
}) {
  const save = useSaveRow<NavigationItem>('navigation_items')
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NavigationItemFormValues>({
    resolver: zodResolver(navigationItemSchema),
    defaultValues: {
      label: item?.label ?? '',
      href: item?.href ?? '',
      is_visible: item?.is_visible ?? true,
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        id: item?.id,
        values: {
          label: values.label,
          href: values.href,
          is_visible: values.is_visible,
          ...(item ? {} : { display_order: nextOrder }),
        },
      })
      toast.success(item ? 'Navigation link updated' : 'Navigation link added')
      onClose()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  const pending = isSubmitting || save.isPending

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{item ? 'Edit navigation link' : 'New navigation link'}</DialogTitle>
        <DialogDescription>
          Links appear in the header menu and footer quick links on the public site. A <code>#section</code> link is
          mapped to that section&apos;s dedicated page (for example <code>#projects</code> → <code>/projects</code>) and
          is hidden while the section is hidden or has no published content.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Label" htmlFor="nav-label" error={errors.label?.message} required>
          <Input id="nav-label" placeholder="Work" {...register('label')} />
        </Field>
        <Field label="Link target" htmlFor="nav-href" error={errors.href?.message} required>
          <Input id="nav-href" placeholder="#projects" className="font-mono text-xs" spellCheck={false} {...register('href')} />
        </Field>
      </div>
      <p className="rounded-xl border border-border bg-muted/50 px-3.5 py-3 font-mono text-[0.68rem] leading-relaxed text-muted-foreground">
        #section&nbsp;&nbsp;·&nbsp;&nbsp;/projects/my-project&nbsp;&nbsp;·&nbsp;&nbsp;https://example.com&nbsp;&nbsp;·&nbsp;&nbsp;mailto:you@example.com
      </p>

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

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
          {item ? 'Save link' : 'Add link'}
        </Button>
      </div>
    </form>
  )
}

function NavigationRow({ item, onEdit }: { item: NavigationItem; onEdit: () => void }) {
  const save = useSaveRow<NavigationItem>('navigation_items')
  const remove = useDeleteRow('navigation_items')
  const [confirmOpen, setConfirmOpen] = useState(false)

  async function toggle(checked: boolean) {
    try {
      await save.mutateAsync({ id: item.id, values: { is_visible: checked } })
      toast.success(checked ? `“${item.label}” shown in navigation` : `“${item.label}” hidden from navigation`)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <div className="flex items-center gap-3 py-0.5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-foreground">{item.label}</p>
          <StatusPill published={item.is_visible} labels={['Visible', 'Hidden']} />
        </div>
        <p className="mt-0.5 truncate font-mono text-[0.66rem] text-muted-foreground">{item.href}</p>
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <Switch
          checked={item.is_visible}
          onCheckedChange={(checked) => void toggle(checked)}
          disabled={save.isPending}
          aria-label={item.is_visible ? `Hide ${item.label}` : `Show ${item.label}`}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onEdit}
          aria-label={`Edit ${item.label}`}
          title="Edit"
        >
          <Pencil className="size-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setConfirmOpen(true)}
          aria-label={`Delete ${item.label}`}
          title="Delete"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this navigation link?"
        description={`“${item.label}” (${item.href}) will be removed from the header and footer.`}
        onConfirm={async () => {
          await remove.mutateAsync(item.id)
          toast.success('Navigation link deleted')
        }}
      />
    </div>
  )
}

function NavigationManager({ items }: { items: NavigationItem[] }) {
  const [dialog, setDialog] = useState<{ item: NavigationItem | null } | null>(null)
  const nextOrder = items.reduce((max, item) => Math.max(max, item.display_order), 0) + 10

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold tracking-tight">
            <LinkIcon className="size-5 text-primary-ink" aria-hidden="true" />
            Navigation
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Header and footer quick links, in the order visitors see them.
          </p>
        </div>
        <Button type="button" size="sm" onClick={() => setDialog({ item: null })}>
          <Plus className="size-4" aria-hidden="true" />
          Add link
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={LinkIcon}
          title="No navigation links"
          description="Add links such as #about, #projects or #contact — each section anchor opens its dedicated page."
          action={
            <Button type="button" size="sm" variant="secondary" onClick={() => setDialog({ item: null })}>
              <Plus className="size-4" aria-hidden="true" />
              Add link
            </Button>
          }
        />
      ) : (
        <SortableList
          table="navigation_items"
          rows={items}
          itemLabel={(item) => item.label}
          itemClassName="bg-background"
          renderItem={(item) => <NavigationRow item={item} onEdit={() => setDialog({ item })} />}
        />
      )}

      <p className="mt-4 flex items-start gap-2.5 rounded-xl border border-border bg-muted/50 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0 text-primary-ink" aria-hidden="true" />
        <span>
          Anchors starting with <code className="font-mono text-foreground">#</code> open the matching section page (for
          example <code className="font-mono text-foreground">#projects</code> → <code className="font-mono text-foreground">/projects</code>).
          You can also link directly to <code className="font-mono text-foreground">/projects/my-project</code>, or use{' '}
          <code className="font-mono text-foreground">https://</code> for external profiles — they open in a new tab.
        </span>
      </p>

      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null)
        }}
      >
        <DialogContent className="max-w-lg">
          {dialog ? (
            <NavigationDialog
              key={dialog.item?.id ?? 'new'}
              item={dialog.item}
              nextOrder={nextOrder}
              onClose={() => setDialog(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */
export default function SettingsPage() {
  const settingsQuery = useAdminRows<SiteSettings>('site_settings')
  const sectionsQuery = useAdminRows<SectionSetting>('section_settings')
  const navQuery = useAdminRows<NavigationItem>('navigation_items')

  useSeo({ title: 'Settings · Portfolio Studio', noindex: true })

  const loading = settingsQuery.isPending || sectionsQuery.isPending || navQuery.isPending
  const failed = settingsQuery.isError || sectionsQuery.isError || navQuery.isError
  const settings = settingsQuery.data?.[0] ?? null
  const sections = sectionsQuery.data ?? []
  const navigation = navQuery.data ?? []

  return (
    <div>
      <AdminPageHeader
        title="Settings"
        description="Brand, search appearance, contact details, footer copy, page sections and navigation."
      />

      {loading ? (
        <div className="grid gap-6">
          <div className="space-y-4 rounded-2xl border border-border bg-card p-6">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            <Skeleton className="h-72 w-full rounded-2xl" />
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
        </div>
      ) : failed ? (
        <AdminErrorState
          description={getErrorMessage(settingsQuery.error ?? sectionsQuery.error ?? navQuery.error)}
          onRetry={() => {
            void settingsQuery.refetch()
            void sectionsQuery.refetch()
            void navQuery.refetch()
          }}
        />
      ) : (
        <div className="grid gap-6">
          <SettingsForm key={settings?.id ?? 'new'} settings={settings} />
          <div className="grid gap-6 xl:grid-cols-2">
            <SectionsManager sections={sections} />
            <NavigationManager items={navigation} />
          </div>
        </div>
      )}
    </div>
  )
}
