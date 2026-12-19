import { useInfiniteQuery } from '@tanstack/react-query'
import { organizationsAppsAuditListInfiniteOptions, type AppAuditEntry } from '@blacksmith/api'
import { nextPage } from '@blacksmith/common'

/** An installed app's audit log, newest first, as one list that grows a page at a time. */
export function useAppAudit(workspaceId: string, installationId: string) {
  const query = useInfiniteQuery({
    ...organizationsAppsAuditListInfiniteOptions({
      path: { org_id: workspaceId, installation_id: installationId },
    }),
    enabled: Boolean(workspaceId && installationId),
    initialPageParam: 1,
    getNextPageParam: nextPage,
  })
  return {
    entries: query.data?.pages.flatMap((page) => page.results) ?? ([] as AppAuditEntry[]),
    count: query.data?.pages[0]?.count ?? 0,
    isLoading: query.isLoading,
    hasMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    loadMore: () => {
      void query.fetchNextPage()
    },
  }
}
