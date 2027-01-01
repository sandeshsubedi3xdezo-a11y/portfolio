import { cn } from '@/lib/utils'

export type MockupKind = 'exchange' | 'flix' | 'ecommerce' | 'iphone' | 'cafe' | 'generic'

interface ProjectMockupProps {
  /** Project slug, category or title — used to pick the closest interface mockup. */
  hint?: string | null
  /** Optional explicit variant. */
  kind?: MockupKind
  className?: string
  /** Small decorative caption instead of the mockup name. */
  label?: string
}

/** Map a project slug/category/title to one of the built-in CSS interface mockups. */
export function mockupKindFor(...values: Array<string | null | undefined>): MockupKind {
  const text = values.filter(Boolean).join(' ').toLowerCase()
  if (/exchange|chat|messag|socket/.test(text)) return 'exchange'
  if (/flix|movie|film|cinema/.test(text)) return 'flix'
  if (/commerce|ecommerce|store|shop|order|payment/.test(text)) return 'ecommerce'
  if (/iphone|apple|repair|mobile|phone/.test(text)) return 'iphone'
  if (/cafe|coffee|restaurant|food/.test(text)) return 'cafe'
  return 'generic'
}

function WindowBar({ title, right }: { title: string; right?: string }) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-muted/50 px-2.5 py-1.5">
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="flex items-center gap-1" aria-hidden="true">
          <span className="size-1.5 rounded-[1px] border border-foreground/25" />
          <span className="size-1.5 rounded-[1px] border border-foreground/25" />
          <span className="size-1.5 rounded-[1px] border border-foreground/25" />
        </span>
        <span className="truncate font-mono text-[0.56rem] uppercase tracking-[0.1em] text-muted-foreground">{title}</span>
      </div>
      {right ? (
        <span className="hidden shrink-0 font-mono text-[0.54rem] uppercase tracking-[0.08em] text-muted-foreground sm:inline">
          {right}
        </span>
      ) : null}
    </div>
  )
}

function Bubble({ side, text }: { side: 'left' | 'right'; text: string }) {
  return (
    <span
      className={cn(
        'block max-w-[86%] truncate rounded-md border px-2 py-1 text-[0.58rem] leading-tight',
        side === 'right'
          ? 'self-end border-primary/25 bg-primary/10 text-primary-ink'
          : 'self-start border-border bg-background text-foreground/80',
      )}
    >
      {text}
    </span>
  )
}

function ExchangeMockup() {
  return (
    <>
      <WindowBar title="sandesh-exchange" right="live · 1 online" />
      <div className="grid min-h-0 flex-1 grid-cols-[2.35rem_1fr]">
        <div className="flex flex-col gap-1.5 border-r border-border bg-muted/30 p-1.5">
          {[0, 1, 2, 3].map((item) => (
            <span
              key={item}
              className={cn(
                'block aspect-square w-full rounded-md border',
                item === 0 ? 'border-foreground/25 bg-background' : 'border-border bg-muted',
              )}
            />
          ))}
        </div>
        <div className="flex min-w-0 flex-col gap-1 p-2">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-1">
            <span className="truncate text-[0.6rem] font-semibold text-foreground">Sandesh Exchange</span>
            <span className="inline-flex items-center gap-1 font-mono text-[0.5rem] uppercase tracking-[0.08em] text-muted-foreground">
              <span className="size-1 rounded-full bg-success" aria-hidden="true" />
              ws
            </span>
          </div>
          <div className="flex min-h-0 flex-1 flex-col justify-end gap-1">
            <Bubble side="left" text="Auth is wired up — testing reconnect." />
            <Bubble side="right" text="Joining the room now." />
            <Bubble side="left" text="Messages delivered in real time." />
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-1 rounded-md border border-border bg-background px-2 py-1">
            <span className="truncate text-[0.54rem] text-muted-foreground">Write a message…</span>
            <span className="block h-2.5 w-5 rounded-[2px] bg-primary" aria-hidden="true" />
          </div>
        </div>
      </div>
    </>
  )
}

