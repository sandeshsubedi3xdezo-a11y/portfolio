import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { ErrorBoundary } from '@/components/shared/ErrorBoundary'
import { ConfigMissing } from '@/components/shared/ConfigMissing'
import { FullPageLoader } from '@/components/shared/States'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { RequireAdmin } from '@/features/auth/guards'
import { ThemeProvider, useTheme } from '@/features/theme/ThemeProvider'
import { I18nProvider } from '@/i18n/I18nProvider'
import { SECTION_PAGE_KEYS, SECTION_PAGE_ROUTES } from '@/features/portfolio/sections'
import { PageViewTracker } from '@/features/portfolio/PageViewTracker'
import { env } from '@/lib/env'

/* Public pages ------------------------------------------------------------- */
const HomePage = lazy(() => import('@/pages/HomePage'))
const SectionPage = lazy(() => import('@/pages/SectionPage'))
const ProjectDetailPage = lazy(() => import('@/pages/ProjectDetailPage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))

/* Admin pages -------------------------------------------------------------- */
const AdminLoginPage = lazy(() => import('@/pages/admin/AdminLoginPage'))
const AdminLayout = lazy(() => import('@/features/admin/AdminLayout'))
const AdminPreviewPage = lazy(() => import('@/pages/admin/AdminPreviewPage'))
const AdminSectionPreviewPage = lazy(() => import('@/pages/admin/AdminSectionPreviewPage'))
const AdminProjectPreviewPage = lazy(() => import('@/pages/admin/AdminProjectPreviewPage'))
const OverviewPage = lazy(() => import('@/pages/admin/OverviewPage'))
const HeroPage = lazy(() => import('@/pages/admin/HeroPage'))
const AboutPage = lazy(() => import('@/pages/admin/AboutPage'))
const SkillsPage = lazy(() => import('@/pages/admin/SkillsPage'))
const ExperiencePage = lazy(() => import('@/pages/admin/ExperiencePage'))
const EducationPage = lazy(() => import('@/pages/admin/EducationPage'))
const CertificationsPage = lazy(() => import('@/pages/admin/CertificationsPage'))
const ProjectsPage = lazy(() => import('@/pages/admin/ProjectsPage'))
const GalleryPage = lazy(() => import('@/pages/admin/GalleryPage'))
const AchievementsPage = lazy(() => import('@/pages/admin/AchievementsPage'))
const ResumePage = lazy(() => import('@/pages/admin/ResumePage'))
const SocialLinksPage = lazy(() => import('@/pages/admin/SocialLinksPage'))
const InboxPage = lazy(() => import('@/pages/admin/InboxPage'))
const MediaPage = lazy(() => import('@/pages/admin/MediaPage'))
const SettingsPage = lazy(() => import('@/pages/admin/SettingsPage'))
const VisitorsPage = lazy(() => import('@/pages/admin/VisitorsPage'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
})

function AppToaster() {
  const { theme } = useTheme()
  return (
    <Toaster
      theme={theme}
      position="top-right"
      richColors
      closeButton
      toastOptions={{
        style: { fontFamily: 'var(--font-sans)' },
      }}
    />
  )
}

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <FullPageLoader />
    </div>
  )
}

/** Resets scroll position on route changes (hash targets are handled by pages). */
function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) return
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [pathname, hash])
  return null
}

function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <ScrollManager />
      <Routes>
        <Route path="/" element={<HomePage />} />
        {SECTION_PAGE_KEYS.map((key) => (
          <Route key={key} path={SECTION_PAGE_ROUTES[key]} element={<SectionPage sectionKey={key} />} />
        ))}
        <Route path="/projects/:slug" element={<ProjectDetailPage />} />

        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* Preview screens live outside AdminLayout but still require an admin session. */}
        <Route element={<RequireAdmin />}>
          <Route path="/admin/preview" element={<AdminPreviewPage />} />
          <Route path="/admin/preview/projects/:slug" element={<AdminProjectPreviewPage />} />
          <Route path="/admin/preview/:section" element={<AdminSectionPreviewPage />} />

          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<OverviewPage />} />
            <Route path="hero" element={<HeroPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="skills" element={<SkillsPage />} />
            <Route path="experience" element={<ExperiencePage />} />
            <Route path="education" element={<EducationPage />} />
            <Route path="certifications" element={<CertificationsPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="gallery" element={<GalleryPage />} />
            <Route path="achievements" element={<AchievementsPage />} />
            <Route path="resume" element={<ResumePage />} />
            <Route path="social-links" element={<SocialLinksPage />} />
            <Route path="inbox" element={<InboxPage />} />
            <Route path="visitors" element={<VisitorsPage />} />
            <Route path="media" element={<MediaPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}

export default function App() {
  if (!env.isConfigured) {
    return (
      <ThemeProvider>
        <ConfigMissing />
      </ThemeProvider>
    )
  }

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <I18nProvider>
            <AuthProvider>
              <BrowserRouter>
                <PageViewTracker />
                <AppRoutes />
              </BrowserRouter>
            </AuthProvider>
          </I18nProvider>
          <AppToaster />
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
