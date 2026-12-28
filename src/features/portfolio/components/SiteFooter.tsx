import { Link } from 'react-router-dom'
import { ArrowUp, Mail } from 'lucide-react'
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
    <footer className="relative overflow-hidden bg-surface-ink text-surface-ink-foreground">
      <div className="container-page relative">
        <div className="grid gap-10 border-b border-white/10 py-14 md:grid-cols-12 md:gap-8 lg:py-16">
          <div className="md:col-span-5">
            <Link
              to={homeHref}
              className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
              aria-label={siteName}
            >
              <BrandMark
                name={siteName}
                logoUrl={settings?.site_logo_url}
                textClassName="text-surface-ink-foreground"
                markClassName="rounded-lg border-surface-ink-foreground/25 bg-transparent text-surface-ink-foreground"
              />
            </Link>
            <p className="mt-6 max-w-sm font-display text-3xl font-normal leading-[1.1] tracking-[-0.01em] text-surface-ink-foreground sm:text-[2.1rem]">
              {heading}
            </p>
            {description ? (
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-surface-ink-muted">{description}</p>
            ) : null}
            {email ? (
              <a
                href={`mailto:${email}`}
                className="mt-6 inline-flex items-center gap-2 border-b border-white/25 pb-1 text-sm font-medium text-surface-ink-foreground/90 transition-colors hover:border-surface-ink-accent hover:text-white"
              >
                <Mail className="size-4" aria-hidden="true" />
                {email}
              </a>
            ) : null}
          </div>

          {nav.length > 0 ? (
            <div className="md:col-span-3 md:col-start-7">
              <p className="text-[0.66rem] font-semibold uppercase tracking-[0.18em] text-surface-ink-accent">
                {t('footer.explore')}
              </p>
              <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 md:grid-cols-1">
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
            <p className="text-[0.66rem] font-semibold uppercase tracking-[0.18em] text-surface-ink-accent">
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
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-1.5 self-start transition-colors hover:text-white sm:self-auto"
          >
            <ArrowUp className="size-3.5" aria-hidden="true" />
            {t('nav.backToTop')}
          </button>
        </div>
      </div>
    </footer>
  )
}
