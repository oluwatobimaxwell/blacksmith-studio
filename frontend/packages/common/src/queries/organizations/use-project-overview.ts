import { organizationsProjectOverviewOptions, parseApiError, useApiQuery, type ProjectOverview } from '@blacksmith/api'

export interface OrgProjectOverview {
  overview: ProjectOverview | undefined
  isLoading: boolean
  errorMessage: string | null
}

/**
 * One project in numbers: the team's ladder, the board by status, and
 * the sprint that is running.
 *
 * Every figure is aggregated by the database. The admin view used to
 * fetch a page of developers and a page of standups and work the
 * same numbers out here, which makes them numbers about a page.
 */
export function useProjectOverview(
  orgId: string | undefined,
  projectId: string | undefined,
  { days, enabled = true }: { days?: number; enabled?: boolean } = {},
): OrgProjectOverview {
  const query = useApiQuery({
    ...organizationsProjectOverviewOptions({
      path: { org_id: orgId ?? '', project_id: projectId ?? '' },
      query: { days },
    }),
    enabled: Boolean(orgId && projectId) && enabled,
  })

  return {
    overview: query.data,
    isLoading: query.isLoading,
    errorMessage: query.error ? parseApiError(query.error).message : null,
  }
}
