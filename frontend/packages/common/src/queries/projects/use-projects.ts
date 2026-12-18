import { projectsListOptions, type ProjectsListData, useApiQuery } from '@blacksmith/api'

type StatusFilter = NonNullable<ProjectsListData['query']>['status']

interface ProjectsOptions {
  pageSize?: number
  /** Only this workspace's projects; an empty one, not known yet, waits for it. */
  workspaceId?: string
}

/**
 * Lists the user's projects, optionally filtered by lifecycle status and workspace.
 */
export function useProjects(status?: StatusFilter, options?: ProjectsOptions) {
  const query = {
    ...(status ? { status } : {}),
    ...(options?.pageSize ? { page_size: options.pageSize } : {}),
    ...(options?.workspaceId ? { organization: options.workspaceId } : {}),
  }
  return useApiQuery({
    ...projectsListOptions(Object.keys(query).length > 0 ? { query } : undefined),
    enabled: options?.workspaceId !== '',
  })
}
