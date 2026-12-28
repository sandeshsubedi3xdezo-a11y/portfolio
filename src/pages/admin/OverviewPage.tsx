import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  Circle,
  Eye,
  FolderOpen,
  Image,
  Inbox,
  ListChecks,
  Mail,
  RefreshCw,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useAdminRows, useAdminStats, useVisitorStats } from '@/features/admin/api'
import { AdminErrorState, AdminPageHeader } from '@/features/admin/components/AdminUI'
import { getErrorMessage } from '@/lib/errors'
import { useSeo } from '@/hooks/useSeo'
import { formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import type { About, ContactMessage, Profile, ResumeRow, SiteSettings } from '@/types/portfolio'

interface StatCard {
  label: string
  value: number | string
  hint: string
  icon: LucideIcon
  to: string
  loading?: boolean
}

function StatTile({ card, loading }: { card: StatCard; loading: boolean }) {
  return (
    <Link
      to={card.to}
      className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 transition-colors duration-200 hover:border-primary/35"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary-ink">
          <card.icon className="size-5" aria-hidden="true" />
        </span>
        <ArrowUpRight
          className="size-4 text-muted-foreground/50 transition-colors group-hover:text-primary-ink"
          aria-hidden="true"
        />
      </div>
      <div className="mt-4">
        {loading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <p className="font-display text-3xl font-bold leading-none tracking-[-0.03em] text-foreground">
            {card.value}
          </p>
        )}
        <p className="mt-2 text-sm font-semibold text-foreground">{card.label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{card.hint}</p>
      </div>
    </Link>
  )
}

function ChecklistRow({
  done,
  label,
  description,
  to,
  loading,
}: {
  done: boolean
  label: string
  description: string
  to: string
  loading?: boolean
}) {
  return (
    <li className="flex items-center gap-3 border-b border-border py-3 last:border-0 last:pb-0">
      {loading ? (
        <Skeleton className="size-5 shrink-0 rounded-xl" />
      ) : done ? (
        <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden="true" />
      ) : (
        <Circle className="size-5 shrink-0 text-muted-foreground/45" aria-hidden="true" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <Link
        to={to}
        className="shrink-0 text-xs font-semibold text-primary-ink transition-colors hover:text-foreground"
      >
        {done ? 'Edit' : 'Set up'}
      </Link>
    </li>
  )
}

function RecentMessage({ message }: { message: ContactMessage }) {
  return (
    <li className="flex items-start gap-3 border-b border-border py-3.5 last:border-0 last:pb-0">
      <span
        className={`mt-1.5 size-2 shrink-0 rounded-xl ${message.is_read ? 'bg-border' : 'bg-primary'}`}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="truncate text-sm font-semibold text-foreground">{message.name}</p>
          {!message.is_read ? <Badge variant="warning">New</Badge> : null}
          {message.is_archived ? <Badge variant="secondary">Archived</Badge> : null}
        </div>
        <p className="mt-0.5 truncate text-xs font-medium text-muted-foreground">{message.subject}</p>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground/85">{message.message}</p>
      </div>
      <time className="shrink-0 font-mono text-[0.64rem] text-muted-foreground/70" dateTime={message.created_at}>
        {message.created_at ? formatDate(message.created_at, 'en-US', { month: 'short', day: 'numeric' }) : ''}
      </time>
    </li>
  )
}

export default function OverviewPage() {
  const statsQuery = useAdminStats()
  const visitorQuery = useVisitorStats(30)
  const profilesQuery = useAdminRows<Profile>('profiles')
  const aboutQuery = useAdminRows<About>('about')
  const settingsQuery = useAdminRows<SiteSettings>('site_settings')
  const resumesQuery = useAdminRows<ResumeRow>('resumes')

  useSeo({ title: 'Dashboard · Portfolio Studio', noindex: true })

  const stats = statsQuery.data
  const visitorStats = visitorQuery.data
  const profile = profilesQuery.data?.[0] ?? null
  const about = aboutQuery.data?.[0] ?? null
  const settings = settingsQuery.data?.[0] ?? null
  const activeResume = (resumesQuery.data ?? []).some((resume) => resume.is_active)
  const loading =
    statsQuery.isPending ||
    visitorQuery.isPending ||
    profilesQuery.isPending ||
    aboutQuery.isPending ||
    settingsQuery.isPending ||
    resumesQuery.isPending

  const cards: StatCard[] = [
    {
      label: 'Projects',
      value: stats?.projects ?? 0,
      hint: stats ? `${stats.publishedProjects} published · ${stats.projects - stats.publishedProjects} draft` : 'Case studies and side projects',
      icon: FolderOpen,
      to: '/admin/projects',
    },
    {
      label: 'Certifications',
      value: stats?.certifications ?? 0,
      hint: 'Credentials with previews and verification links',
      icon: BadgeCheck,
      to: '/admin/certifications',
    },
    {
      label: 'Experience entries',
      value: stats?.experiences ?? 0,
      hint: 'Roles on your professional timeline',
      icon: Briefcase,
      to: '/admin/experience',
    },
    {
      label: 'Gallery photos',
      value: stats?.galleryImages ?? 0,
      hint: 'Moments shown in the gallery page',
      icon: Image,
      to: '/admin/gallery',
    },
    {
      label: 'Skills',
      value: stats?.skills ?? 0,
      hint: 'Grouped into categories on the skills page',
      icon: Zap,
      to: '/admin/skills',
    },
    {
      label: 'Messages',
      value: stats?.messages ?? 0,
      hint: stats ? `${stats.unreadMessages} unread in your inbox` : 'Enquiries from the contact form',
      icon: Inbox,
      to: '/admin/inbox',
    },
    {
      label: 'Visitors',
      value: visitorQuery.isError ? '—' : (visitorStats?.total_views ?? 0),
      hint: visitorStats
        ? `${visitorStats.unique_visitors} unique · last 30 days · ${visitorStats.views_today} today`
        : 'Public page views and approximate regions',
      icon: Users,
      to: '/admin/visitors',
      loading: visitorQuery.isPending,
    },
  ]

  const refreshAll = () => {
    void statsQuery.refetch()
    void visitorQuery.refetch()
    void profilesQuery.refetch()
    void aboutQuery.refetch()
    void settingsQuery.refetch()
    void resumesQuery.refetch()
  }

  return (
    <div>
      <AdminPageHeader
        title="Overview"
        description="A quick pulse of your portfolio — what is live, what still needs attention, and the latest messages."
        actions={
          <>
            <Button type="button" variant="secondary" size="sm" onClick={refreshAll}>
              <RefreshCw className={`size-3.5 ${statsQuery.isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
              Refresh
            </Button>
            <Button asChild size="sm">
              <Link to="/admin/preview">
                <Eye className="size-4" aria-hidden="true" />
                Preview draft
              </Link>
            </Button>
          </>
        }
      />

      {statsQuery.isError ? (
        <div className="mb-6">
          <AdminErrorState
            title="Dashboard statistics could not be loaded"
            description={getErrorMessage(statsQuery.error)}
            onRetry={() => void statsQuery.refetch()}
          />
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <StatTile key={card.label} card={card} loading={card.loading ?? statsQuery.isPending} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-12">
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 xl:col-span-5">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight text-foreground">Launch checklist</h2>
              <p className="mt-1 text-sm text-muted-foreground">Everything a visitor needs before the site feels complete.</p>
            </div>
            <ListChecks className="size-5 shrink-0 text-primary-ink" aria-hidden="true" />
          </div>
          <ul>
            <ChecklistRow
              loading={profilesQuery.isPending}
              done={Boolean(profile?.is_published)}
              label="Hero profile published"
              description={profile ? `${profile.full_name || 'Unnamed profile'} · ${profile.professional_title || 'Add a title'}` : 'Create your profile in the Hero section.'}
              to="/admin/hero"
            />
            <ChecklistRow
              loading={aboutQuery.isPending}
              done={Boolean(about?.is_published)}
              label="About section published"
              description={about?.is_published ? 'Visitors can read your story and highlights.' : 'Write a bio and publish the About section.'}
              to="/admin/about"
            />
            <ChecklistRow
              loading={statsQuery.isPending}
              done={(stats?.publishedProjects ?? 0) > 0}
              label="At least one published project"
              description="Published case studies power the Selected Work section and detail pages."
              to="/admin/projects"
            />
            <ChecklistRow
              loading={resumesQuery.isPending}
              done={activeResume}
              label="Active résumé PDF"
              description="The active document powers the hero download and résumé section."
              to="/admin/resume"
            />
            <ChecklistRow
              loading={settingsQuery.isPending}
              done={Boolean(settings?.contact_email?.trim())}
              label="Contact email configured"
              description="Shown in Contact and the footer so visitors can reach you."
              to="/admin/settings"
            />
            <ChecklistRow
              loading={statsQuery.isPending}
              done={(stats?.unreadMessages ?? 0) === 0}
              label="Inbox is clear"
              description={stats?.unreadMessages ? `${stats.unreadMessages} unread message${stats.unreadMessages === 1 ? '' : 's'} waiting for a reply.` : 'No unread messages right now.'}
              to="/admin/inbox"
            />
          </ul>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 xl:col-span-7">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight text-foreground">Recent messages</h2>
              <p className="mt-1 text-sm text-muted-foreground">The five newest enquiries from the contact form.</p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/admin/inbox">
                Open inbox
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          {statsQuery.isError ? (
            <p className="rounded-xl border border-dashed border-border bg-muted/50 px-4 py-6 text-center text-sm text-muted-foreground">
              Messages are unavailable right now. Use refresh to try again.
            </p>
          ) : statsQuery.isPending ? (
            <div className="space-y-4">
              {[0, 1, 2].map((item) => (
                <div key={item} className="flex gap-3">
                  <Skeleton className="size-2 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-1/3" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : (stats?.recentMessages ?? []).length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/50 px-4 py-10 text-center">
              <Mail className="size-6 text-muted-foreground/60" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-foreground">No messages yet</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                When someone sends a note through your contact form, it will appear here and in the inbox.
              </p>
            </div>
          ) : (
            <ul>
              {(stats?.recentMessages ?? []).map((message) => (
                <RecentMessage key={message.id} message={message} />
              ))}
            </ul>
          )}
        </section>
      </div>

      {loading ? <span className="sr-only">Loading dashboard data…</span> : null}
    </div>
  )
}
