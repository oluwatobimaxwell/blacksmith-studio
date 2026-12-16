import { keepPreviousData } from '@tanstack/react-query'
import {
  organizationsProjectSprintsListOptions,
  parseApiError,
  useApiQuery,
  type OrgProjectSprint,
} from '@blacksmith/api'

export interface ProjectSprintsPage {
  sprints: OrgProjectSprint[]
  total: number
  pageCount: number
  isLoading: boolean
  errorMessage: string | null
}

/**
 * A page of a project's sprints, newest first, each carrying its own
 * board.
 *
 * The counts come down with the rows — a list that made this count
 * its own tasks would be a list that is right only while every task
 * happens to be loaded.
 */
export function useProjectSprints(
  orgId: string | undefined,
  projectId: string | undefined,
  { page = 1, pageSize = 10, enabled = true }: { page?: number; pageSize?: number; enabled?: boolean } = {},
): ProjectSprintsPage {
  const query = useApiQuery({
    ...organizationsProjectSprintsListOptions({
      path: { org_id: orgId ?? '', project_id: projectId ?? '' },
      query: { page, page_size: pageSize },
    }),
    enabled: Boolean(orgId && projectId) && enabled,
    // Turning a page keeps the rows that are there rather than
    // collapsing the list to skeletons and back.
    placeholderData: keepPreviousData,
  })

  return {
    sprints: query.data?.results ?? [],
    total: query.data?.count ?? 0,
    pageCount: query.data?.total_pages ?? 1,
    isLoading: query.isLoading,
    errorMessage: query.error ? parseApiError(query.error).message : null,
  }
}
