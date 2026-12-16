import { useMemo } from 'react'
import { useProjects as useProjectsApi } from '@/api/hooks/projects'
import type { Project } from '../types'

interface UseProjectsResult {
  projects: Project[]
  isLoading: boolean
  isEmpty: boolean
  errorMessage: string | null
}

/**
 * Dashboard-facing projects hook scoped to a single workspace — the
 * dashboard behaves as if that workspace is the only one. An empty
 * `workspaceId` (the brief window before the active workspace
 * resolves) returns an empty list; the page treats that as still
 * loading.
 */
export function useProjects(workspaceId: string): UseProjectsResult {
  const query = useProjectsApi()
  const projects = useMemo(() => {
    const all = query.data?.results ?? []
    if (!workspaceId) return []
    return all.filter((p) => p.organization === workspaceId)
  }, [query.data, workspaceId])
  const isLoading = query.isPending || !workspaceId
  return {
    projects,
    isLoading,
    isEmpty: !isLoading && projects.length === 0,
    errorMessage: query.errorMessage,
  }
}
