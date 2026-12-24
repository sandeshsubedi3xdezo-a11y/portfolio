import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { cn } from '@/lib/utils'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

export interface LightboxImage {
  id: string
  url: string
  title?: string
  caption?: string
}

interface LightboxProps {
  images: LightboxImage[]
  /** Index of the open image, or null when the lightbox is closed. */
  index: number | null
  onClose: () => void
  onIndexChange: (index: number) => void
}

function LightButton({
  label,
  onClick,
  children,
  className,
  disabled,
}: {
  label: string
  onClick: () => void
  children: ReactNode
  className?: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-md transition-all hover:border-white/40 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:pointer-events-none disabled:opacity-35',
        className,
      )}
    >
      {children}
    </button>
  )
}

function LightboxStage({
  image,
  index,
  count,
  onClose,
  onPrev,
  onNext,
}: {
  image: LightboxImage
  index: number
  count: number
  onClose: () => void
  onPrev: () => void
  onNext: () => void
}) {
  const { t } = useI18n()
  const [zoom, setZoom] = useState(1)
  const clampZoom = (value: number) => Math.min(4, Math.max(1, Math.round(value * 10) / 10))
  const hasMultiple = count > 1
  const alt = image.title || image.caption || 'Gallery image'

  return (
    <div className="relative flex size-full min-h-0 flex-col">
      <div
        className="absolute inset-0 flex items-center justify-center overflow-auto p-4 pb-36 pt-16 sm:p-12 sm:pb-32"
        onDoubleClick={() => setZoom((z) => (z > 1 ? 1 : 2))}
      >
        <img
          key={image.url}
          src={image.url}
          alt={alt}
          draggable={false}
          className="max-h-full max-w-full select-none rounded-lg object-contain shadow-[0_30px_120px_-20px_rgba(0,0,0,0.9)] transition-transform duration-200 ease-out"
          style={{ transform: `scale(${zoom})` }}
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-4 bg-gradient-to-b from-black/70 to-transparent p-4 sm:p-5">
        <span className="pointer-events-auto inline-flex items-center rounded-full border border-white/15 bg-black/40 px-3 py-1.5 font-mono text-xs text-white/85 backdrop-blur-md">
          {t('gallery.counter', { current: index + 1, total: count })}
        </span>
        <div className="pointer-events-auto">
          <LightButton label={t('gallery.close')} onClick={onClose}>
            <X className="size-5" aria-hidden="true" />
          </LightButton>
        </div>
      </div>

      {hasMultiple ? (
        <>
          <LightButton
            label={t('gallery.previous')}
            onClick={onPrev}
            className="absolute left-3 top-1/2 z-10 -translate-y-1/2 sm:left-5"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </LightButton>
          <LightButton
            label={t('gallery.next')}
            onClick={onNext}
            className="absolute right-3 top-1/2 z-10 -translate-y-1/2 sm:right-5"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </LightButton>
        </>
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-4 pt-16 sm:p-6 sm:pt-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="pointer-events-auto min-w-0 max-w-2xl">
            {image.title ? (
              <p className="font-display text-xl font-semibold leading-snug text-white sm:text-2xl">{image.title}</p>
            ) : null}
            {image.caption ? (
              <p className="mt-1 text-sm leading-relaxed text-white/70">{image.caption}</p>
            ) : null}
          </div>
          <div className="pointer-events-auto flex shrink-0 items-center gap-1 self-end rounded-full border border-white/15 bg-black/45 p-1.5 backdrop-blur-md">
            <LightButton
              label={t('gallery.zoomOut')}
              onClick={() => setZoom((z) => clampZoom(z - 0.5))}
              disabled={zoom <= 1}
              className="size-8 border-transparent bg-transparent"
            >
              <ZoomOut className="size-4" aria-hidden="true" />
            </LightButton>
            <span className="min-w-11 text-center font-mono text-[0.7rem] text-white/80">{Math.round(zoom * 100)}%</span>
            <LightButton
              label={t('gallery.zoomIn')}
              onClick={() => setZoom((z) => clampZoom(z + 0.5))}
              disabled={zoom >= 4}
              className="size-8 border-transparent bg-transparent"
            >
              <ZoomIn className="size-4" aria-hidden="true" />
            </LightButton>
            <LightButton
              label={t('gallery.resetZoom')}
              onClick={() => setZoom(1)}
              disabled={zoom === 1}
              className="size-8 border-transparent bg-transparent"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
            </LightButton>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Full-screen gallery lightbox with keyboard navigation (← → Esc), prev/next
 * controls, zoom buttons (and double-click), captions and a slide counter.
 */
export function Lightbox({ images, index, onClose, onIndexChange }: LightboxProps) {
  const count = images.length
  const active = index !== null && index >= 0 && index < count ? images[index] : null

  const go = useCallback(
    (delta: number) => {
      if (index === null || count === 0) return
      onIndexChange((index + delta + count) % count)
    },
    [count, index, onIndexChange],
  )

  useEffect(() => {
    if (!active) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        go(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        go(1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active, go])

  return (
    <Dialog
      open={active !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent
        showClose={false}
        className="inset-0 left-0 top-0 grid h-[100dvh] max-h-none w-screen max-w-none translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none border-0 bg-black/95 p-0 text-white shadow-none backdrop-blur-2xl"
      >
        <DialogTitle className="sr-only">{active?.title || active?.caption || 'Image preview'}</DialogTitle>
        <DialogDescription className="sr-only">{active?.caption || active?.title || 'Full screen image viewer'}</DialogDescription>
        {active ? (
          <LightboxStage
            key={active.id}
            image={active}
            index={index ?? 0}
            count={count}
            onClose={onClose}
            onPrev={() => go(-1)}
            onNext={() => go(1)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
