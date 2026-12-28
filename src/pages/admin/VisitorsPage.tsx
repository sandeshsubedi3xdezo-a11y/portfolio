import { useState } from 'react'
import {
  BarChart3,
  Eye,
  Globe,
  MousePointer2,
  RefreshCw,
  Trash2,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { useClearVisitorStats, useVisitorStats } from '@/features/admin/api'
import { AdminErrorState, AdminPageHeader } from '@/features/admin/components/AdminUI'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { useSeo } from '@/hooks/useSeo'
import { getErrorMessage } from '@/lib/errors'
import { cn, formatDate } from '@/lib/utils'
import {
  formatDeviceLabel,
  formatViewWindow,
  formatVisitorLocation,
} from '@/lib/visitors'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { VisitorDailyPoint, VisitorRecentRow } from '@/types/portfolio'

const RANGES = [7, 30, 90] as const
type RangeDays = (typeof RANGES)[number]

function formatDayLabel(day: string): string {
  const date = new Date(`${day}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return day
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(date)
}

function formatVisitTime(value: string): string {
  return formatDate(value, 'en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  hint,
  loading,
}: {
  icon: LucideIcon
  label: string
  value: number | string
  hint: string
  loading?: boolean
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <span className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary-ink">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="mt-4">
        {loading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <p className="font-display text-3xl font-bold leading-none tracking-[-0.03em] text-foreground">
            {value}
          </p>
        )}
        <p className="mt-2 text-sm font-semibold text-foreground">{label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{hint}</p>
      </div>
    </div>
  )
}

interface BreakdownRow {
  label: string
  views: number
  visitors?: number
  mono?: boolean
}

function BreakdownCard({
  title,
  description,
  rows,
  emptyLabel,
}: {
  title: string
  description: string
  rows: BreakdownRow[]
  emptyLabel: string
}) {
  const max = Math.max(1, ...rows.map((row) => row.views))
  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight text-foreground">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {rows.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed border-border bg-muted/40 px-4 py-8 text-center text-xs text-muted-foreground">
          {emptyLabel}
        </p>
      ) : (
        <ul className="mt-5 grid gap-4">
          {rows.map((row) => (
            <li key={row.label}>
              <div className="flex items-baseline justify-between gap-3">
                <span
                  className={cn(
                    'min-w-0 truncate text-sm font-medium text-foreground',
                    row.mono && 'font-mono text-xs',
                  )}
                  title={row.label}
                >
                  {row.label}
                </span>
                <span className="shrink-0 font-mono text-[0.66rem] text-muted-foreground">
                  {row.views.toLocaleString()} {row.views === 1 ? 'view' : 'views'}
                  {row.visitors !== undefined
                    ? ` · ${row.visitors.toLocaleString()} unique`
                    : ''}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary/80"
                  style={{ width: `${Math.max(4, (row.views / max) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function ViewsChart({ points }: { points: VisitorDailyPoint[] }) {
  if (points.length === 0) return null
  const max = Math.max(1, ...points.map((point) => point.views))
  const total = points.reduce((sum, point) => sum + point.views, 0)
  const first = points[0]
  const middle = points[Math.floor((points.length - 1) / 2)]
  const last = points[points.length - 1]

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-foreground">Daily views</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Hover or focus a bar to see that day&apos;s views and unique visitors.
          </p>
        </div>
        <p className="font-mono text-[0.66rem] uppercase tracking-[0.14em] text-muted-foreground">
          {total.toLocaleString()} {total === 1 ? 'view' : 'views'} in range
        </p>
      </div>

      <div
        className="mt-6 flex h-44 items-end gap-[2px]"
        role="img"
        aria-label={`Daily page views from ${formatDayLabel(first.day)} to ${formatDayLabel(last.day)}, ${total} views total`}
      >
        {points.map((point) => (
          <div
            key={point.day}
            title={`${formatDayLabel(point.day)} · ${point.views} ${point.views === 1 ? 'view' : 'views'} · ${point.visitors} unique`}
            className="group flex h-full min-w-0 flex-1 items-end"
          >
            <div
              className={cn(
                'w-full rounded-t-[3px] transition-colors',
                point.views > 0 ? 'bg-primary/80 group-hover:bg-primary' : 'bg-border/70',
              )}
              style={{
                height: point.views > 0 ? `${Math.max(4, (point.views / max) * 100)}%` : '2px',
              }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between font-mono text-[0.62rem] text-muted-foreground">
        <span>{formatDayLabel(first.day)}</span>
        <span>{formatDayLabel(middle.day)}</span>
        <span>{formatDayLabel(last.day)}</span>
      </div>
    </section>
  )
}

function RecentVisits({ rows }: { rows: VisitorRecentRow[] }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight text-foreground">Recent visits</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The latest 30 public page views in this range. No personal details are stored.
        </p>
      </div>
      {rows.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed border-border bg-muted/40 px-4 py-8 text-center text-xs text-muted-foreground">
          No visits to show yet.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[42rem] text-left text-xs">
            <thead>
              <tr className="border-b border-border font-mono text-[0.6rem] uppercase tracking-[0.14em] text-muted-foreground">
                <th className="py-2 pr-4 font-semibold">When</th>
                <th className="py-2 pr-4 font-semibold">Page</th>
                <th className="py-2 pr-4 font-semibold">Approx. region</th>
                <th className="py-2 pr-4 font-semibold">Device</th>
                <th className="py-2 font-semibold">Source</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-border/70 last:border-0">
                  <td className="whitespace-nowrap py-3 pr-4 font-mono text-[0.66rem] text-muted-foreground">
                    {formatVisitTime(row.viewed_at)}
                  </td>
                  <td className="py-3 pr-4">
                    <span className="font-mono text-[0.68rem] text-foreground">{row.path}</span>
                  </td>
                  <td className="py-3 pr-4 text-muted-foreground">
                    {formatVisitorLocation(row.country, row.timezone)}
                  </td>
                  <td className="whitespace-nowrap py-3 pr-4 text-muted-foreground">
                    {formatDeviceLabel(row.device)}
                    {row.browser ? ` · ${row.browser}` : ''}
                  </td>
                  <td className="py-3 text-muted-foreground">{row.referrer ?? 'Direct'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default function VisitorsPage() {
  const [days, setDays] = useState<RangeDays>(30)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const query = useVisitorStats(days)
  const clear = useClearVisitorStats()
  useSeo({ title: 'Visitors · Portfolio Studio', noindex: true })

  const stats = query.data
  const windowLabel = formatViewWindow(days)

  const topPages: BreakdownRow[] = (stats?.top_pages ?? []).map((row) => ({
    label: row.path,
    views: row.views,
    visitors: row.visitors,
    mono: true,
  }))
  const topReferrers: BreakdownRow[] = (stats?.top_referrers ?? []).map((row) => ({
    label: row.source,
    views: row.views,
    visitors: row.visitors,
  }))
  const locations: BreakdownRow[] = (stats?.locations ?? []).map((row) => ({
    label: formatVisitorLocation(row.country, row.timezone),
    views: row.views,
    visitors: row.visitors,
  }))
  const devices: BreakdownRow[] = (stats?.devices ?? []).map((row) => ({
    label: formatDeviceLabel(row.device),
    views: row.views,
    visitors: row.visitors,
  }))
  const browsers: BreakdownRow[] = (stats?.browsers ?? []).map((row) => ({
    label: row.browser,
    views: row.views,
  }))

  return (
    <div>
      <AdminPageHeader
        title="Visitors"
        description="Privacy-friendly page views with approximate region — no location permission prompt, no raw IP addresses stored."
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void query.refetch()}
              disabled={query.isFetching}
            >
              <RefreshCw
                className={`size-3.5 ${query.isFetching ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setConfirmOpen(true)}
              disabled={clear.isPending || !stats || stats.all_time_views === 0}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Clear analytics
            </Button>
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1">
          {RANGES.map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => setDays(range)}
              aria-pressed={days === range}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                days === range
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground',
              )}
            >
              {range} days
            </button>
          ))}
        </div>
        {stats ? (
          <p className="font-mono text-[0.64rem] uppercase tracking-[0.14em] text-muted-foreground">
            {stats.range_start} → {stats.range_end} · UTC
          </p>
        ) : null}
      </div>

      {query.isError ? (
        <AdminErrorState
          title="Visitor statistics could not be loaded"
          description={getErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : query.isPending || !stats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="rounded-2xl border border-border bg-card p-5">
              <Skeleton className="size-10 rounded-xl" />
              <Skeleton className="mt-4 h-8 w-20" />
              <Skeleton className="mt-3 h-4 w-28" />
            </div>
          ))}
          <div className="sm:col-span-2 xl:col-span-4">
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              icon={Eye}
              label="Page views"
              value={stats.total_views.toLocaleString()}
              hint={`Public pages · ${windowLabel}`}
            />
            <SummaryCard
              icon={Users}
              label="Unique visitors"
              value={stats.unique_visitors.toLocaleString()}
              hint={`Approximate · ${windowLabel}`}
            />
            <SummaryCard
              icon={BarChart3}
              label="Views today"
              value={stats.views_today.toLocaleString()}
              hint={`${stats.unique_today.toLocaleString()} unique visitor${stats.unique_today === 1 ? '' : 's'} today`}
            />
            <SummaryCard
              icon={MousePointer2}
              label="All-time views"
              value={stats.all_time_views.toLocaleString()}
              hint="Since page-view tracking started"
            />
          </div>

          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-border bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
            <Globe className="mt-0.5 size-4 shrink-0 text-primary-ink" aria-hidden="true" />
            <p>
              <span className="font-semibold text-foreground">How this works.</span> No browser
              location permission is ever requested. Approximate region comes from the visitor&apos;s
              timezone and the edge country header when available. Raw IP addresses and user agents
              are never stored, and admin, preview and bot traffic is excluded. Local development
              visits are not recorded.
            </p>
          </div>

          {stats.total_views === 0 ? (
            <section className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary-ink">
                <BarChart3 className="size-6" aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-foreground">
                No visits recorded {windowLabel}
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                Open your live public site in a browser and page views will appear here shortly.
                Analytics are only collected on the deployed site, never on localhost or inside the
                admin dashboard.
              </p>
            </section>
          ) : (
            <>
              <div className="mt-5">
                <ViewsChart points={stats.daily_views} />
              </div>

              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                <BreakdownCard
                  title="Top pages"
                  description="Which public sections visitors open most."
                  rows={topPages}
                  emptyLabel="No page views in this range."
                />
                <BreakdownCard
                  title="Traffic sources"
                  description="Where visitors came from before landing on the site."
                  rows={topReferrers}
                  emptyLabel="No referrer data in this range."
                />
                <BreakdownCard
                  title="Approximate regions"
                  description="Derived from timezone and edge country — never GPS."
                  rows={locations}
                  emptyLabel="No region data in this range."
                />
                <div className="grid gap-5 sm:grid-cols-2">
                  <BreakdownCard
                    title="Devices"
                    description="Desktop, tablet or mobile."
                    rows={devices}
                    emptyLabel="No device data."
                  />
                  <BreakdownCard
                    title="Browsers"
                    description="Browser family from the user agent."
                    rows={browsers}
                    emptyLabel="No browser data."
                  />
                </div>
              </div>

              <div className="mt-5">
                <RecentVisits rows={stats.recent} />
              </div>
            </>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Clear all analytics?"
        description="This permanently deletes every stored page view. Future visits will start counting again from zero."
        confirmLabel="Clear analytics"
        onConfirm={async () => {
          const removed = await clear.mutateAsync()
          toast.success(
            removed > 0
              ? `Cleared ${removed.toLocaleString()} page view${removed === 1 ? '' : 's'}`
              : 'Analytics are already empty',
          )
        }}
      />
    </div>
  )
}
