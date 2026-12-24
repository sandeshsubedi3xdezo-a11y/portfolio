import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      className={cn(
        'flex min-h-[104px] w-full resize-y rounded-xl border border-input bg-background/60 px-3.5 py-3 text-sm leading-relaxed text-foreground shadow-xs transition-colors placeholder:text-muted-foreground/70 hover:border-input focus-visible:border-primary-ink/60 focus-visible:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20',
        className,
      )}
      {...props}
    />
  )
}
