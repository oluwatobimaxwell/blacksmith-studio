import { useMemo } from 'react'
import { useWorkOverview } from '@/api/hooks/organizations'
import { useProjects } from '@/pages/projects/hooks/use-projects'
import { buildPath, Path } from '@/router/paths'
import { useCurrentWorkspace } from '@/shared/hooks'
import { useCreateProject } from '@/shared/hooks/use-create-project'
import { projectDots } from '@/shared/utils/project-dot'
import { recentProjects } from '@/shared/utils/recent-projects'
import { SIDEBAR_PROJECTS } from '../utils/sidebar-projects'

/** The reader's projects in the sidebar: the most recent few with how each stands, the way to all of them, and to a
 *  new one for someone who may start one. */
export function useYourProjects() {
  const { workspaceId } = useCurrentWorkspace()
  const { projects } = useProjects(workspaceId ?? '')
  const work = useWorkOverview(workspaceId)
  const create = useCreateProject()

  return useMemo(() => {
    const rows = work.data?.projects ?? []
    const dotOf = projectDots(rows)
    const recent = recentProjects(projects, rows)
    const newProjectHref = create.canCreate ? create.setupPath : null
    return {
      /** Nothing to list and nothing to start: the section stays out of the sidebar. */
      isEmpty: recent.length === 0 && !newProjectHref,
      items: recent.slice(0, SIDEBAR_PROJECTS).map((project) => ({
        id: project.id,
        name: project.name,
        href: buildPath(Path.Project, project),
        dot: dotOf(project.id),
      })),
      allHref: recent.length > SIDEBAR_PROJECTS ? buildPath(Path.Projects, { workspaceId }) : null,
      newProjectHref,
    }
  }, [projects, work.data, workspaceId, create.canCreate, create.setupPath])
}
