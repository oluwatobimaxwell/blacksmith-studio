import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { useParams } from 'react-router-dom'
import type { Project } from '@blacksmith/api'
import { SettingsSectionPage } from '@blacksmith/ui-kit'
import { useProject } from '@/api/hooks/projects'
import { SectionPlaceholder } from './section-placeholder'

interface ProjectSectionProps {
  title: string
  /** Shown while the project loads, so the page keeps its heading. */
  description: string
  icon: LucideIcon
  children: (project: Project) => ReactNode
}

/** A settings section's project: its page loading, a placeholder when it cannot load, then the section with it. */
export function ProjectSection({ title, description, icon, children }: ProjectSectionProps) {
  const { projectId } = useParams<{ projectId: string }>()
  const { data: project, isLoading, isError } = useProject(projectId)

  if (isLoading) {
    return (
      <SettingsSectionPage title={title} description={description} isLoading>
        {null}
      </SettingsSectionPage>
    )
  }
  if (isError || !project) {
    return (
      <SectionPlaceholder
        icon={icon}
        title="Couldn't load project"
        description="Refresh the page or try again in a moment."
      />
    )
  }
  return <>{children(project)}</>
}
