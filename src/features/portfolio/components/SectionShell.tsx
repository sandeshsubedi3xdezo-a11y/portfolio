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
}

export function SectionShell({
  id,
  index,
  label,
  description,
  children,
  className,
  containerClassName,
}: SectionShellProps) {
  return (
    <section id={id} className={cn('section-pad relative scroll-mt-20', className)}>
      <div className={cn('container-page', containerClassName)}>
        <Reveal>
          <div className="mb-11 grid gap-5 md:mb-16 md:grid-cols-12 md:items-end md:gap-8">
            <div className="md:col-span-8">
              <div className="mb-5 flex items-center gap-3">
                <span className="font-mono text-xs font-medium tracking-[0.2em] text-primary-ink">
                  {String(index).padStart(2, '0')}
                </span>
                <span className="h-px w-10 bg-primary/45" aria-hidden="true" />
                <span className="h-1 w-1 rounded-full bg-primary/60" aria-hidden="true" />
              </div>
              <h2 className="font-display text-4xl font-semibold leading-[0.98] tracking-[-0.035em] sm:text-5xl lg:text-[3.8rem]">
                {label}
              </h2>
            </div>
            {description ? (
              <p className="max-w-md text-[0.95rem] leading-relaxed text-muted-foreground md:col-span-4 md:justify-self-end md:pb-1.5">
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