function FlixMockup() {
  return (
    <>
      <WindowBar title="sandesh-flix" right="TMDB · trending" />
      <div className="flex min-h-0 flex-1 flex-col gap-2 p-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[0.62rem] font-semibold text-foreground">Trending this week</span>
          <span className="rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[0.5rem] uppercase tracking-[0.08em] text-muted-foreground">
            Search
          </span>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-3 gap-1.5">
          {['Dune', 'Arrival', 'Whiplash'].map((title, index) => (
            <div
              key={title}
              className={cn(
                'flex min-h-0 flex-col justify-between overflow-hidden rounded-md border bg-background p-1.5',
                index === 0 ? 'border-foreground/30' : 'border-border',
              )}
            >
              <span className="block h-10 w-full rounded-[3px] border border-border bg-muted sm:h-12" aria-hidden="true" />
              <span className="mt-1 truncate text-[0.54rem] font-semibold text-foreground">{title}</span>
              <span className="font-mono text-[0.48rem] text-muted-foreground">★ {index === 0 ? '8.4' : index === 1 ? '7.9' : '8.1'}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

function EcommerceMockup() {
  return (
    <>
      <WindowBar title="django-ecommerce / orders" right="khalti · verified" />
      <div className="grid min-h-0 flex-1 grid-cols-[4.5rem_1fr]">
        <div className="flex flex-col gap-1.5 border-r border-border bg-muted/30 p-2">
          <span className="font-mono text-[0.48rem] uppercase tracking-[0.08em] text-muted-foreground">Today</span>
          <span className="text-[0.78rem] font-semibold leading-none text-foreground">12</span>
          <span className="font-mono text-[0.48rem] text-muted-foreground">orders</span>
          <span className="mt-auto block rounded-md border border-primary/25 bg-primary/10 px-1.5 py-1 text-center font-mono text-[0.46rem] uppercase tracking-[0.06em] text-primary-ink">
            Paid
          </span>
        </div>
        <div className="flex min-w-0 flex-col justify-between gap-1 p-2">
          {[
            ['Mechanical keyboard', 'Paid'],
            ['USB-C dock', 'Shipped'],
            ['Laptop stand', 'Paid'],
          ].map(([name, status]) => (
            <div key={name} className="flex items-center justify-between gap-2 border-b border-border pb-1 last:border-b-0 last:pb-0">
              <span className="truncate text-[0.56rem] font-medium text-foreground">{name}</span>
              <span className="shrink-0 rounded-[3px] border border-border px-1 py-0.5 font-mono text-[0.46rem] uppercase tracking-[0.06em] text-muted-foreground">
                {status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

function IphoneMockup() {
  return (
    <>
      <WindowBar title="pokharaiphone.com.np" right="sales · repair" />
      <div className="flex min-h-0 flex-1 flex-col gap-2 p-2.5">
        <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-background p-2">
          <div className="min-w-0">
            <p className="truncate text-[0.62rem] font-semibold text-foreground">iPhone sales &amp; repair</p>
            <p className="truncate font-mono text-[0.48rem] uppercase tracking-[0.08em] text-muted-foreground">Pokhara · walk-ins welcome</p>
          </div>
          <span className="shrink-0 rounded-md bg-primary px-1.5 py-1 text-[0.48rem] font-semibold text-primary-foreground">
            Book repair
          </span>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-3 gap-1.5">
          {['iPhone 15', 'Screen fix', 'Battery'].map((label) => (
            <div key={label} className="flex flex-col justify-between rounded-md border border-border bg-background p-1.5">
              <span className="block h-7 rounded-[3px] border border-border bg-muted sm:h-9" aria-hidden="true" />
              <span className="mt-1 truncate text-[0.52rem] font-medium text-foreground">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

function CafeMockup() {
  return (
    <>
      <WindowBar title="pokhara cafe" right="menu · bookings" />
      <div className="grid min-h-0 flex-1 grid-cols-[1.15fr_1fr] gap-2 p-2.5">
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="font-mono text-[0.48rem] uppercase tracking-[0.1em] text-muted-foreground">Menu</span>
          {[
            ['Espresso', 'Rs 220'],
            ['Honey toast', 'Rs 380'],
            ['Nepali thali', 'Rs 520'],
          ].map(([item, price]) => (
            <div key={item} className="flex items-center justify-between gap-2 border-b border-border pb-1 last:border-b-0">
              <span className="truncate text-[0.56rem] font-medium text-foreground">{item}</span>
              <span className="shrink-0 font-mono text-[0.48rem] text-muted-foreground">{price}</span>
            </div>
          ))}
        </div>
        <div className="flex min-w-0 flex-col gap-1.5 rounded-md border border-border bg-background p-2">
          <span className="font-mono text-[0.48rem] uppercase tracking-[0.1em] text-muted-foreground">Book a table</span>
          <span className="block h-3.5 rounded-[3px] border border-border bg-muted/60" aria-hidden="true" />
          <span className="block h-3.5 rounded-[3px] border border-border bg-muted/60" aria-hidden="true" />
          <span className="mt-auto block h-4 rounded-[3px] bg-primary" aria-hidden="true" />
        </div>
      </div>
    </>
  )
}

function GenericMockup({ title }: { title: string }) {
  return (
    <>
      <WindowBar title={title} right="web app" />
      <div className="flex min-h-0 flex-1 flex-col gap-2 p-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[0.62rem] font-semibold text-foreground">{title}</span>
          <span className="block h-3.5 w-10 rounded-[3px] bg-primary/80" aria-hidden="true" />
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-2 gap-1.5">
          <span className="block rounded-md border border-border bg-background" aria-hidden="true" />
          <span className="flex flex-col justify-between rounded-md border border-border bg-background p-1.5" aria-hidden="true">
            <span className="block h-1.5 w-4/5 rounded-[2px] bg-muted" />
            <span className="block h-1.5 w-3/5 rounded-[2px] bg-muted" />
            <span className="block h-1.5 w-2/3 rounded-[2px] bg-muted" />
          </span>
        </div>
      </div>
    </>
  )
}

/**
 * A small, realistic interface composition built entirely with HTML/CSS so
 * project covers never depend on external screenshots or broken images.
 */
export function ProjectMockup({ hint, kind, className, label }: ProjectMockupProps) {
  const resolved = kind ?? mockupKindFor(hint, label)
  const title = label || hint || 'Project preview'

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none flex size-full flex-col overflow-hidden bg-card text-left select-none',
        className,
      )}
    >
      {resolved === 'exchange' ? <ExchangeMockup /> : null}
      {resolved === 'flix' ? <FlixMockup /> : null}
      {resolved === 'ecommerce' ? <EcommerceMockup /> : null}
      {resolved === 'iphone' ? <IphoneMockup /> : null}
      {resolved === 'cafe' ? <CafeMockup /> : null}
      {resolved === 'generic' ? <GenericMockup title={title} /> : null}
    </div>
  )
}
