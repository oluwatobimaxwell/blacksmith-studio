import { useEffect } from 'react'
import type { Project } from '@blacksmith/api'
import { lastProjectActions } from '@/stores'
import { canOpenProject } from '../project-layout/can-open-project'

/** Keeps a project as the workspace's last opened once it opens past its gates, for the workspace's own pages to show
 *  its sidebar. */
export function useKeepLastProject(workspaceId: string | undefined, project: Project | undefined) {
  const opened = project && canOpenProject(project) ? project.id : null
  useEffect(() => {
    if (workspaceId && opened) lastProjectActions.keep(workspaceId, opened)
  }, [workspaceId, opened])
}
