import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { cn } from '@/lib/utils'

/** Floating back-to-top button that appears after the visitor scrolls down. */
export function BackToTop() {
  const { t } = useI18n()
  const [visible, setVisible] = useState(() => typeof window !== 'undefined' && window.scrollY > 640)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 640)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <button
      type="button"
      aria-label={t('nav.backToTop')}
      title={t('nav.backToTop')}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className={cn(
        'fixed bottom-6 right-5 z-30 inline-flex size-11 items-center justify-center rounded-full border border-border bg-card/80 text-foreground shadow-lift backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/45 hover:text-primary-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
        visible ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0',
      )}
    >
      <ArrowUp className="size-4" aria-hidden="true" />
    </button>
  )
}
