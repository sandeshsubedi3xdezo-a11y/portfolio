import type { ReactNode } from 'react'
import type { PortfolioData } from '@/types/portfolio'
import { AboutSection } from './components/AboutSection'
import { SkillsSection } from './components/SkillsSection'
import { ExperienceSection } from './components/ExperienceSection'
import { ProjectsSection } from './components/ProjectsSection'
import { EducationSection } from './components/EducationSection'
import { CertificationsSection } from './components/CertificationsSection'
import { AchievementsSection } from './components/AchievementsSection'
import { GallerySection } from './components/GallerySection'
import { ResumeSection } from './components/ResumeSection'
import { ContactSection } from './components/ContactSection'

export interface RenderSectionOptions {
  data: PortfolioData
  sectionKey: string
  label: string
  index: number
  preview: boolean
  bare?: boolean
  projectHref: (slug: string) => string
}

/** Render a single section body with the shared, data-driven section components. */
export function renderSection({
  data,
  sectionKey,
  label,
  index,
  preview,
  bare = false,
  projectHref,
}: RenderSectionOptions): ReactNode {
  switch (sectionKey) {
    case 'about':
      return data.about ? (
        <AboutSection about={data.about} index={index} label={label} preview={preview} bare={bare} />
      ) : null
    case 'skills':
      return (
        <SkillsSection
          categories={data.skill_categories}
          skills={data.skills}
          index={index}
          label={label}
          preview={preview}
          bare={bare}
        />
      )
    case 'experience':
      return (
        <ExperienceSection
          experiences={data.experiences}
          index={index}
          label={label}
          preview={preview}
          bare={bare}
        />
      )
    case 'projects':
      return (
        <ProjectsSection
          projects={data.projects}
          index={index}
          label={label}
          preview={preview}
          bare={bare}
          projectHref={projectHref}
        />
      )
    case 'education':
      return (
        <EducationSection
          education={data.education}
          index={index}
          label={label}
          preview={preview}
          bare={bare}
        />
      )
    case 'certifications':
      return (
        <CertificationsSection
          certifications={data.certifications}
          index={index}
          label={label}
          preview={preview}
          bare={bare}
        />
      )
    case 'achievements':
      return (
        <AchievementsSection
          achievements={data.achievements}
          index={index}
          label={label}
          preview={preview}
          bare={bare}
        />
      )
    case 'gallery':
      return (
        <GallerySection
          images={data.gallery_images}
          categories={data.gallery_categories}
          index={index}
          label={label}
          preview={preview}
          bare={bare}
        />
      )
    case 'resume':
      return data.profile ? (
        <ResumeSection
          data={data}
          index={index}
          label={label}
          preview={preview}
          bare={bare}
        />
      ) : null
    case 'contact':
      return data.profile ? (
        <ContactSection
          settings={data.settings}
          profile={data.profile}
          socials={data.social_links}
          index={index}
          label={label}
          preview={preview}
          bare={bare}
        />
      ) : null
    default:
      return null
  }
}
