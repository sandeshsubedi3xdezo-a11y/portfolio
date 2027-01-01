import { Link } from 'react-router-dom'
import { Eye } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** Floating bar shown on admin preview routes so it is always clear this is a draft view. */
export function PreviewBar() {
  return (
    <div className="fixed bottom-5 left-1/2 z-40 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-xl border border-border bg-popover/95 px-3 py-2 text-popover-foreground shadow-lift backdrop-blur-xl">
      <span className="inline-flex items-center gap-1.5 rounded-md bg-warning/10 px-2.5 py-1 font-mono text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-warning">
        <Eye className="size-3.5" aria-hidden="true" />
        Preview
      </span>
      <span className="hidden text-xs text-muted-foreground lg:inline">
        Drafts and hidden sections are visible only to you.
      </span>
      <Link
        to="/admin"
        className={cn(buttonVariants({ size: 'sm', variant: 'secondary' }), 'h-8 px-3.5 text-xs')}
      >
        Dashboard
      </Link>
      <Link to="/" className={cn(buttonVariants({ size: 'sm', variant: 'ghost' }), 'h-8 px-3.5 text-xs')}>
        Exit preview
      </Link>
    </div>
  )
}
