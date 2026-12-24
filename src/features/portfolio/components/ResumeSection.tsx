import { Download, ExternalLink, FileText } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { formatBytes, formatDate } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Reveal } from '@/components/shared/States'
import { SectionShell } from './SectionShell'
import type { PortfolioResume } from '@/types/portfolio'

interface ResumeSectionProps {
  resume: PortfolioResume
  index: number
  label: string
  preview?: boolean
}

export function ResumeSection({ resume, index, label, preview = false }: ResumeSectionProps) {
  const { t, locale } = useI18n()
  const updated = formatDate(resume.updated_at ?? resume.created_at, locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

  return (
    <SectionShell id="resume" index={index} label={label} description={t('section.resume')}>
      <Reveal>
        <div className="relative overflow-hidden rounded-[2rem] border border-border bg-card/75 backdrop-blur sm:p-2">
          <div className="flex flex-col gap-7 rounded-[1.75rem] p-6 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-center gap-5">
              <div className="relative flex h-28 w-24 shrink-0 flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_30%_15%,color-mix(in_oklab,var(--primary)_58%,#101511),#0c110e_78%)] text-white shadow-lift">
                <div className="dot-pattern absolute inset-0 opacity-20" aria-hidden="true" />
                <FileText className="relative size-9" aria-hidden="true" />
                <span className="relative rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-[0.62rem] font-semibold tracking-[0.16em] backdrop-blur">
                  PDF
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-mono text-[0.68rem] font-medium uppercase tracking-[0.18em] text-primary-ink">
                    {t('resume.view')}
                  </p>
                  {preview && !resume.is_active ? <Badge variant="warning">Not active</Badge> : null}
                </div>
                <h3 className="mt-2 truncate font-display text-2xl font-semibold leading-tight tracking-[-0.02em] text-foreground">
                  {resume.file_name}
                </h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  PDF · {formatBytes(resume.file_size)}
                  {updated ? ` · ${t('resume.updated')} ${updated}` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row lg:shrink-0">
              <Button asChild variant="secondary" size="lg">
                <a href={resume.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="size-4" aria-hidden="true" />
                  {t('resume.view')}
                </a>
              </Button>
              <Button asChild size="lg">
                <a href={resume.download_url} download={resume.file_name}>
                  <Download className="size-4" aria-hidden="true" />
                  {t('resume.download')}
                </a>
              </Button>
            </div>
          </div>
        </div>
      </Reveal>
    </SectionShell>
  )
}
