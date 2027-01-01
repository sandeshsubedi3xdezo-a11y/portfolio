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

const controlButton =
  'h-9 rounded-lg border-border bg-card px-2.5 text-muted-foreground hover:border-foreground/25 hover:text-foreground'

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

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 border-b backdrop-blur-xl transition-colors duration-200',
        scrolled ? 'border-border bg-background/95' : 'border-transparent bg-background/85',
      )}
    >
      <div className="container-page flex h-[4.25rem] items-center justify-between gap-3">
        <Link
          to={homeHref}
          className="shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          aria-label={siteName}
        >
          <BrandMark
            name={siteName}
            logoUrl={settings?.site_logo_url}
            textClassName="max-w-[9rem] sm:max-w-[13rem]"
          />
        </Link>

        {nav.length > 0 ? (
          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {nav.map((item) => (
              <NavTarget
                key={item.id}
                href={item.href}
                preview={preview}
                active={active(item.href)}
                className="relative px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                activeClassName="text-foreground after:absolute after:inset-x-3 after:bottom-0 after:h-px after:bg-primary"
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
            className={cn(controlButton, 'gap-1.5')}
          >
            <Languages className="size-4" aria-hidden="true" />
            <span className="font-mono text-[0.66rem] font-semibold">{language === 'en' ? 'ने' : 'EN'}</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            onClick={toggleTheme}
            aria-label={themeLabel}
            title={themeLabel}
            className={cn(controlButton, 'size-9 px-0')}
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
            className={cn(controlButton, 'hidden gap-1.5 sm:inline-flex')}
          />
          {contactHref ? (
            <NavTarget
              href={contactHref}
              preview={preview}
              className={cn(
                buttonVariants({ size: 'sm' }),
                'ml-0.5 hidden h-9 px-4 sm:inline-flex',
              )}
            >
              {t('nav.letsTalk')}
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </NavTarget>
          ) : null}
          {showMenu ? (
            <Button
              type="button"
              variant="secondary"
              size="icon"
              className={cn(controlButton, 'size-9 px-0 lg:hidden')}
              onClick={() => setMenuOpen(true)}
              aria-label={t('nav.openMenu')}
            >
              <Menu className="size-4" aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      </div>

      <Sheet open={showMenu && menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="right" className="flex flex-col gap-0 p-0">
          <div className="border-b border-border px-6 pb-5 pt-6">
            <p className="eyebrow">Navigation</p>
            <SheetTitle className="mt-1.5 font-display text-xl font-bold tracking-[-0.025em]">{siteName}</SheetTitle>
            <SheetDescription className="mt-1 text-xs text-muted-foreground">{t('nav.menu')}</SheetDescription>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-4">
            {nav.length > 0 ? (
              <nav aria-label="Mobile" className="grid">
                {nav.map((item, index) => (
                  <NavTarget
                    key={item.id}
                    href={item.href}
                    preview={preview}
                    active={active(item.href)}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between border-b border-border py-3.5 text-lg font-semibold tracking-[-0.015em] text-foreground transition-colors hover:text-primary-ink"
                    activeClassName="text-primary-ink"
                  >
                    <span className="flex items-baseline gap-3">
                      <span className="font-mono text-[0.64rem] font-medium text-muted-foreground">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {item.label}
                    </span>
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
                className={cn(buttonVariants({ size: 'lg' }), 'w-full')}
              >
                {t('nav.letsTalk')}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </NavTarget>
            ) : null}
            <div className="grid gap-2">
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
