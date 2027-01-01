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
    <footer className="border-t border-border bg-surface-ink text-surface-ink-foreground">
      <div className="container-page">
        <div className="grid gap-10 py-14 md:grid-cols-12 md:gap-8 lg:py-20">
          <div className="md:col-span-6 lg:col-span-5">
            <Link
              to={homeHref}
              className="inline-flex rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              aria-label={siteName}
            >
              <BrandMark
                name={siteName}
                logoUrl={settings?.site_logo_url}
                textClassName="text-surface-ink-foreground"
                markClassName="rounded-lg border-surface-ink-foreground/30 bg-transparent text-surface-ink-foreground"
              />
            </Link>
            <p className="mt-6 max-w-md font-display text-[clamp(1.75rem,3.2vw,2.4rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-surface-ink-foreground">
              {heading}
            </p>
            {description ? (
              <p className="mt-4 max-w-md text-sm leading-[1.7] text-surface-ink-muted">{description}</p>
            ) : null}
            {email ? (
              <a
                href={`mailto:${email}`}
                className="mt-6 inline-flex items-center gap-2 rounded-lg border border-surface-ink-foreground/20 px-3.5 py-2 font-mono text-xs font-medium text-surface-ink-foreground transition-colors hover:border-surface-ink-foreground/50"
              >
                <Mail className="size-3.5" aria-hidden="true" />
                {email}
              </a>
            ) : null}
          </div>

          {nav.length > 0 ? (
            <div className="md:col-span-3 md:col-start-7 lg:col-span-3 lg:col-start-7">
              <p className="font-mono text-[0.64rem] font-semibold uppercase tracking-[0.18em] text-surface-ink-muted">
                {t('footer.explore')}
              </p>
              <ul className="mt-4 grid gap-2.5">
                {nav.map((item, index) => (
                  <li key={item.id} className="flex items-baseline gap-2.5">
                    <span className="font-mono text-[0.6rem] text-surface-ink-muted/70" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <NavTarget
                      href={item.href}
                      preview={preview}
                      className="text-sm text-surface-ink-foreground/80 transition-colors hover:text-surface-ink-foreground"
                    >
                      {item.label}
                    </NavTarget>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="md:col-span-3">
            <p className="font-mono text-[0.64rem] font-semibold uppercase tracking-[0.18em] text-surface-ink-muted">
              {t('footer.connect')}
            </p>
            {visibleSocials.length > 0 ? (
              <SocialLinks links={socials} inverted size="sm" className="mt-4" />
            ) : (
              <p className="mt-4 text-sm text-surface-ink-muted">{t('contact.socials')}</p>
            )}
            {email ? (
              <p className="mt-4 break-all font-mono text-[0.68rem] leading-relaxed text-surface-ink-muted">
                {t('contact.email')} · {email}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-surface-ink-foreground/15 py-6 font-mono text-[0.68rem] text-surface-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {siteName}. {t('footer.rights')}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 uppercase tracking-[0.12em] transition-colors hover:text-surface-ink-foreground"
            >
              <ArrowUp className="size-3.5" aria-hidden="true" />
              {t('nav.backToTop')}
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
