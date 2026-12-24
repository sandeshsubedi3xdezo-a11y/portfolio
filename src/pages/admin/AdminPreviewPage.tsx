import { PortfolioSite } from '@/features/portfolio/PortfolioSite'
import { PreviewBar } from '@/features/portfolio/components/PreviewBar'

/**
 * Admin-only live preview of the public site. Uses the authenticated preview
 * request so drafts, hidden rows and order changes are shown immediately.
 */
export default function AdminPreviewPage() {
  return (
    <>
      <PortfolioSite preview />
      <PreviewBar />
    </>
  )
}
