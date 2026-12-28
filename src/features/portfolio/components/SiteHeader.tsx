import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowUpRight, Languages, Menu, Moon, Sun } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { useTheme } from '@/features/theme/ThemeProvider'
import { cn } from '@/lib/utils'
import { Button, buttonVariants } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { BrandMark } from '@/components/shared/States'
import { filterNavigation, isNavigationActive } from '../sections'
import { AccentMenu, AccentPicker } from './AccentSwitcher'
import { DownloadCvButton } from './DownloadCvButton'
import { NavTarget } from './NavTarget'
import type { NavigationItem, PortfolioData, Profile, SiteSettings } from '@/types/portfolio'

interface SiteHeaderProps {
  settings: SiteSettings | null
  profile: Profile | null
  navigation: NavigationItem[]
  /** Section ids available to navigation for the current visitor. */
  anchors: ReadonlySet<string>
  /** Full portfolio payload used to generate the live CV PDF. */
  data?: PortfolioData | null
  preview?: boolean
}

export function SiteHeader({
  settings,
  profile,
  navigation,
  anchors,
  data = null,
  preview = false,
}: SiteHeaderProps) {
  const { t, language, toggleLanguage } = useI18n()
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const [scrolled, setScrolled] = useState(() => typeof window !== 'undefined' && window.scrollY > 12)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const nav = filterNavigation(navigation, anchors)
  const hasContact = anchors.has('contact')
  const email = settings?.contact_email?.trim() || ''
  const contactHref = hasContact ? '/contact' : email ? `mailto:${email}` : null
  const showMenu = nav.length > 0 || Boolean(contactHref)
  const siteName = settings?.site_name?.trim() || profile?.full_name?.trim() || 'Portfolio'
  const themeLabel = theme === 'dark' ? t('nav.themeLight') : t('nav.themeDark')
  const homeHref = preview ? '/admin/preview' : '/'
  const active = (href: string) => isNavigationActive(href, location.pathname, preview)

  const brand = (
    <BrandMark
      name={siteName}
      logoUrl={settings?.site_logo_url}
      textClassName="max-w-[9.5rem] sm:max-w-[13rem]"
    />
  )

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 border-b backdrop-blur-xl transition-shadow duration-200',
        scrolled
          ? 'border-border/80 bg-background/90 shadow-[0_10px_30px_-24px_rgba(10,25,20,0.55)]'
          : 'border-transparent bg-background/80',
      )}
    >
      <div className="container-page flex h-[4.5rem] items-center justify-between gap-3">
        <Link
          to={homeHref}
          className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          aria-label={siteName}
        >
          {brand}
        </Link>

        {nav.length > 0 ? (
          <nav aria-label="Primary" className="hidden items-center gap-0.5 rounded-full border border-border/70 bg-card/60 p-1 lg:flex">
            {nav.map((item) => (
              <NavTarget
                key={item.id}
                href={item.href}
                preview={preview}
                active={active(item.href)}
                className="rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                activeClassName="bg-primary/10 text-primary-ink hover:bg-primary/10 hover:text-primary-ink"
              >
                {item.label}
              </NavTarget>
            ))}
          </nav>
        ) : null}

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={toggleLanguage}
            aria-label={t('nav.switchLanguage')}
            title={t('nav.switchLanguage')}
            className="h-9 gap-1.5 border-border/80 bg-card/70 px-2.5 shadow-none"
          >
            <Languages className="size-4" aria-hidden="true" />
            <span className="font-mono text-[0.68rem] font-semibold">{language === 'en' ? 'ने' : 'EN'}</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            onClick={toggleTheme}
            aria-label={themeLabel}
            title={themeLabel}
            className="size-9 border-border/80 bg-card/70 shadow-none hover:rotate-12"
          >
            {theme === 'dark' ? (
              <Sun className="size-4" aria-hidden="true" />
            ) : (
              <Moon className="size-4" aria-hidden="true" />
            )}
          </Button>
          <AccentMenu defaultColor={settings?.primary_color} />
          <DownloadCvButton
            data={data}
            preview={preview}
            label={t('nav.cvShort')}
            accessibleLabel={t('nav.downloadCv')}
            variant="secondary"
            size="sm"
            className="hidden h-9 gap-1.5 border-border/80 bg-card/70 px-2.5 shadow-none sm:inline-flex"
          />
          {contactHref ? (
            <NavTarget
              href={contactHref}
              preview={preview}
              className={cn(
                buttonVariants({ size: 'sm' }),
                'ml-1 hidden h-10 bg-solid px-5 text-solid-foreground shadow-none hover:bg-solid/90 sm:inline-flex',
              )}
            >
              {t('nav.letsTalk')}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </NavTarget>
          ) : null}
          {showMenu ? (
            <Button
              type="button"
              variant="secondary"
              size="icon"
              className="size-9 border-border/80 bg-card/70 shadow-none lg:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label={t('nav.openMenu')}
            >
              <Menu className="size-5" aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      </div>

      <Sheet open={showMenu && menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="right" className="flex flex-col gap-0 p-0">
          <div className="border-b border-border px-6 pb-5 pt-6">
            <SheetTitle className="font-display text-xl font-bold tracking-tight">{siteName}</SheetTitle>
            <SheetDescription className="mt-1 text-xs text-muted-foreground">{t('nav.menu')}</SheetDescription>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-4">
            {nav.length > 0 ? (
              <nav aria-label="Mobile" className="grid gap-1">
                {nav.map((item) => (
                  <NavTarget
                    key={item.id}
                    href={item.href}
                    preview={preview}
                    active={active(item.href)}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between rounded-2xl px-3 py-3 font-display text-xl font-bold tracking-tight text-foreground transition-colors hover:bg-accent"
                    activeClassName="bg-primary/10 text-primary-ink"
                  >
                    {item.label}
                    <ArrowUpRight className="size-4 text-muted-foreground" aria-hidden="true" />
                  </NavTarget>
                ))}
              </nav>
            ) : null}
          </div>

          <div className="grid gap-3 border-t border-border p-6">
            {data?.profile ? (
              <DownloadCvButton data={data} preview={preview} size="lg" className="w-full" />
            ) : null}
            {contactHref ? (
              <NavTarget
                href={contactHref}
                preview={preview}
                onClick={() => setMenuOpen(false)}
                className={cn(
                  buttonVariants({ size: 'lg' }),
                  'w-full bg-solid text-solid-foreground shadow-none hover:bg-solid/90',
                )}
              >
                {t('nav.letsTalk')}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </NavTarget>
            ) : null}
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={toggleLanguage} className="h-10">
                <Languages className="size-4" aria-hidden="true" />
                {t('nav.switchLanguage')}
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={toggleTheme} className="h-10">
                {theme === 'dark' ? (
                  <Sun className="size-4" aria-hidden="true" />
                ) : (
                  <Moon className="size-4" aria-hidden="true" />
                )}
                {theme === 'dark' ? t('nav.themeLight') : t('nav.themeDark')}
              </Button>
            </div>
            <div className="border-t border-border pt-4">
              <AccentPicker defaultColor={settings?.primary_color} />
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  )
}
