import { Check, Download, ExternalLink, FileText } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import type { TranslationKey } from '@/i18n/translations'
import { formatBytes, formatDate } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Reveal } from '@/components/shared/States'
import { DownloadCvButton } from './DownloadCvButton'
import { SectionShell } from './SectionShell'
import type { PortfolioData } from '@/types/portfolio'

interface ResumeSectionProps {
  data: PortfolioData
  index: number
  label: string
  preview?: boolean
  bare?: boolean
}

const INCLUDED_KEYS: TranslationKey[] = [
  'resume.itemProfile',
  'resume.itemExperience',
  'resume.itemEducation',
  'resume.itemCertifications',
  'resume.itemSkills',
  'resume.itemProjects',
  'resume.itemAchievements',
]

export function ResumeSection({ data, index, label, preview = false, bare = false }: ResumeSectionProps) {
  const { t, locale } = useI18n()
  const profile = data.profile
  const resume = data.resume
  if (!profile) return null

  const updated = resume
    ? formatDate(resume.updated_at ?? resume.created_at, locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : ''
  const showUploaded = Boolean(resume && (preview || resume.is_active))

  return (
    <SectionShell id="resume" index={index} label={label} description={t('section.resume')} bare={bare}>
      <Reveal>
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-9 lg:p-11">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="eyebrow">{t('home.resumeEyebrow')}</p>
              <h3 className="mt-4 max-w-xl font-display text-[clamp(2rem,4vw,2.9rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-foreground">
                {t('resume.generatedTitle')}
              </h3>
              <p className="mt-4 max-w-xl text-[0.97rem] leading-relaxed text-muted-foreground">
                {t('resume.generatedBody')}
              </p>

              <div className="mt-6">
                <p className="text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  {t('resume.includes')}
                </p>
                <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                  {INCLUDED_KEYS.map((key) => (
                    <li key={key} className="flex items-center gap-2.5 text-sm text-foreground/85">
                      <Check className="size-3.5 shrink-0 text-primary-ink" aria-hidden="true" />
                      {t(key)}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3">
                <DownloadCvButton
                  data={data}
                  preview={preview}
                  label={t('resume.downloadCv')}
                  size="lg"
                  className="h-12 px-6"
                />
                <p className="text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {t('resume.generatedNote')}
                </p>
              </div>
            </div>

            {/* Live paper preview */}
            <div className="lg:col-span-5">
              <div className="relative mx-auto w-full max-w-[19rem]">
                <div
                  aria-hidden="true"
                  className="absolute -bottom-3 -right-3 hidden h-full w-full rounded-lg border border-border bg-muted/60 sm:block"
                />
                <div className="relative aspect-[3/4] rounded-lg border border-border bg-background p-6 shadow-lift">
                  <p className="font-display text-[1.7rem] font-extrabold leading-none tracking-[-0.03em] text-foreground">
                    {profile.full_name}
                  </p>
                  {profile.professional_title ? (
                    <p className="mt-2 text-[0.58rem] font-semibold uppercase tracking-[0.15em] text-primary-ink">
                      {profile.professional_title}
                    </p>
                  ) : null}
                  <div className="mt-4 h-px w-full bg-border" />
                  <div className="mt-4 grid gap-3.5">
                    {[0, 1, 2].map((block) => (
                      <div key={block} className="grid gap-1.5">
                        <div className="h-1.5 w-16 rounded-sm bg-primary/70" />
                        <div className="h-1 w-full rounded-sm bg-muted-foreground/25" />
                        <div className="h-1 w-[88%] rounded-sm bg-muted-foreground/20" />
                        {block === 0 ? (
                          <div className="h-1 w-[72%] rounded-sm bg-muted-foreground/20" />
                        ) : null}
                      </div>
                    ))}
                  </div>
                  <span className="absolute bottom-5 right-5 rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    PDF
                  </span>
                </div>
              </div>
            </div>
          </div>

          {showUploaded && resume ? (
            <div className="mt-10 border-t border-border pt-7">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-primary-ink">
                    <FileText className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-primary-ink">
                        {t('resume.uploadedTitle')}
                      </p>
                      {preview && !resume.is_active ? <Badge variant="warning">Not active</Badge> : null}
                    </div>
                    <p className="mt-1 break-words font-display text-xl font-bold leading-tight text-foreground">
                      {resume.file_name}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      PDF · {formatBytes(resume.file_size)}
                      {updated ? ` · ${t('resume.updated')} ${updated}` : ''}
                    </p>
                    <p className="mt-2 max-w-xl text-xs leading-relaxed text-muted-foreground">
                      {t('resume.uploadedBody')}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                  <Button asChild size="sm">
                    <a href={resume.download_url} download={resume.file_name}>
                      <Download className="size-4" aria-hidden="true" />
                      {t('resume.download')}
                    </a>
                  </Button>
                  <Button asChild variant="secondary" size="sm">
                    <a href={resume.url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="size-4" aria-hidden="true" />
                      {t('resume.view')}
                    </a>
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </Reveal>
    </SectionShell>
  )
}
