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
        <div className="container-page flex h-[4.25rem] items-center justify-between gap-3">
          <span className="font-display text-[1rem] font-bold tracking-[-0.02em]">Portfolio</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={t('nav.switchLanguage')}
              title={t('nav.switchLanguage')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground"
            >
              <Languages className="size-4" aria-hidden="true" />
              <span className="font-mono text-[0.66rem] font-semibold">{language === 'en' ? 'ने' : 'EN'}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={themeLabel}
              title={themeLabel}
              className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground"
            >
              {theme === 'dark' ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center py-20">
        <div className="container-page grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-8">
          <div className="lg:col-span-7">
            <p className="eyebrow">{t('notFound.eyebrow')}</p>
            <h1 className="mt-5 max-w-2xl font-display text-[clamp(2.6rem,6vw,4.5rem)] font-extrabold leading-[1.02] tracking-[-0.035em]">
              {t('notFound.title')}
            </h1>
            <p className="mt-5 max-w-[56ch] text-[1.02rem] leading-[1.7] text-muted-foreground">
              {t('notFound.body')}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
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
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-border bg-card p-6 text-right">
              <div
                aria-hidden="true"
                className="select-none font-display text-[clamp(6rem,15vw,10rem)] font-extrabold leading-[0.82] tracking-[-0.05em] text-foreground/15"
              >
                404
              </div>
              <p className="mt-4 border-t border-border pt-4 font-mono text-[0.64rem] uppercase tracking-[0.14em] text-muted-foreground">
                Page not found
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-border">
        <div className="container-page py-6 font-mono text-[0.68rem] text-muted-foreground">
          © {year} · {t('footer.rights')}
        </div>
      </footer>
    </div>
  )
}
