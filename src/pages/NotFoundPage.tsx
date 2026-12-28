import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, Languages, Moon, Sun } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { useTheme } from '@/features/theme/ThemeProvider'
import { useSeo } from '@/hooks/useSeo'
import { Button } from '@/components/ui/button'

export default function NotFoundPage() {
  const { t, language, toggleLanguage } = useI18n()
  const { theme, toggleTheme } = useTheme()
  const year = new Date().getFullYear()
  const themeLabel = theme === 'dark' ? t('nav.themeLight') : t('nav.themeDark')

  useSeo({
    title: `${t('common.notFoundTitle')} · ${t('notFound.eyebrow')}`,
    description: t('notFound.body'),
    noindex: true,
  })

  return (
    <div className="flex min-h-[100svh] flex-col bg-background text-foreground">
      <header className="border-b border-border">
        <div className="container-page flex h-20 items-center justify-between gap-3">
          <span className="font-display text-xl font-normal tracking-tight">Portfolio</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={t('nav.switchLanguage')}
              title={t('nav.switchLanguage')}
              className="inline-flex h-9 items-center gap-1.5 px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <Languages className="size-4" aria-hidden="true" />
              <span className="font-mono text-[0.7rem] font-semibold">{language === 'en' ? 'ने' : 'EN'}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={themeLabel}
              title={themeLabel}
              className="inline-flex size-9 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
            >
              {theme === 'dark' ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <main className="relative flex flex-1 items-center py-14">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.24em] text-primary-ink">
              {t('notFound.eyebrow')}
            </p>
            <div
              aria-hidden="true"
              className="mt-4 select-none font-display text-[clamp(6rem,20vw,12rem)] font-normal leading-[0.85] tracking-[-0.03em] text-primary-ink"
            >
              404
            </div>
            <div className="mx-auto mt-7 h-px w-16 bg-border" aria-hidden="true" />
            <h1 className="mt-7 font-display text-4xl font-normal leading-[1.02] tracking-[-0.02em] sm:text-5xl">
              {t('notFound.title')}
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">
              {t('notFound.body')}
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link to="/">
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  {t('notFound.home')}
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link to="/contact">
                  {t('notFound.contact')}
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-border">
        <div className="container-page py-6 text-center text-xs text-muted-foreground">
          © {year} · {t('footer.rights')}
        </div>
      </footer>
    </div>
  )
}
