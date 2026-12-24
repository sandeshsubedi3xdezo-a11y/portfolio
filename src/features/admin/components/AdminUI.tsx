import { useId, type ReactNode } from 'react'
import { AlertTriangle, LoaderCircle, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DynamicIcon, ICON_OPTIONS } from '@/lib/icons'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'

/** Sentinel value for optional Radix Select fields (empty string is not allowed by Radix). */
export const NONE_VALUE = 'none'

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-[1.9rem] font-semibold leading-[1.05] tracking-[-0.03em] text-foreground sm:text-[2.35rem]">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
}: {
  label: string
  htmlFor?: string
  error?: string
  hint?: string
  required?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('grid min-w-0 gap-1.5', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={htmlFor} className="leading-snug">
          {label}
          {required ? (
            <span className="ml-0.5 text-destructive" aria-hidden="true">
              *
            </span>
          ) : null}
        </Label>
        {hint ? <span className="text-right text-[0.68rem] leading-snug text-muted-foreground">{hint}</span> : null}
      </div>
      {children}
      {error ? (
        <p role="alert" className="text-xs font-medium leading-snug text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function SwitchField({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  id?: string
  label: string
  description?: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
}) {
  const generatedId = useId()
  const switchId = id ?? generatedId
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-background/45 px-4 py-3">
      <div className="min-w-0">
        <Label htmlFor={switchId} className="cursor-pointer leading-snug">
          {label}
        </Label>
        {description ? (
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <Switch
        id={switchId}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className="mt-0.5 shrink-0"
      />
    </div>
  )
}

export function FormActions({
  pending,
  submitLabel = 'Save changes',
  pendingLabel = 'Saving…',
  onCancel,
  cancelLabel = 'Cancel',
  note,
}: {
  pending: boolean
  submitLabel?: string
  pendingLabel?: string
  onCancel?: () => void
  cancelLabel?: string
  note?: ReactNode
}) {
  return (
    <div className="flex flex-col-reverse gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-xs leading-relaxed text-muted-foreground">{note}</div>
      <div className="flex shrink-0 items-center justify-end gap-2">
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>
            {cancelLabel}
          </Button>
        ) : null}
        <Button type="submit" disabled={pending} className="min-w-36">
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
          {pending ? pendingLabel : submitLabel}
        </Button>
      </div>
    </div>
  )
}

export function AdminCard({
  children,
  className,
  title,
  description,
  actions,
}: {
  children: ReactNode
  className?: string
  title?: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <section className={cn('rounded-2xl border border-border bg-card/75 p-5 shadow-soft backdrop-blur sm:p-6', className)}>
      {title || actions ? (
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            {title ? <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">{title}</h2> : null}
            {description ? (
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  )
}

export function AdminListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="grid gap-3" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-4 rounded-2xl border border-border bg-card/60 p-4">
          <Skeleton className="size-14 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/4" />
          </div>
          <Skeleton className="h-6 w-12 rounded-full" />
        </div>
      ))}
    </div>
  )
}

export function AdminErrorState({
  title = 'We could not load this data',
  description,
  onRetry,
}: {
  title?: string
  description?: string
  onRetry: () => void
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center rounded-2xl border border-destructive/25 bg-destructive/5 px-6 py-10 text-center"
    >
      <div className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <AlertTriangle className="size-5" aria-hidden="true" />
      </div>
      <p className="font-semibold text-foreground">{title}</p>
      {description ? (
        <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="mt-5"
        onClick={onRetry}
      >
        <RefreshCw className="size-3.5" aria-hidden="true" />
        Try again
      </Button>
    </div>
  )
}

/** Icon name input with a live glyph preview and a datalist of curated Lucide names. */
export function IconField({
  id,
  value,
  onChange,
  options = ICON_OPTIONS,
  placeholder = 'e.g. Code2, Sparkles, Figma',
}: {
  id?: string
  value: string
  onChange: (value: string) => void
  options?: readonly string[]
  placeholder?: string
}) {
  const listId = useId()
  const generatedId = useId()
  const inputId = id ?? generatedId
  const trimmed = value.trim()
  return (
    <div className="flex items-center gap-2">
      <span
        className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background/70 text-primary-ink"
        title={trimmed || 'No icon selected'}
      >
        <DynamicIcon name={trimmed} className="size-5" />
      </span>
      <input
        id={inputId}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        list={listId}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        className="flex h-11 w-full min-w-0 rounded-xl border border-input bg-background/60 px-3.5 py-2 font-mono text-sm text-foreground shadow-xs outline-none transition-colors placeholder:font-sans placeholder:text-muted-foreground hover:border-input focus-visible:border-primary-ink/60 focus-visible:ring-2 focus-visible:ring-ring/25 aria-invalid:border-destructive"
      />
      <datalist id={listId}>
        {options.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </div>
  )
}

/** Small visual status pill used inside admin lists. */
export function StatusPill({ published, labels }: { published: boolean; labels?: [string, string] }) {
  const [yes, no] = labels ?? ['Published', 'Draft']
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.64rem] font-semibold uppercase tracking-[0.12em]',
        published
          ? 'border-success/25 bg-success/10 text-success'
          : 'border-warning/30 bg-warning/10 text-warning',
      )}
    >
      <span className={cn('size-1.5 rounded-full', published ? 'bg-success' : 'bg-warning')} aria-hidden="true" />
      {published ? yes : no}
    </span>
  )
}
