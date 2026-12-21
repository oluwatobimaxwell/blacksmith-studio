import { Plus } from 'lucide-react'
import { Skeleton, Switcher, SwitcherTrigger } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import { Path } from '@/router/paths'
import { ProjectMark, toSwitcherItem } from './project-item'
import { ProjectSwitcherHeader } from './project-switcher-header'
import { ProjectMarkTrigger } from './project-mark-trigger'
import { ProjectTitleTrigger } from './project-title-trigger'
import { useProjectBrand } from './use-project-brand'

interface ProjectBrandProps {
  currentProject: Project | undefined
  /** How it shows: its mark alone, as the rail's top (the default); a row across the width with its name, as on a
   *  phone's More sheet; or its name as a title, as the studio's sidebar top. */
  variant?: 'mark' | 'row' | 'title'
  /** Where switching to another project goes: its home by default, the studio's home from the studio. */
  switchTo?: Path
  /** Shows the title without the project's mark. */
  hideMark?: boolean
}

/**
 * The project switcher at the top of the rail, scoped to the current
 * workspace. The trigger is the project's mark with a badge of two
 * arrows that says it switches, its name on hover; the popover pins the
 * current project with its settings + GitHub actions up top, then lists
 * the other active projects to switch to, most recently worked on first
 * with how each stands and a search once there are many, and a "New project"
 * affordance at the foot.
 */
export function ProjectBrand({
  currentProject,
  variant = 'mark',
  switchTo = Path.Project,
  hideMark = false,
}: ProjectBrandProps) {
  const brand = useProjectBrand(currentProject, switchTo)

  if (!currentProject) {
    return <Skeleton w="40px" h="40px" borderRadius="md" />
  }

  const trigger =
    variant === 'row' ? (
      <SwitcherTrigger
        eyebrow="Project"
        name={currentProject.name}
        leading={<ProjectMark project={currentProject} size="nav.mark" fontSize="12px" />}
      />
    ) : variant === 'title' ? (
      <ProjectTitleTrigger project={currentProject} hideMark={hideMark} />
    ) : (
      <ProjectMarkTrigger project={currentProject} />
    )

  return (
    <Switcher
      current={toSwitcherItem(currentProject)}
      items={brand.items}
      isLoading={brand.isLoading}
      onSelect={brand.selectProject}
      isSearchable={brand.isSearchable}
      searchPlaceholder="Find a project"
      // A searchable list needs no label over it: the search says what it is.
      listLabel={brand.isSearchable ? undefined : 'Switch to'}
      emptyText="No other projects here yet."
      placement={variant === 'mark' ? 'right-start' : 'bottom-start'}
      minWidth="320px"
      maxWidth="320px"
      trigger={trigger}
      header={(close) => (
        <ProjectSwitcherHeader
          project={currentProject}
          settingsPath={brand.settingsPath}
          githubSettingsPath={brand.githubSettingsPath}
          settingsLinkState={brand.settingsLinkState}
          repoUrl={brand.repoUrl}
          repoFullName={brand.repoFullName}
          status={brand.status}
          onNavigate={close}
        />
      )}
      createAction={
        brand.canCreateProject
          ? {
              icon: <Plus size={14} aria-hidden />,
              label: 'New project',
              onClick: brand.createProject,
            }
          : undefined
      }
    />
  )
}
