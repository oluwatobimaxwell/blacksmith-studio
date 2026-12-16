import { projectsListOptions, type ProjectsListData, useApiQuery } from '@blacksmith/api'

type StatusFilter = NonNullable<ProjectsListData['query']>['status']

/**
 * Lists the user's projects, optionally filtered by lifecycle status.
 */
export function useProjects(status?: StatusFilter, options?: { pageSize?: number }) {
  const query = {
    ...(status ? { status } : {}),
    ...(options?.pageSize ? { page_size: options.pageSize } : {}),
  }
  return useApiQuery(projectsListOptions(Object.keys(query).length > 0 ? { query } : undefined))
}
