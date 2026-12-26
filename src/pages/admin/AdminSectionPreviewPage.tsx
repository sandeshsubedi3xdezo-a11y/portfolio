import { Navigate, useParams } from 'react-router-dom'
import SectionPage from '@/pages/SectionPage'
import { PreviewBar } from '@/features/portfolio/components/PreviewBar'
import { isSectionPageKey } from '@/features/portfolio/sections'

/** Admin-only preview of one dedicated section page, including drafts and hidden rows. */
export default function AdminSectionPreviewPage() {
  const { section } = useParams<{ section: string }>()
  if (!section || !isSectionPageKey(section)) {
    return <Navigate to="/admin/preview" replace />
  }
  return (
    <>
      <SectionPage key={section} sectionKey={section} preview />
      <PreviewBar />
    </>
  )
}
