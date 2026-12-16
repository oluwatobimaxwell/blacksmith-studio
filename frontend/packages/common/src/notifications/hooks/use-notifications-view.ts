import { useMemo, useState } from 'react'
import { useNotificationsFeed } from '../use-notifications-feed'
import { notificationDays } from '../utils'

export type NotificationsFilter = 'all' | 'unread'

/** The inbox as the list shows it: every notification, or only the unread among those loaded, under the day each
 *  came. */
export function useNotificationsView(projectId?: string) {
  const feed = useNotificationsFeed(projectId)
  const [filter, setFilter] = useState<NotificationsFilter>('all')
  const shown = filter === 'unread' ? feed.receipts.filter((receipt) => !receipt.is_read) : feed.receipts
  const days = useMemo(() => notificationDays(shown), [shown])
  return { ...feed, filter, setFilter, days, isEmpty: !feed.isLoading && shown.length === 0 }
}
