import { useInfiniteQuery } from '@tanstack/react-query'
import { notificationsReceiptsListInfiniteOptions, type NotificationReceipt } from '@blacksmith/api'
import { useReadAgainOnMine } from '../queries/use-read-again-on-mine'
import { EventType } from '../realtime'
import { useMarkAllNotificationsRead } from './use-mark-all-notifications-read'
import { useMarkNotificationRead } from './use-mark-notification-read'
import { useMarkNotificationUnread } from './use-mark-notification-unread'
import { useNotificationsUnreadCount } from './use-notifications-unread-count'

const PAGE_SIZE = 20

/**
 * Every notification, newest first, as one list that grows as the
 * reader scrolls: a project's when `projectId` is given, everything
 * otherwise. With what can be done to them, one or all at once.
 */
export function useNotificationsFeed(projectId?: string) {
  const scope = projectId ? { project_id: projectId } : {}
  const options = notificationsReceiptsListInfiniteOptions({ query: { limit: PAGE_SIZE, ...scope } })
  const query = useInfiniteQuery({
    ...options,
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, page) => n + page.results.length, 0)
      return loaded < last.count ? loaded : undefined
    },
  })
  useReadAgainOnMine(EventType.Notice, options.queryKey)
  const { count: unread } = useNotificationsUnreadCount({ projectId })
  const markRead = useMarkNotificationRead()
  const markUnread = useMarkNotificationUnread()
  const markAll = useMarkAllNotificationsRead()

  return {
    receipts: query.data?.pages.flatMap((page) => page.results) ?? ([] as NotificationReceipt[]),
    unread,
    isLoading: query.isLoading,
    hasMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    loadMore: () => {
      void query.fetchNextPage()
    },
    setRead: (receipt: NotificationReceipt, read: boolean) => {
      if (receipt.is_read === read) return
      const mark = read ? markRead : markUnread
      mark.mutate({ path: { id: receipt.id } })
    },
    markAllRead: () => markAll.mutate({ query: scope }),
  }
}

export type NotificationsFeedModel = ReturnType<typeof useNotificationsFeed>
