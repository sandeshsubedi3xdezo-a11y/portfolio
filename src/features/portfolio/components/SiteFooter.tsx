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
  /** Element ids that actually exist on the home page (for #anchor links). */
  anchors: ReadonlySet<string>
  socials: SocialLink[]
  onHome: boolean
}

export function SiteFooter({ settings, profile, navigation, anchors, socials, onHome }: SiteFooterProps) {
  const { t } = useI18n()
  const year = new Date().getFullYear()
  const siteName = settings?.site_name?.trim() || profile?.full_name?.trim() || 'Portfolio'
  const nav = filterNavigation(navigation, anchors)
  const visibleSocials = socials.filter((item) => item.is_visible)
  const heading = settings?.footer_heading?.trim() || profile?.professional_title?.trim() || t('section.fallback')
  const description = settings?.footer_description?.trim() || ''
  const email = settings?.contact_email?.trim() || ''

  return (
    <footer className="relative overflow-hidden bg-[#090d0a] text-[#f3f0e7]">
      <div aria-hidden="true" className="dot-pattern pointer-events-none absolute inset-0 opacity-[0.06]" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-48 left-1/2 h-[26rem] w-[48rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,color-mix(in_oklab,var(--primary)_55%,transparent),transparent_70%)] opacity-60 blur-3xl"
      />

      <div className="container-page relative">
        <div className="grid gap-10 border-b border-white/10 py-14 md:grid-cols-12 md:gap-8 lg:py-16">
          <div className="md:col-span-5">
            <Link
              to="/"
              className="inline-flex rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
              aria-label={siteName}
            >
              <BrandMark name={siteName} logoUrl={settings?.site_logo_url} textClassName="text-[#f3f0e7]" />
            </Link>
            <p className="mt-5 max-w-sm font-display text-2xl font-medium leading-snug tracking-[-0.02em] text-[#f3f0e7]">
              {heading}
            </p>
            {description ? (
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#f3f0e7]/55">{description}</p>
            ) : null}
            {email ? (
              <a
                href={`mailto:${email}`}
                className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#f3f0e7]/80 transition-colors hover:text-white"
              >
                <Mail className="size-4 text-[#f0b35c]" aria-hidden="true" />
                {email}
              </a>
            ) : null}
          </div>

          {nav.length > 0 ? (
            <div className="md:col-span-3 md:col-start-7">
              <p className="font-mono text-[0.66rem] font-semibold uppercase tracking-[0.2em] text-[#f3f0e7]/40">
                {t('footer.explore')}
              </p>
              <ul className="mt-4 grid gap-2.5">
                {nav.map((item) => (
                  <li key={item.id}>
                    <NavTarget
                      href={item.href}
                      onHome={onHome}
                      className="text-sm text-[#f3f0e7]/65 transition-colors hover:text-white"
                    >
                      {item.label}
                    </NavTarget>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="md:col-span-3">
            <p className="font-mono text-[0.66rem] font-semibold uppercase tracking-[0.2em] text-[#f3f0e7]/40">
              {t('footer.connect')}
            </p>
            {visibleSocials.length > 0 ? (
              <SocialLinks links={socials} inverted size="sm" className="mt-4" />
            ) : (
              <p className="mt-4 text-sm text-[#f3f0e7]/45">{t('contact.socials')}</p>
            )}
            {email ? (
              <p className="mt-4 text-xs leading-relaxed text-[#f3f0e7]/45">
                {t('contact.email')} · {email}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-4 py-6 text-xs text-[#f3f0e7]/45 sm:flex-row sm:items-center sm:justify-between">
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
