import {
  notificationsReceiptsListQueryKey,
  notificationsReceiptsMarkAllReadCreateMutation,
  notificationsReceiptsUnreadCountRetrieveQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/**
 * Bulk mark every unread receipt as read. Returns `{marked_read: N}`
 * so the caller can show a "marked N as read" toast.
 *
 * Invalidates the inbox list + unread-count so the bell badge
 * clears and the dropdown rows visibly switch to read state.
 */
export function useMarkAllNotificationsRead() {
  return useApiMutation({
    ...notificationsReceiptsMarkAllReadCreateMutation(),
    invalidateKeys: [notificationsReceiptsListQueryKey(), notificationsReceiptsUnreadCountRetrieveQueryKey()],
  })
}
