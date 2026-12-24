import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Languages, Menu, Moon, Sun } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { useTheme } from '@/features/theme/ThemeProvider'
import { cn } from '@/lib/utils'
import { Button, buttonVariants } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { BrandMark } from '@/components/shared/States'
import { filterNavigation } from '../sections'
import { NavTarget } from './NavTarget'
import type { NavigationItem, Profile, SiteSettings } from '@/types/portfolio'

interface SiteHeaderProps {
  settings: SiteSettings | null
  profile: Profile | null
  navigation: NavigationItem[]
  /** Element ids that actually exist on the home page (for #anchor links). */
  anchors: ReadonlySet<string>
  /** True on the single-page portfolio where #anchors exist in the document. */
  onHome: boolean
}

export function SiteHeader({ settings, profile, navigation, anchors, onHome }: SiteHeaderProps) {
  const { t, language, toggleLanguage } = useI18n()
  const { theme, toggleTheme } = useTheme()
  const [scrolled, setScrolled] = useState(() => typeof window !== 'undefined' && window.scrollY > 12)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const nav = filterNavigation(navigation, anchors)
  const hasContact = anchors.has('contact')
  const showMenu = nav.length > 0 || hasContact
  const siteName = settings?.site_name?.trim() || profile?.full_name?.trim() || 'Portfolio'
  const themeLabel = theme === 'dark' ? t('nav.themeLight') : t('nav.themeDark')

  const brand = <BrandMark name={siteName} logoUrl={settings?.site_logo_url} textClassName="max-w-[11rem] sm:max-w-none" />

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 transition-all duration-300',
        scrolled
          ? 'border-b border-border/70 bg-background/80 shadow-[0_12px_40px_-30px_rgba(0,0,0,0.6)] backdrop-blur-xl'
          : 'border-b border-transparent bg-transparent',
      )}
    >
      <div className="container-page flex h-[4.5rem] items-center justify-between gap-3">
        {onHome ? (
          <a href="#home" className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60" aria-label={siteName}>
            {brand}
          </a>
        ) : (
          <Link to="/" className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60" aria-label={siteName}>
            {brand}
          </Link>
        )}

        {nav.length > 0 ? (
          <nav
            aria-label="Primary"
            className="hidden items-center gap-0.5 rounded-full border border-border/70 bg-card/45 p-1.5 backdrop-blur-xl lg:flex"
          >
            {nav.map((item) => (
              <NavTarget
                key={item.id}
                href={item.href}
                onHome={onHome}
                className="rounded-full px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/80 hover:text-foreground"
              >
                {item.label}
              </NavTarget>
            ))}
          </nav>
        ) : null}

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleLanguage}
            aria-label={t('nav.switchLanguage')}
            title={t('nav.switchLanguage')}
            className="h-9 gap-1.5 rounded-full px-2.5"
          >
            <Languages className="size-4" aria-hidden="true" />
            <span className="font-mono text-[0.7rem] font-semibold">{language === 'en' ? 'ने' : 'EN'}</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={themeLabel}
            title={themeLabel}
            className="size-9 rounded-full"
          >
            {theme === 'dark' ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
          </Button>
          {hasContact ? (
            <NavTarget
              href="#contact"
              onHome={onHome}
              className={cn(buttonVariants({ size: 'sm' }), 'ml-1 hidden h-10 px-5 sm:inline-flex')}
            >
              {t('nav.letsTalk')}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </NavTarget>
          ) : null}
          {showMenu ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 rounded-full lg:hidden"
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
          <div className="border-b border-border/70 px-6 pb-5 pt-6">
            <SheetTitle className="font-display text-xl font-semibold tracking-tight">{siteName}</SheetTitle>
            <SheetDescription className="mt-1 text-xs text-muted-foreground">{t('nav.menu')}</SheetDescription>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-4">
            {nav.length > 0 ? (
              <nav aria-label="Mobile" className="grid">
                {nav.map((item) => (
                  <NavTarget
                    key={item.id}
                    href={item.href}
                    onHome={onHome}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between border-b border-border/60 py-3.5 font-display text-2xl font-medium tracking-tight text-foreground transition-colors hover:text-primary-ink"
                  >
                    {item.label}
                    <ArrowUpRight className="size-4 text-muted-foreground" aria-hidden="true" />
                  </NavTarget>
                ))}
              </nav>
            ) : null}
          </div>

          <div className="grid gap-3 border-t border-border/70 p-6">
            {hasContact ? (
              <NavTarget
                href="#contact"
                onHome={onHome}
                onClick={() => setMenuOpen(false)}
                className={cn(buttonVariants({ size: 'lg' }), 'w-full')}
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
                {theme === 'dark' ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
                {theme === 'dark' ? t('nav.themeLight') : t('nav.themeDark')}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  )
}
