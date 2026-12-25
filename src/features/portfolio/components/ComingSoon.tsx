import { Link } from 'react-router-dom'
import { Languages, Lock, Mail, Moon, Sparkles, Sun } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { useTheme } from '@/features/theme/ThemeProvider'
import { Button } from '@/components/ui/button'
import { BrandMark } from '@/components/shared/States'
import type { SiteSettings } from '@/types/portfolio'

/** Shown on the public home page until the administrator publishes the hero profile. */
export function ComingSoon({ settings }: { settings: SiteSettings | null }) {
  const { t, language, toggleLanguage } = useI18n()
  const { theme, toggleTheme } = useTheme()
  const siteName = settings?.site_name?.trim() || 'Portfolio'
  const year = new Date().getFullYear()
  const email = settings?.contact_email?.trim() || ''
  const themeLabel = theme === 'dark' ? t('nav.themeLight') : t('nav.themeDark')

  return (
    <div className="flex min-h-[100svh] flex-col bg-background text-foreground">
      <header className="border-b border-border">
        <div className="container-page flex h-20 items-center justify-between gap-3">
          <BrandMark name={siteName} logoUrl={settings?.site_logo_url} />
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={toggleLanguage}
              aria-label={t('nav.switchLanguage')}
              className="h-9 gap-1.5 px-2.5"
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
              className="size-9"
            >
              {theme === 'dark' ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
            </Button>
          </div>
        </div>
      </header>

      <main className="relative flex flex-1 items-center py-16 sm:py-24">
        <div className="container-page">
          <div className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center gap-2.5 font-mono text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-primary-ink">
              <Sparkles className="size-3.5" aria-hidden="true" />
              {siteName}
            </p>
            <div className="mx-auto mt-5 h-px w-16 bg-primary/40" aria-hidden="true" />
            <h1 className="mt-7 font-display text-[clamp(2.7rem,7.5vw,5rem)] font-bold leading-[1.02] tracking-[-0.035em] text-foreground">
              {t('comingSoon.title')}
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {t('comingSoon.body')}
            </p>
            {email ? (
              <Button asChild size="lg" className="mt-8">
                <a href={`mailto:${email}`}>
                  <Mail className="size-4" aria-hidden="true" />
                  {t('comingSoon.contact')}
                </a>
              </Button>
            ) : null}
          </div>
        </div>
      </main>

      <footer className="border-t border-border">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-6 text-xs text-muted-foreground sm:flex-row">
          <p>
            © {year} {siteName}
          </p>
          <Link to="/admin" className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
            <Lock className="size-3" aria-hidden="true" />
            {t('nav.admin')}
          </Link>
        </div>
      </footer>
    </div>
  )
}
