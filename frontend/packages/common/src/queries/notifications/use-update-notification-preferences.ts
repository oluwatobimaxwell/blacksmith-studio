import {
  notificationsPreferencesListQueryKey,
  notificationsPreferencesUpdateMutation,
  useApiMutation,
} from '@blacksmith/api'

/**
 * Upsert the user's per-category preferences. The backend silently
 * drops any non-toggleable category sent by a misbehaving client
 * (account / billing / academy), so the FE can post a partial
 * subset without guard.
 *
 * Invalidates the preferences list so the settings UI immediately
 * reflects the saved state without a manual refetch.
 */
export function useUpdateNotificationPreferences() {
  return useApiMutation({
    ...notificationsPreferencesUpdateMutation(),
    invalidateKeys: [notificationsPreferencesListQueryKey()],
  })
}
