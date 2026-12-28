import type { ReactNode } from 'react'
import { SiteHeader } from './SiteHeader'
import { SiteFooter } from './SiteFooter'
import { BackToTop } from './BackToTop'
import type { NavigationItem, PortfolioData, Profile, SiteSettings, SocialLink } from '@/types/portfolio'

interface PortfolioShellProps {
  settings: SiteSettings | null
  profile: Profile | null
  navigation: NavigationItem[]
  anchors: ReadonlySet<string>
  socials: SocialLink[]
  /** Complete portfolio payload for the header CV download. */
  data?: PortfolioData | null
  preview?: boolean
  children: ReactNode
}

/** Shared chrome (skip link, header, footer, back-to-top) for every public page. */
export function PortfolioShell({
  settings,
  profile,
  navigation,
  anchors,
  socials,
  data = null,
  preview = false,
  children,
}: PortfolioShellProps) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-solid focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-solid-foreground"
      >
        Skip to content
      </a>

      <SiteHeader
        settings={settings}
        profile={profile}
        navigation={navigation}
        anchors={anchors}
        data={data}
        preview={preview}
      />

      <main id="main-content" className="flex-1">{children}</main>

      <SiteFooter
        settings={settings}
        profile={profile}
        navigation={navigation}
        anchors={anchors}
        socials={socials}
        preview={preview}
      />
      <BackToTop />
    </div>
  )
}
