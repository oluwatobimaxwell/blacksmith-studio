import type { Project } from '@blacksmith/api'
import { StudioRailBar, type RailEntry } from '@/shared/components/studio-frame'
import { WorkspaceAccountSwitcher } from '@/router/layouts/account-switcher'
import { ProjectBrand } from '@/shared/components/project-brand'

/** The project's rail: the project at the top, to switch from, its pages down the left edge, and the project's
 *  settings and your account at the foot. On a phone the project and the account are rows under More. */
export function ProjectRail({ project, entries }: { project: Project; entries: readonly RailEntry[] }) {
  return (
    <StudioRailBar
      label="Project pages"
      header={<ProjectBrand currentProject={project} />}
      entries={entries}
      footer={<WorkspaceAccountSwitcher isCollapsed />}
      moreTop={<ProjectBrand currentProject={project} variant="row" />}
      moreFoot={<WorkspaceAccountSwitcher isCollapsed={false} />}
    />
  )
}
