import {
  organizationsProjectSprintRetrieveOptions,
  parseApiError,
  useApiQuery,
  type OrgProjectSprintDetail,
} from '@blacksmith/api'

export interface OrgProjectSprintRead {
  sprint: OrgProjectSprintDetail | undefined
  isLoading: boolean
  errorMessage: string | null
}

/**
 * One sprint, opened: the row's figures plus the brief it was given.
 *
 * Read on demand rather than carried by every row — a brief is the
 * sprint written out in full, and a page of ten has no use for ten
 * of them.
 */
export function useProjectSprint(
  orgId: string | undefined,
  projectId: string | undefined,
  sprintId: string | null,
): OrgProjectSprintRead {
  const query = useApiQuery({
    ...organizationsProjectSprintRetrieveOptions({
      path: {
        org_id: orgId ?? '',
        project_id: projectId ?? '',
        sprint_id: sprintId ?? '',
      },
    }),
    enabled: Boolean(orgId && projectId && sprintId),
  })

  return {
    sprint: query.data,
    isLoading: query.isLoading,
    errorMessage: query.error ? parseApiError(query.error).message : null,
  }
}
