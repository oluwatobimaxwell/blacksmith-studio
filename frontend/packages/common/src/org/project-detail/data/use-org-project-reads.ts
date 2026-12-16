import {
  organizationsProjectsDailySummariesListOptions,
  organizationsProjectsMembersListOptions,
  useApiQuery,
  type DeveloperDailySummary,
  type OrgProjectMember,
} from '@blacksmith/api'

/**
 * A developer on this project, normalized from `OrgProjectMember` for
 * the detail view. `id` is the stringified user id so it lines up with
 * `DeveloperDailySummary.developer.id` (the feed's key) for matching.
 */
export interface ProjectDeveloper {
  id: string
  name: string
  email: string
  avatarUrl: string
  specialization: string
  isOwner: boolean
}

export function toProjectDeveloper(m: OrgProjectMember): ProjectDeveloper {
  return {
    id: String(m.user.id),
    name: m.user.name,
    email: m.email,
    avatarUrl: m.user.avatar_url,
    specialization: m.specialization,
    isOwner: m.is_owner,
  }
}

/** Active roster of one workspace project (`organization.projects`). */
export function useProjectMembers(orgId: string | undefined, projectId: string | undefined) {
  return useApiQuery({
    ...organizationsProjectsMembersListOptions({
      path: { org_id: orgId ?? '', project_id: projectId ?? '' },
    }),
    enabled: Boolean(orgId && projectId),
  })
}

interface StandupsOptions {
  page?: number
  pageSize?: number
}

/** Paginated daily-activity feed for one project, plus a `standups`
 *  shortcut for the current page's items. */
export function useProjectStandups(
  orgId: string | undefined,
  projectId: string | undefined,
  { page, pageSize }: StandupsOptions = {},
) {
  const query = useApiQuery({
    ...organizationsProjectsDailySummariesListOptions({
      path: { org_id: orgId ?? '', project_id: projectId ?? '' },
      query: {
        ...(page !== undefined ? { page } : {}),
        ...(pageSize !== undefined ? { page_size: pageSize } : {}),
      },
    }),
    enabled: Boolean(orgId && projectId),
  })

  const standups: DeveloperDailySummary[] = query.data?.results ?? []
  return {
    ...query,
    standups,
    count: query.data?.count ?? 0,
    page: query.data?.page ?? 1,
    pageSize: query.data?.page_size ?? 0,
    totalPages: query.data?.total_pages ?? 0,
    hasNext: Boolean(query.data?.next),
    hasPrevious: Boolean(query.data?.previous),
  }
}
