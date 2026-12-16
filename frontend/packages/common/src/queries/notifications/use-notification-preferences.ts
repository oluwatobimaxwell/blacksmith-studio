import { notificationsPreferencesListOptions, useApiQuery } from '@blacksmith/api'

/**
 * Per-category email preference toggles. Returns one row per
 * toggleable category (sprints / meetings / channels & dms /
 * reviews & growth / docs) with the current `email_enabled` flag.
 * The non-toggleable categories (account / billing / academy)
 * are intentionally absent — those events ship regardless of
 * preference and the settings UI shouldn't show a switch for them.
 */
export function useNotificationPreferences() {
  return useApiQuery({
    ...notificationsPreferencesListOptions(),
  })
}
