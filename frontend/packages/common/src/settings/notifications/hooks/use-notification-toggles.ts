import { getErrorMessage, type NotificationPreference, type NotificationPreferenceCategoryEnum } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useNotificationPreferences, useUpdateNotificationPreferences } from '@blacksmith/common/queries/notifications'
import { orderPreferences, type CategoryCopy } from '../utils'

/** The email switches, and turning one. While a change is saving the
 *  switch shows where it is going, so it never flicks back first. */
export function useNotificationToggles(categories: CategoryCopy[]) {
  const preferences = useNotificationPreferences()
  const update = useUpdateNotificationPreferences()
  const toast = useToast()

  const saving = update.isPending ? update.variables?.body.preferences[0] : undefined
  const rows = orderPreferences((preferences.data ?? []) as NotificationPreference[], categories).map((row) =>
    saving && saving.category === row.copy.category ? { ...row, isOn: saving.email_enabled } : row,
  )

  const toggle = (category: NotificationPreferenceCategoryEnum, enabled: boolean) =>
    update.mutate(
      { body: { preferences: [{ category, email_enabled: enabled }] } },
      {
        onError: (error) =>
          toast({ title: "Couldn't save that change", description: getErrorMessage(error), intent: 'danger' }),
      },
    )

  return {
    rows,
    isLoading: preferences.isLoading,
    isError: preferences.isError,
    isSaving: update.isPending,
    toggle,
  }
}
