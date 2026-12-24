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
    <div className="relative flex min-h-[100svh] flex-col overflow-hidden bg-background text-foreground">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="grid-pattern absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_35%,black,transparent)]" />
        <div className="absolute left-1/2 top-[-14rem] size-[38rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_center,color-mix(in_oklab,var(--primary)_32%,transparent),transparent_66%)] blur-3xl" />
        <div className="absolute bottom-[-12rem] right-[-8rem] size-[28rem] rounded-full bg-[radial-gradient(circle_at_center,rgba(240,179,92,0.14),transparent_66%)] blur-3xl" />
      </div>

      <header className="container-page flex h-20 items-center justify-between gap-3">
        <BrandMark name={siteName} logoUrl={settings?.site_logo_url} />
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleLanguage}
            aria-label={t('nav.switchLanguage')}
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
        </div>
      </header>

      <main className="container-page relative flex flex-1 items-center justify-center py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3.5 py-1.5 font-mono text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-primary-ink backdrop-blur">
            <Sparkles className="size-3.5" aria-hidden="true" />
            {siteName}
          </span>
          <h1 className="mt-6 font-display text-[clamp(2.8rem,8vw,5.2rem)] font-semibold leading-[0.97] tracking-[-0.04em] text-foreground">
            {t('comingSoon.title')}
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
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
      </main>

      <footer className="container-page relative flex flex-col items-center justify-between gap-2 pb-8 text-xs text-muted-foreground sm:flex-row">
        <p>
          © {year} {siteName}
        </p>
        <Link to="/admin" className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
          <Lock className="size-3" aria-hidden="true" />
          {t('nav.admin')}
        </Link>
      </footer>
    </div>
  )
}
