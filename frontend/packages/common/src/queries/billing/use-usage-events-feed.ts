import { useInfiniteQuery } from '@tanstack/react-query'
import { format, subDays } from 'date-fns'
import { billingAcademyUsageHistoryRetrieveInfiniteOptions, type UsageHistoryEvent } from '@blacksmith/api'

/** The server caps a usage window at a year; the feed reads that year. */
const WINDOW_DAYS = 365

export interface UsageEventsFeedOptions {
  pageSize?: number
  /** Off until the surface that reads the calls is open. */
  enabled?: boolean
}

/**
 * The year's AI calls, newest first, as one growing list: fetched a
 * page at a time as the reader scrolls, kept end to end.
 */
export function useUsageEventsFeed(
  orgId: string | undefined,
  { pageSize = 20, enabled = true }: UsageEventsFeedOptions = {},
) {
  const today = new Date()
  const query = useInfiniteQuery({
    ...billingAcademyUsageHistoryRetrieveInfiniteOptions({
      path: { org_id: orgId ?? '' },
      query: {
        date_from: format(subDays(today, WINDOW_DAYS), 'yyyy-MM-dd'),
        date_to: format(today, 'yyyy-MM-dd'),
        limit: pageSize,
      },
    }),
    enabled: Boolean(orgId) && enabled,
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((n, page) => n + page.events.length, 0)
      return loaded < lastPage.totals.events ? loaded : undefined
    },
  })

  return {
    events: query.data?.pages.flatMap((page) => page.events) ?? ([] as UsageHistoryEvent[]),
    count: query.data?.pages[0]?.totals.events ?? 0,
    isLoading: query.isLoading,
    isError: query.isError,
    hasMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    loadMore: () => {
      void query.fetchNextPage()
    },
  }
}
