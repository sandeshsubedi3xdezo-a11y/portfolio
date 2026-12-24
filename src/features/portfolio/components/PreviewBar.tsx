import { Link } from 'react-router-dom'
import { Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** Floating bar shown on admin preview routes so it is always clear this is a draft view. */
export function PreviewBar() {
  return (
    <div className="fixed bottom-5 left-1/2 z-40 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl border border-border bg-popover/90 px-2.5 py-2 text-popover-foreground shadow-lift backdrop-blur-xl sm:rounded-full">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/15 px-2.5 py-1 text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-warning">
        <Eye className="size-3.5" aria-hidden="true" />
        Preview
      </span>
      <span className="hidden text-xs text-muted-foreground md:inline">
        Drafts and hidden sections are visible only to you.
      </span>
      <Button asChild size="sm" variant="secondary" className="h-8 px-3.5 text-xs">
        <Link to="/admin">Dashboard</Link>
      </Button>
      <Button asChild size="sm" variant="ghost" className="h-8 px-3.5 text-xs">
        <Link to="/">Exit preview</Link>
      </Button>
    </div>
  )
}
