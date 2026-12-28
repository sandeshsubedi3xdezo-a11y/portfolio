import { useMemo, useState } from 'react'
import { Award, BadgeCheck, Building2, Calendar, ExternalLink, Eye, FileText, Star } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { cn, formatDate, isPdfUrl, isSafeHttpUrl } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Reveal } from '@/components/shared/States'
import { RichText } from './RichText'
import { SectionShell } from './SectionShell'
import type { Certification } from '@/types/portfolio'

interface CertificationsSectionProps {
  certifications: Certification[]
  index: number
  label: string
  preview?: boolean
  bare?: boolean
}

function CertificateCover({ cert }: { cert: Certification }) {
  const { t } = useI18n()
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const isPdf = isPdfUrl(cert.image_url)
  const showImage = Boolean(cert.image_url && !isPdf && failedUrl !== cert.image_url)

  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border/70 bg-muted">
      {showImage ? (
        <img
          src={cert.image_url!}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailedUrl(cert.image_url)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-primary/10 via-muted to-sun/20 px-6 text-center text-muted-foreground">
          {isPdf ? (
            <FileText className="size-9 text-primary-ink/70" aria-hidden="true" />
          ) : (
            <Award className="size-9 text-primary-ink/70" aria-hidden="true" />
          )}
          <span className="font-mono text-[0.64rem] font-semibold uppercase tracking-[0.18em]">
            {isPdf ? t('certifications.viewCertificate') : cert.issuing_organization}
          </span>
        </div>
      )}
    </div>
  )
}

