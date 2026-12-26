import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, CircleAlert, Eye, Lock, Mail, MapPin, Phone, Send } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { buildContactSchema, type ContactFormValues } from '@/features/admin/schemas'
import { getErrorMessage } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { SocialLinks } from './SocialLinks'
import { SectionShell } from './SectionShell'
import type { Profile, SiteSettings, SocialLink } from '@/types/portfolio'

interface ContactSectionProps {
  settings: SiteSettings | null
  profile: Profile | null
  socials: SocialLink[]
  index: number
  label: string
  preview?: boolean
  bare?: boolean
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="text-xs font-medium text-destructive">
      {message}
    </p>
  )
}

export function ContactSection({
  settings,
  profile,
  socials,
  index,
  label,
  preview = false,
  bare = false,
}: ContactSectionProps) {
  const { t } = useI18n()
  const [status, setStatus] = useState<'idle' | 'success'>('idle')
  const [serverError, setServerError] = useState<string | null>(null)

  const schema = useMemo(
    () =>
      buildContactSchema({
        name: t('contact.validation.name'),
        email: t('contact.validation.email'),
        subject: t('contact.validation.subject'),
        message: t('contact.validation.message'),
      }),
    [t],
  )

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', subject: '', message: '', website: '' },
  })

  const email = settings?.contact_email?.trim() ?? ''
  const phone = settings?.contact_phone?.trim() ?? ''
  const location = settings?.location?.trim() || profile?.location?.trim() || ''

  const onSubmit = handleSubmit(async (values) => {
    // Never write real contact messages from the draft preview route.
    if (preview) return
    setServerError(null)
    // Honeypot: bots that fill the hidden field get a fake success and no write.
    if (values.website && values.website.trim() !== '') {
      setStatus('success')
      reset()
      return
    }
    try {
      const { error } = await supabase.rpc('submit_contact_message', {
        p_name: values.name,
        p_email: values.email,
        p_subject: values.subject,
        p_message: values.message,
      })
      if (error) throw error
      setStatus('success')
      reset()
    } catch (error) {
      const message = getErrorMessage(error)
      if (/too many/i.test(message)) setServerError(t('contact.errorRate'))
      else if (/reach the server|network|fetch/i.test(message)) setServerError(t('contact.errorNetwork'))
      else setServerError(t('contact.errorGeneric'))
    }
  })

  const contactItems = [
    email
      ? { icon: Mail, label: t('contact.email'), value: email, href: `mailto:${email}` }
      : null,
    phone
      ? { icon: Phone, label: t('contact.phone'), value: phone, href: `tel:${phone.replace(/[^\d+]/g, '')}` }
      : null,
    location ? { icon: MapPin, label: t('contact.location'), value: location, href: null } : null,
  ].filter((item): item is { icon: typeof Mail; label: string; value: string; href: string | null } => item !== null)

  return (
    <SectionShell
      id="contact"
      index={index}
      label={label}
      description={t('section.contact')}
      bare={bare}
    >
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          {contactItems.length > 0 ? (
            <ul className="overflow-hidden rounded-2xl border border-border/70 bg-card px-5 shadow-soft">
              {contactItems.map((item) => (
                <li key={item.label} className="border-b border-border/70 py-5 last:border-b-0">
                  <div className="flex items-start gap-4">
                    <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary-ink">
                      <item.icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                        {item.label}
                      </p>
                      {item.href ? (
                        <a
                          href={item.href}
                          className="mt-0.5 block break-all text-[0.98rem] font-semibold text-foreground transition-colors hover:text-primary-ink"
                        >
                          {item.value}
                        </a>
                      ) : (
                        <p className="mt-0.5 text-[0.98rem] font-semibold text-foreground">{item.value}</p>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}

          {socials.length > 0 ? (
            <div className={cn(contactItems.length > 0 && 'mt-8')}>
              <p className="mb-3 font-mono text-[0.66rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                {t('contact.socials')}
              </p>
              <SocialLinks links={socials} />
            </div>
          ) : null}

          {contactItems.length === 0 && socials.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-6 text-sm leading-relaxed text-muted-foreground">
              {t('section.contact')}
            </div>
          ) : null}
        </div>

        <div className="lg:col-span-7">
          <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card p-6 shadow-soft sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 size-56 rounded-full bg-sun/15 blur-2xl"
            />
            {preview ? (
              <div
                className="relative flex min-h-[22rem] flex-col items-center justify-center py-8 text-center"
                role="note"
              >
                <span className="flex size-14 items-center justify-center rounded-2xl bg-warning/10 text-warning">
                  <Eye className="size-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-2xl font-bold tracking-tight text-foreground">
                  {t('contact.previewTitle')}
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                  {t('contact.previewBody')}
                </p>
              </div>
            ) : status === 'success' ? (
              <div className="relative flex min-h-[22rem] flex-col items-center justify-center py-8 text-center" role="status" aria-live="polite">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-success/10 text-success">
                  <CheckCircle2 className="size-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-2xl font-bold tracking-tight text-foreground">
                  {t('contact.successTitle')}
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                  {t('contact.successBody')}
                </p>
                <Button type="button" variant="secondary" className="mt-6" onClick={() => setStatus('idle')}>
                  {t('contact.sendAnother')}
                </Button>
              </div>
            ) : (
              <>
                <h3 className="relative font-display text-2xl font-bold tracking-tight text-foreground sm:text-[1.7rem]">
                  {t('contact.formTitle')}
                </h3>

                <form onSubmit={onSubmit} noValidate className="relative mt-6 grid gap-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-2">
                      <Label htmlFor="contact-name">{t('contact.name')}</Label>
                      <Input
                        id="contact-name"
                        autoComplete="name"
                        placeholder={t('contact.namePlaceholder')}
                        aria-invalid={errors.name ? true : undefined}
                        aria-describedby={errors.name ? 'contact-name-error' : undefined}
                        {...register('name')}
                      />
                      <FieldError id="contact-name-error" message={errors.name?.message} />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="contact-email">{t('contact.emailLabel')}</Label>
                      <Input
                        id="contact-email"
                        type="email"
                        autoComplete="email"
                        placeholder={t('contact.emailPlaceholder')}
                        aria-invalid={errors.email ? true : undefined}
                        aria-describedby={errors.email ? 'contact-email-error' : undefined}
                        {...register('email')}
                      />
                      <FieldError id="contact-email-error" message={errors.email?.message} />
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="contact-subject">{t('contact.subject')}</Label>
                    <Input
                      id="contact-subject"
                      placeholder={t('contact.subjectPlaceholder')}
                      aria-invalid={errors.subject ? true : undefined}
                      aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
                      {...register('subject')}
                    />
                    <FieldError id="contact-subject-error" message={errors.subject?.message} />
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="contact-message">{t('contact.message')}</Label>
                    <Textarea
                      id="contact-message"
                      rows={6}
                      placeholder={t('contact.messagePlaceholder')}
                      className="min-h-36"
                      aria-invalid={errors.message ? true : undefined}
                      aria-describedby={errors.message ? 'contact-message-error' : undefined}
                      {...register('message')}
                    />
                    <FieldError id="contact-message-error" message={errors.message?.message} />
                  </div>

                  {/* Honeypot field — hidden from people, tempting to bots. */}
                  <div className="sr-only" aria-hidden="true">
                    <label htmlFor="contact-website">Website</label>
                    <input
                      id="contact-website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      {...register('website')}
                    />
                  </div>

                  {serverError ? (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
                    >
                      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span>{serverError}</span>
                    </div>
                  ) : null}

                  <div className="mt-1 flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="flex items-center gap-1.5 text-xs leading-relaxed text-muted-foreground">
                      <Lock className="size-3.5 shrink-0" aria-hidden="true" />
                      {t('contact.privateNote')}
                    </p>
                    <Button type="submit" size="lg" disabled={isSubmitting} className="sm:min-w-44">
                      <Send className="size-4" aria-hidden="true" />
                      {isSubmitting ? t('contact.sending') : t('contact.submit')}
                    </Button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </SectionShell>
  )
}
