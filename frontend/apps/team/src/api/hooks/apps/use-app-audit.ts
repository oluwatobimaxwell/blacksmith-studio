import { useMemo } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { organizationsAppsAuditListInfiniteOptions, type AppAuditEntry } from '@blacksmith/api'
import { nextPage } from '@blacksmith/common'

export type AppAuditView = 'all' | 'changes' | 'api-calls'

const NO_ENTRIES: AppAuditEntry[] = []

/** An installed app's audit log, newest first, growing one page at a time for the selected view. */
export function useAppAudit(workspaceId: string, installationId: string, view: AppAuditView, enabled = true) {
  const query = useInfiniteQuery({
    ...organizationsAppsAuditListInfiniteOptions({
      path: { org_id: workspaceId, installation_id: installationId },
      query: view === 'changes' ? { changes_only: true } : view === 'api-calls' ? { action: 'api_call' } : undefined,
    }),
    enabled: Boolean(enabled && workspaceId && installationId),
    initialPageParam: 1,
    getNextPageParam: nextPage,
  })
  const pages = query.data?.pages
  return {
    entries: useMemo(() => pages?.flatMap((page) => page.results) ?? NO_ENTRIES, [pages]),
    count: pages?.[0]?.count,
    isLoading: query.isLoading,
    isError: query.isError,
    isLoadMoreError: query.isFetchNextPageError,
    hasMore: query.hasNextPage && !query.isError,
    isLoadingMore: query.hasNextPage && query.isFetching,
    loadMore: () => {
      if (!query.isFetching && query.hasNextPage) void query.fetchNextPage()
    },
    retry: () => {
      if (query.isFetchNextPageError) void query.fetchNextPage()
      else void query.refetch()
    },
  }
}