export function CertificationsSection({
  certifications,
  index,
  label,
  preview = false,
  bare = false,
}: CertificationsSectionProps) {
  const { t, locale } = useI18n()
  const [selected, setSelected] = useState<Certification | null>(null)

  const items = useMemo(
    () =>
      certifications
        .filter((item) => preview || item.is_published)
        .sort((a, b) => a.display_order - b.display_order),
    [certifications, preview],
  )

  if (items.length === 0) return null

  const dateOptions: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' }
  const certPdf = selected ? isPdfUrl(selected.image_url) : false

  return (
    <SectionShell
      id="certifications"
      index={index}
      label={label}
      description={t('section.certifications')}
      className="bg-muted/30"
      bare={bare}
    >
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {items.map((cert, i) => (
          <Reveal key={cert.id} delay={Math.min(i * 60, 240)} className="h-full">
            <article
              className={cn(
                'flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35',
                preview && !cert.is_published && 'border-dashed',
              )}
            >
              <div className="relative">
                <CertificateCover cert={cert} />
                {cert.is_featured || (preview && !cert.is_published) ? (
                  <div className="absolute left-3 top-3 flex flex-wrap items-center gap-2">
                    {cert.is_featured ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-background/95 px-2.5 py-0.5 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-primary-ink backdrop-blur">
                        <Star className="size-3 fill-current" aria-hidden="true" />
                        {t('certifications.featured')}
                      </span>
                    ) : null}
                    {preview && !cert.is_published ? (
                      <span className="rounded-full border border-warning/40 bg-background/95 px-2.5 py-0.5 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-warning backdrop-blur">
                        Draft
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="flex items-start gap-3.5">
                  <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-background text-primary-ink">
                    {cert.organization_logo_url ? (
                      <img
                        src={cert.organization_logo_url}
                        alt={`${cert.issuing_organization} logo`}
                        loading="lazy"
                        decoding="async"
                        className="size-full object-contain p-1.5"
                      />
                    ) : (
                      <Building2 className="size-5" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-[1.3rem] font-bold leading-[1.15] tracking-[-0.012em] text-foreground">
                      {cert.title}
                    </h3>
                    <p className="mt-1.5 text-sm font-medium text-primary-ink">{cert.issuing_organization}</p>
                  </div>
                </div>

                <dl className="mt-5 grid gap-2 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="size-3.5 shrink-0" aria-hidden="true" />
                    <dt className="sr-only">{t('certifications.issued')}</dt>
                    <dd>
                      {t('certifications.issued')} {formatDate(cert.issue_date, locale, dateOptions)}
                      {cert.expiration_date ? (
                        <span className="text-muted-foreground/75">
                          {' '}
                          · {t('certifications.expires')} {formatDate(cert.expiration_date, locale, dateOptions)}
                        </span>
                      ) : null}
                    </dd>
                  </div>
                  {cert.credential_id ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <BadgeCheck className="size-3.5 shrink-0" aria-hidden="true" />
                      <dt className="sr-only">{t('certifications.credentialId')}</dt>
                      <dd className="truncate font-mono text-xs">{cert.credential_id}</dd>
                    </div>
                  ) : null}
                </dl>

                {cert.description ? (
                  <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{cert.description}</p>
                ) : null}

                <div className="mt-auto pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-4">
                    <Button type="button" variant="ghost" size="sm" className="px-2" onClick={() => setSelected(cert)}>
                      <Eye className="size-4" aria-hidden="true" />
                      {t('certifications.details')}
                    </Button>
                    {isSafeHttpUrl(cert.credential_url) ? (
                      <Button asChild variant="outline" size="sm">
                        <a href={cert.credential_url} target="_blank" rel="noopener noreferrer">
                          <BadgeCheck className="size-4" aria-hidden="true" />
                          {t('certifications.verify')}
                          <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
            </article>
          </Reveal>
        ))}
      </div>

      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
      >
        {selected ? (
          <DialogContent className="max-w-2xl gap-5 p-6 sm:p-7">
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2">
                {selected.is_featured ? (
                  <Badge>
                    <Star className="size-3 fill-current" aria-hidden="true" />
                    {t('certifications.featured')}
                  </Badge>
                ) : null}
                {preview && !selected.is_published ? <Badge variant="warning">Draft</Badge> : null}
              </div>
              <DialogTitle className="pr-8 text-2xl sm:text-3xl">{selected.title}</DialogTitle>
              <DialogDescription className="text-sm font-medium text-primary-ink">
                {selected.issuing_organization}
              </DialogDescription>
            </DialogHeader>

            {selected.image_url ? (
              <div className="overflow-hidden rounded-xl border border-border/70 bg-muted/50">
                {certPdf ? (
                  <iframe
                    src={`${selected.image_url}#toolbar=0&navpanes=0&view=FitH`}
                    title={`${selected.title} — ${t('certifications.viewCertificate')}`}
                    className="h-[46vh] min-h-72 w-full bg-background"
                  />
                ) : (
                  <img
                    src={selected.image_url}
                    alt={`${selected.title} certificate`}
                    className="mx-auto max-h-[46vh] w-full object-contain"
                  />
                )}
              </div>
            ) : (
              <div className="flex h-36 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/30 text-muted-foreground">
                <Award className="size-7" aria-hidden="true" />
                <span className="text-xs font-medium uppercase tracking-[0.16em]">No certificate preview</span>
              </div>
            )}

            <dl className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border/70 bg-background px-4 py-3">
                <dt className="text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {t('certifications.issued')}
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-foreground">
                  {formatDate(selected.issue_date, locale, dateOptions)}
                </dd>
              </div>
              {selected.expiration_date ? (
                <div className="rounded-xl border border-border/70 bg-background px-4 py-3">
                  <dt className="text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {t('certifications.expires')}
                  </dt>
                  <dd className="mt-1.5 text-sm font-semibold text-foreground">
                    {formatDate(selected.expiration_date, locale, dateOptions)}
                  </dd>
                </div>
              ) : null}
              {selected.credential_id ? (
                <div className="rounded-xl border border-border/70 bg-background px-4 py-3 sm:col-span-2">
                  <dt className="text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {t('certifications.credentialId')}
                  </dt>
                  <dd className="mt-1.5 break-all font-mono text-sm text-foreground">{selected.credential_id}</dd>
                </div>
              ) : null}
            </dl>

            {selected.description ? (
              <RichText text={selected.description} className="text-[0.95rem]" />
            ) : null}

            {isSafeHttpUrl(selected.credential_url) || selected.image_url ? (
              <div className="flex flex-col-reverse gap-2 border-t border-border/70 pt-5 sm:flex-row sm:justify-end">
                {selected.image_url ? (
                  <Button asChild variant="secondary">
                    <a href={selected.image_url} target="_blank" rel="noopener noreferrer">
                      <FileText className="size-4" aria-hidden="true" />
                      {t('certifications.viewCertificate')}
                    </a>
                  </Button>
                ) : null}
                {isSafeHttpUrl(selected.credential_url) ? (
                  <Button asChild>
                    <a href={selected.credential_url} target="_blank" rel="noopener noreferrer">
                      <BadgeCheck className="size-4" aria-hidden="true" />
                      {t('certifications.verify')}
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  </Button>
                ) : null}
              </div>
            ) : null}
          </DialogContent>
        ) : null}
      </Dialog>
    </SectionShell>
  )
}
