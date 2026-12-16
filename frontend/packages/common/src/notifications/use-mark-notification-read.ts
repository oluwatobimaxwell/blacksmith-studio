import {
  notificationsReceiptsListQueryKey,
  notificationsReceiptsMarkReadCreateMutation,
  notificationsReceiptsUnreadCountRetrieveQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/**
 * Mark a single notification receipt as read. Idempotent on the
 * backend — already-read receipts return 204 the same way as a
 * fresh mark, so the FE doesn't have to guard.
 *
 * Invalidates the inbox list (refetches with the updated `read_at`
 * stamp) and the unread-count query (drives the bell badge).
 */
export function useMarkNotificationRead() {
  return useApiMutation({
    ...notificationsReceiptsMarkReadCreateMutation(),
    invalidateKeys: [notificationsReceiptsListQueryKey(), notificationsReceiptsUnreadCountRetrieveQueryKey()],
  })
}
