import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BadgeCheck,
  BarChart3,
  Briefcase,
  Database,
  Eye,
  FileText,
  FolderOpen,
  GraduationCap,
  IdCard,
  Image,
  Inbox,
  LayoutDashboard,
  Link as LinkIcon,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Trophy,
  User,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/features/auth/AuthProvider'
import { useTheme } from '@/features/theme/ThemeProvider'
import { useUnreadCount } from './api'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { BrandMark } from '@/components/shared/States'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

interface NavGroup {
  title: string
  items: NavItem[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    title: 'Content',
    items: [
      { to: '/admin/hero', label: 'Hero', icon: IdCard },
      { to: '/admin/about', label: 'About', icon: User },
      { to: '/admin/skills', label: 'Skills', icon: Zap },
      { to: '/admin/experience', label: 'Experience', icon: Briefcase },
      { to: '/admin/education', label: 'Education', icon: GraduationCap },
      { to: '/admin/certifications', label: 'Certifications', icon: BadgeCheck },
      { to: '/admin/projects', label: 'Projects', icon: FolderOpen },
      { to: '/admin/gallery', label: 'Gallery', icon: Image },
      { to: '/admin/achievements', label: 'Achievements', icon: Trophy },
      { to: '/admin/resume', label: 'Résumé', icon: FileText },
      { to: '/admin/social-links', label: 'Social links', icon: LinkIcon },
    ],
  },
  {
    title: 'Site',
    items: [
      { to: '/admin/inbox', label: 'Inbox', icon: Inbox },
      { to: '/admin/visitors', label: 'Visitors', icon: BarChart3 },
      { to: '/admin/media', label: 'Media library', icon: Database },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
]

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const { user, signOut } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const { data: unread = 0 } = useUnreadCount()
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await signOut()
      navigate('/admin/login', { replace: true })
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-5 py-5">
        <Link
          to="/admin"
          onClick={onNavigate}
          className="min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <BrandMark
            name="Portfolio Studio"
            textClassName="text-surface-ink-foreground text-base"
            markClassName="size-8 border-surface-ink-foreground/30 bg-transparent text-xs text-surface-ink-foreground"
          />
          <span className="mt-1.5 flex items-center gap-1.5 font-mono text-[0.62rem] font-medium uppercase tracking-[0.18em] text-white/45">
            <ShieldCheck className="size-3" aria-hidden="true" />
            Admin dashboard
          </span>
        </Link>
      </div>

      <nav aria-label="Dashboard" className="min-h-0 flex-1 overflow-y-auto px-3 py-4 scrollbar-thin">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="mb-5 last:mb-0">
            <p className="px-3 pb-1.5 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-white/40">
              {group.title}
            </p>
            <ul className="grid gap-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-white/10 text-surface-ink-foreground shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]'
                          : 'text-white/65 hover:bg-white/5 hover:text-white',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <item.icon
                          className={cn(
                            'size-4 shrink-0 transition-colors',
                            isActive ? 'text-surface-ink-accent' : 'text-white/45 group-hover:text-white/75',
                          )}
                          aria-hidden="true"
                        />
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.to === '/admin/inbox' && unread > 0 ? (
                          <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-surface-ink-accent px-1.5 py-0.5 font-mono text-[0.62rem] font-bold text-surface-ink">
                            {unread > 99 ? '99+' : unread}
                          </span>
                        ) : null}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="mb-2 flex items-center gap-2 px-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/20 text-xs font-semibold text-white/85">
            {(user?.email ?? 'A').slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-white/85">{user?.email ?? 'Administrator'}</p>
            <p className="text-[0.62rem] text-white/45">Signed in</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-white/15 px-2 text-xs font-medium text-white/75 transition-colors hover:border-white/35 hover:bg-white/5 hover:text-white"
          >
            <Eye className="size-3.5" aria-hidden="true" />
            View site
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-white/15 px-2 text-xs font-medium text-white/75 transition-colors hover:border-white/35 hover:bg-white/5 hover:text-white"
          >
            {theme === 'dark' ? (
              <Sun className="size-3.5" aria-hidden="true" />
            ) : (
              <Moon className="size-3.5" aria-hidden="true" />
            )}
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          disabled={signingOut}
          className="mt-1.5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full px-2 text-xs font-medium text-white/60 transition-colors hover:bg-destructive/25 hover:text-white disabled:opacity-50"
        >
          <LogOut className="size-3.5" aria-hidden="true" />
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </div>
  )
}

function currentTitle(pathname: string): string {
  const items = NAV_GROUPS.flatMap((group) => group.items)
  const exact = items.find((item) => item.to === pathname)
  if (exact) return exact.label
  const nested = [...items]
    .filter((item) => item.to !== '/admin')
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => pathname.startsWith(`${item.to}/`))
  return nested?.label ?? 'Dashboard'
}

export default function AdminLayout() {
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const title = currentTitle(location.pathname)

  return (
    <div className="min-h-screen bg-background text-foreground lg:grid lg:grid-cols-[18rem_minmax(0,1fr)]">
      <aside className="admin-sidebar sticky top-0 hidden h-screen min-h-0 overflow-hidden border-r border-border lg:block">
        <SidebarBody />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="admin-sidebar w-[18.5rem] max-w-[86vw] border-0 p-0 text-surface-ink-foreground"
        >
          <SheetTitle className="sr-only">Dashboard navigation</SheetTitle>
          <SheetDescription className="sr-only">Move between dashboard sections</SheetDescription>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="absolute right-3 top-4 z-10 inline-flex size-8 items-center justify-center rounded-full text-white/65 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
          <SidebarBody onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-background">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 lg:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
              >
                <Menu className="size-5" aria-hidden="true" />
              </Button>
              <div className="min-w-0">
                <p className="font-mono text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Portfolio Studio
                </p>
                <p className="truncate text-sm font-semibold text-foreground">{title}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button asChild variant="secondary" size="sm">
                <Link to="/admin/preview">
                  <Eye className="size-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Preview draft</span>
                  <span className="sm:hidden">Preview</span>
                </Link>
              </Button>
              <Button asChild variant="ghost" size="sm" className="hidden md:inline-flex">
                <Link to="/" target="_blank" rel="noopener noreferrer">
                  View live site
                </Link>
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[90rem] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
