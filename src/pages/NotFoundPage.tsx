import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, Languages, Moon, Sun } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { useTheme } from '@/features/theme/ThemeProvider'
import { useSeo } from '@/hooks/useSeo'
import { cn } from '@/lib/utils'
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
    <div className="relative flex min-h-[100svh] flex-col overflow-hidden bg-background text-foreground">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="grid-pattern absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_65%_55%_at_50%_40%,black,transparent)]" />
        <div className="absolute left-1/2 top-[-14rem] size-[38rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_center,color-mix(in_oklab,var(--primary)_30%,transparent),transparent_66%)] blur-3xl" />
        <div className="absolute bottom-[-12rem] left-[-8rem] size-[26rem] rounded-full bg-[radial-gradient(circle_at_center,rgba(240,179,92,0.14),transparent_66%)] blur-3xl" />
      </div>

      <header className="container-page flex h-20 items-center justify-between gap-3">
        <span className="font-display text-lg font-semibold tracking-tight">Portfolio</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={t('nav.switchLanguage')}
            title={t('nav.switchLanguage')}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Languages className="size-4" aria-hidden="true" />
            <span className="font-mono text-[0.7rem] font-semibold">{language === 'en' ? 'ने' : 'EN'}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={themeLabel}
            title={themeLabel}
            className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            {theme === 'dark' ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
          </button>
        </div>
      </header>

      <main className="container-page relative flex flex-1 items-center justify-center py-14">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.24em] text-primary-ink">
            {t('notFound.eyebrow')}
          </p>
          <div
            aria-hidden="true"
            className={cn(
              'text-gradient mt-3 select-none font-display text-[clamp(6.5rem,22vw,13rem)] font-semibold leading-[0.82] tracking-[-0.06em]',
            )}
          >
            404
          </div>
          <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.02] tracking-[-0.035em] sm:text-5xl">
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
              <Link to="/#contact">
                {t('notFound.contact')}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </main>

      <footer className="container-page relative pb-8 text-center text-xs text-muted-foreground">
        © {year} · {t('footer.rights')}
      </footer>
    </div>
  )
}
