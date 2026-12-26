import { Link } from 'react-router-dom'
import { ArrowUp, Lock, Mail } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { BrandMark } from '@/components/shared/States'
import { filterNavigation } from '../sections'
import { NavTarget } from './NavTarget'
import { SocialLinks } from './SocialLinks'
import type { NavigationItem, Profile, SiteSettings, SocialLink } from '@/types/portfolio'

interface SiteFooterProps {
  settings: SiteSettings | null
  profile: Profile | null
  navigation: NavigationItem[]
  /** Section ids available to navigation for the current visitor. */
  anchors: ReadonlySet<string>
  socials: SocialLink[]
  preview?: boolean
}

export function SiteFooter({
  settings,
  profile,
  navigation,
  anchors,
  socials,
  preview = false,
}: SiteFooterProps) {
  const { t } = useI18n()
  const year = new Date().getFullYear()
  const siteName = settings?.site_name?.trim() || profile?.full_name?.trim() || 'Portfolio'
  const nav = filterNavigation(navigation, anchors)
  const visibleSocials = socials.filter((item) => item.is_visible)
  const heading = settings?.footer_heading?.trim() || profile?.professional_title?.trim() || t('section.fallback')
  const description = settings?.footer_description?.trim() || ''
  const email = settings?.contact_email?.trim() || ''
  const homeHref = preview ? '/admin/preview' : '/'

  return (
    <footer className="relative mt-4 overflow-hidden rounded-t-[2.25rem] bg-surface-ink text-surface-ink-foreground sm:mt-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-primary/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-16 size-72 rounded-full bg-sun/10 blur-3xl"
      />

      <div className="container-page relative">
        <div className="grid gap-10 border-b border-white/10 py-14 md:grid-cols-12 md:gap-8 lg:py-16">
          <div className="md:col-span-5">
            <Link
              to={homeHref}
              className="inline-flex rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
              aria-label={siteName}
            >
              <BrandMark
                name={siteName}
                logoUrl={settings?.site_logo_url}
                textClassName="text-surface-ink-foreground"
                markClassName="rounded-xl border-surface-ink-foreground/30 bg-transparent text-surface-ink-foreground"
              />
            </Link>
            <p className="mt-5 max-w-sm font-display text-2xl font-bold leading-snug tracking-[-0.015em] text-surface-ink-foreground sm:text-[1.7rem]">
              {heading}
            </p>
            {description ? (
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-surface-ink-muted">{description}</p>
            ) : null}
            {email ? (
              <a
                href={`mailto:${email}`}
                className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-surface-ink-foreground/90 transition-colors hover:border-sun/60 hover:text-white"
              >
                <Mail className="size-4" aria-hidden="true" />
                {email}
              </a>
            ) : null}
          </div>

          {nav.length > 0 ? (
            <div className="md:col-span-3 md:col-start-7">
              <p className="font-mono text-[0.64rem] font-semibold uppercase tracking-[0.2em] text-sun">
                {t('footer.explore')}
              </p>
              <ul className="mt-4 grid gap-2.5">
                {nav.map((item) => (
                  <li key={item.id}>
                    <NavTarget
                      href={item.href}
                      preview={preview}
                      className="text-sm text-surface-ink-foreground/70 transition-colors hover:text-white"
                    >
                      {item.label}
                    </NavTarget>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="md:col-span-3">
            <p className="font-mono text-[0.64rem] font-semibold uppercase tracking-[0.2em] text-sun">
              {t('footer.connect')}
            </p>
            {visibleSocials.length > 0 ? (
              <SocialLinks links={socials} inverted size="sm" className="mt-4" />
            ) : (
              <p className="mt-4 text-sm text-surface-ink-muted">{t('contact.socials')}</p>
            )}
            {email ? (
              <p className="mt-4 break-all text-xs leading-relaxed text-surface-ink-muted">
                {t('contact.email')} · {email}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-4 py-6 text-xs text-surface-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {siteName}. {t('footer.rights')}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
            >
              <ArrowUp className="size-3.5" aria-hidden="true" />
              {t('nav.backToTop')}
            </button>
            <Link to="/admin" className="inline-flex items-center gap-1.5 transition-colors hover:text-white">
              <Lock className="size-3" aria-hidden="true" />
              {t('nav.admin')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
