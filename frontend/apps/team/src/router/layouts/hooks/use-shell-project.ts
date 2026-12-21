import { useParams } from 'react-router-dom'
import { useProject } from '@/api/hooks/projects'
import { useLastProjectId } from '@/stores'
import { canOpenProject } from '../project-layout/can-open-project'

/** The project whose sidebar the workspace's own pages show: the one last opened in the workspace, while it can still
 *  open; null when there is none. */
export function useShellProject(): { projectId: string | null; isLoading: boolean } {
  const { workspaceId } = useParams<{ workspaceId: string }>()
  const lastId = useLastProjectId(workspaceId)
  const query = useProject(lastId ?? undefined)
  const project = query.data
  const canOpen = project ? canOpenProject(project) : false
  return { projectId: canOpen ? lastId : null, isLoading: Boolean(lastId) && query.isLoading }
}
