import ProjectDetailPage from '@/pages/ProjectDetailPage'
import { PreviewBar } from '@/features/portfolio/components/PreviewBar'

/** Admin-only preview of a single project page, including drafts and screenshots. */
export default function AdminProjectPreviewPage() {
  return (
    <>
      <ProjectDetailPage preview />
      <PreviewBar />
    </>
  )
}
