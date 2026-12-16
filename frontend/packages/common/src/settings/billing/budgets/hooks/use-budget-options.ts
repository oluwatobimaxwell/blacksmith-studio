import { useEffect } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import {
  organizationsEnrollmentsListOptions,
  organizationsWorkspaceProjectsListInfiniteOptions,
  useApiQuery,
} from '@blacksmith/api'
import { useIsPersonalWorkspace } from '@blacksmith/common/hooks'
import { nextPage } from '../../../../utils/next-page'

export interface PickerOption {
  value: string
  label: string
}

function readList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[]
  const results = (payload as { results?: T[] } | undefined)?.results
  return results ?? []
}

/** Accepted org members (enrollments with a linked user) for the
 * per-member budget picker — value is the user id, label their email. */
export function useOrgMemberOptions(orgId: string | undefined): PickerOption[] {
  // A personal workspace takes no members, so there is nobody to list.
  const isPersonal = useIsPersonalWorkspace(orgId)
  const query = useApiQuery({
    ...organizationsEnrollmentsListOptions({ path: { org_id: orgId ?? '' } }),
    enabled: Boolean(orgId) && !isPersonal,
  })
  return readList<{ user: number | null; user_email: string | null }>(query.data)
    .filter((e) => e.user != null && Boolean(e.user_email))
    .map((e) => ({ value: String(e.user), label: e.user_email as string }))
}

/** Org projects for the per-project budget picker. A `<select>` needs
 * every option, so this walks all pages of the paginated endpoint
 * rather than showing a single page. */
export function useOrgProjectOptions(orgId: string | undefined): PickerOption[] {
  const query = useInfiniteQuery({
    ...organizationsWorkspaceProjectsListInfiniteOptions({
      path: { org_id: orgId ?? '' },
    }),
    enabled: Boolean(orgId),
    initialPageParam: 1,
    getNextPageParam: nextPage,
  })

  useEffect(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) {
      query.fetchNextPage()
    }
  }, [query.hasNextPage, query.isFetchingNextPage, query.fetchNextPage])

  const projects = query.data?.pages.flatMap((p) => p.results ?? []) ?? []
  return projects.map((p) => ({ value: p.id, label: p.name }))
}
