import {
  notificationsReceiptsListQueryKey,
  notificationsReceiptsMarkUnreadCreateMutation,
  notificationsReceiptsUnreadCountRetrieveQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/** Put one notification back to unread, for coming back to later.
 *  Refreshes the list and the badge, like marking it read. */
export function useMarkNotificationUnread() {
  return useApiMutation({
    ...notificationsReceiptsMarkUnreadCreateMutation(),
    invalidateKeys: [notificationsReceiptsListQueryKey(), notificationsReceiptsUnreadCountRetrieveQueryKey()],
  })
}
