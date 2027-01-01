import { Languages, Mail, Moon, Sun } from 'lucide-react'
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
        <div className="container-page flex h-[4.25rem] items-center justify-between gap-3">
          <BrandMark name={siteName} logoUrl={settings?.site_logo_url} />
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={toggleLanguage}
              aria-label={t('nav.switchLanguage')}
              className="h-9 gap-1.5 border-border bg-card px-2.5 text-muted-foreground hover:border-foreground/25 hover:text-foreground"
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
              className="size-9 border-border bg-card px-0 text-muted-foreground hover:border-foreground/25 hover:text-foreground"
            >
              {theme === 'dark' ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center py-20 sm:py-28">
        <div className="container-page grid gap-12 lg:grid-cols-12 lg:items-end lg:gap-8">
          <div className="lg:col-span-8">
            <p className="eyebrow">{siteName}</p>
            <h1 className="mt-5 max-w-3xl font-display text-[clamp(2.7rem,7vw,5rem)] font-extrabold leading-[1.02] tracking-[-0.035em] text-foreground">
              {t('comingSoon.title')}
            </h1>
            <p className="mt-6 max-w-[56ch] text-[1.02rem] leading-[1.7] text-muted-foreground sm:text-[1.08rem]">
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
          <div className="lg:col-span-4">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-3 border-b border-border pb-3 font-mono text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                <span>Status</span>
                <span className="inline-flex items-center gap-1.5 text-foreground">
                  <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                  Draft
                </span>
              </div>
              <p className="mt-4 text-sm leading-[1.7] text-muted-foreground">
                {siteName} is being prepared. Contact details will be published here once the site is ready.
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-border">
        <div className="container-page flex flex-col items-start justify-between gap-2 py-6 font-mono text-[0.68rem] text-muted-foreground sm:flex-row sm:items-center">
          <p>
            © {year} {siteName}
          </p>
        </div>
      </footer>
    </div>
  )
}
