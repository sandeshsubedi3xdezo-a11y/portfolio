import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Reveal } from '@/components/shared/States'

interface SectionShellProps {
  id: string
  index: number
  label: string
  description?: string
  children: ReactNode
  className?: string
  containerClassName?: string
  /**
   * Dedicated section pages render their own hero header (with the page h1),
   * so the section body skips the repeated heading block.
   */
  bare?: boolean
}

export function SectionShell({
  id,
  index,
  label,
  description,
  children,
  className,
  containerClassName,
  bare = false,
}: SectionShellProps) {
  if (bare) {
    return (
      <section id={id} className={cn('relative scroll-mt-24 pb-16 pt-10 sm:pb-24 sm:pt-14', className)}>
        <div className={cn('container-page', containerClassName)}>{children}</div>
      </section>
    )
  }

  return (
    <section id={id} className={cn('section-pad relative scroll-mt-24 border-b border-border', className)}>
      <div className={cn('container-page', containerClassName)}>
        <Reveal>
          <div className="mb-12 grid gap-5 md:mb-16 md:grid-cols-12 md:items-end md:gap-8">
            <div className="md:col-span-7">
              <p className="eyebrow flex items-center gap-2">
                <span className="text-foreground">{String(index).padStart(2, '0')}</span>
                <span aria-hidden="true" className="h-px w-6 bg-border" />
                <span>Section</span>
              </p>
              <h2 className="mt-4 font-display text-[clamp(2.3rem,5vw,3.5rem)] font-extrabold leading-[1.02] tracking-[-0.03em]">
                {label}
              </h2>
            </div>
            {description ? (
              <p className="max-w-md text-[0.98rem] leading-[1.7] text-muted-foreground md:col-span-4 md:col-start-9 md:pb-1">
                {description}
              </p>
            ) : null}
          </div>
        </Reveal>
        {children}
      </div>
    </section>
  )
}
