import { useProjects as useProjectsApi } from '@/api/hooks/projects'
import type { Project } from '../types'

interface UseProjectsResult {
  projects: Project[]
  isLoading: boolean
  isEmpty: boolean
  errorMessage: string | null
}

/**
 * Projects scoped to a single workspace, as if it were the only one. An empty `workspaceId` (the brief window before
 * the active workspace resolves) waits: no list, still loading.
 */
export function useProjects(workspaceId: string, pageSize?: number): UseProjectsResult {
  const query = useProjectsApi(undefined, { workspaceId, pageSize })
  const projects = query.data?.results ?? []
  return {
    projects,
    isLoading: query.isPending,
    isEmpty: !query.isPending && projects.length === 0,
    errorMessage: query.errorMessage,
  }
}
