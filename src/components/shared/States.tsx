import type { CSSProperties, ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, LoaderCircle, RefreshCw, type LucideIcon } from 'lucide-react'
import { cn, getInitials } from '@/lib/utils'
import { Button } from '@/components/ui/button'

export function Spinner({ className }: { className?: string }) {
  return <LoaderCircle aria-hidden="true" className={cn('size-4 animate-spin', className)} />
}

export function FullPageLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center" role="status" aria-live="polite">
      <div className="flex size-11 items-center justify-center rounded-lg border border-border bg-card">
        <span className="font-display text-base font-bold text-primary-ink">P</span>
      </div>
      <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-muted-foreground">
        <Spinner />
        <span>{label}</span>
      </div>
    </div>
  )
}

export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel = 'Try again',
  className,
}: {
  title: string
  description: string
  onRetry?: () => void
  retryLabel?: string
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn(
        'mx-auto flex max-w-md flex-col items-center rounded-xl border border-border bg-card px-6 py-10 text-center',
        className,
      )}
    >
      <div className="mb-4 flex size-10 items-center justify-center rounded-lg border border-destructive/25 bg-destructive/5 text-destructive">
        <AlertTriangle className="size-4" />
      </div>
      <h2 className="font-display text-xl font-bold tracking-[-0.02em]">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
      {onRetry ? (
        <Button variant="secondary" className="mt-6" onClick={onRetry}>
          <RefreshCw className="size-4" />
          {retryLabel}
        </Button>
      ) : null}
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/60 px-6 py-12 text-center',
        className,
      )}
    >
      <div className="mb-4 flex size-10 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
        <Icon className="size-4" />
      </div>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function BrandMark({
  name,
  logoUrl,
  className,
  markClassName,
  textClassName,
}: {
  name: string
  logoUrl?: string | null
  className?: string
  markClassName?: string
  textClassName?: string
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showLogo = Boolean(logoUrl && failedUrl !== logoUrl)

  return (
    <span className={cn('inline-flex min-w-0 items-center gap-2.5', className)}>
      {showLogo ? (
        <img
          src={logoUrl ?? undefined}
          alt=""
          className={cn('h-8 w-auto max-w-[9rem] object-contain', markClassName)}
          onError={() => setFailedUrl(logoUrl ?? null)}
          loading="lazy"
          decoding="async"
        />
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-md border border-primary bg-primary font-display text-[0.66rem] font-bold tracking-[0.02em] text-primary-foreground',
            markClassName,
          )}
        >
          {getInitials(name)}
        </span>
      )}
      <span className={cn('truncate font-display text-[1rem] font-bold tracking-[-0.02em]', textClassName)}>
        {name}
      </span>
    </span>
  )
}

const Reveal = ({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode
  className?: string
  delay?: number
}) => {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState<boolean>(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    if (visible) return
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry?.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [visible])

  return (
    <div
      ref={ref}
      className={cn('reveal', visible && 'is-visible', className)}
      style={{ '--reveal-delay': `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  )
}

export { Reveal }
