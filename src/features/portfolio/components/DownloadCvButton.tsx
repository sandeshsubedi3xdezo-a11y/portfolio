import { useState } from 'react'
import { Download, LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'
import { useI18n } from '@/i18n/I18nProvider'
import { cn } from '@/lib/utils'
import { Button, type ButtonProps } from '@/components/ui/button'
import type { PortfolioData } from '@/types/portfolio'

interface DownloadCvButtonProps {
  data: PortfolioData | null | undefined
  preview?: boolean
  label?: string
  /** Full accessible name when the visible label is shortened (e.g. "CV"). */
  accessibleLabel?: string
  variant?: ButtonProps['variant']
  size?: ButtonProps['size']
  className?: string
  /** Hide the visible text label on small screens (keeps an accessible name). */
  compactLabel?: boolean
}

/**
 * Generates the CV PDF from the live portfolio payload in the browser, so it
 * reflects the latest published content on every download.
 */
export function DownloadCvButton({
  data,
  preview = false,
  label,
  accessibleLabel,
  variant = 'default',
  size = 'default',
  className,
  compactLabel = false,
}: DownloadCvButtonProps) {
  const { t } = useI18n()
  const [generating, setGenerating] = useState(false)
  const ready = Boolean(data?.profile)
  const text = label ?? t('nav.downloadCv')
  const accessible = accessibleLabel ?? text

  async function handleDownload() {
    if (!data?.profile || generating) return
    setGenerating(true)
    try {
      const { downloadCv } = await import('@/lib/cv')
      await downloadCv(data, { preview })
    } catch {
      toast.error(t('cv.error'))
    } finally {
      setGenerating(false)
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={cn(className)}
      onClick={() => void handleDownload()}
      disabled={!ready || generating}
      aria-label={generating ? t('resume.generating') : accessible}
      title={accessible}
    >
      {generating ? (
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <Download className="size-4" aria-hidden="true" />
      )}
      <span className={cn(compactLabel && 'hidden sm:inline')}>
        {generating ? t('resume.generating') : text}
      </span>
    </Button>
  )
}
