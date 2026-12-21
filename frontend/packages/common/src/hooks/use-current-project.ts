import { useParams } from 'react-router-dom'
import type { Project } from '@blacksmith/api'
import { useProject } from '../queries/projects'
import { useShownProjectId } from './use-shown-project-id'

export interface UseCurrentProjectResult {
  /** Workspace id read from the URL — the project's owning org.
   *  Undefined when the active route has no `:workspaceId` segment. */
  workspaceId: string | undefined
  /** Project id read from the URL, else the one the frame shows (`ProjectScopeContext`). Empty when there is neither:
   *  callers should treat that as "no project open" and route away. */
  projectId: string
  project: Project | undefined
  isLoading: boolean
  isError: boolean
  errorMessage: string | null
  onRefetch: () => void
}

/**
 * Bridges the URL's `:projectId` param to the project resource. Anywhere
 * inside a project-scoped route, `useCurrentProject()` returns the active
 * project (cached after the first fetch in the session) so pages don't
 * each re-derive both pieces.
 */
export function useCurrentProject(): UseCurrentProjectResult {
  const { workspaceId } = useParams<{ workspaceId: string }>()
  const projectId = useShownProjectId()
  const query = useProject(projectId || undefined)
  return {
    workspaceId,
    projectId,
    project: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    errorMessage: query.errorMessage,
    onRefetch: query.refetch,
  }
}
