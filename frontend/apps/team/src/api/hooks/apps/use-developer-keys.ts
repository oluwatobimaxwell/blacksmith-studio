import {
  appsDeveloperKeysDestroyMutation,
  appsDeveloperKeysListOptions,
  appsDeveloperKeysListQueryKey,
  useApiMutation,
  useApiQuery,
} from '@blacksmith/api'

/** The person's apps CLI keys, newest first, and revoking one. */
export function useDeveloperKeys() {
  const keys = useApiQuery(appsDeveloperKeysListOptions())
  const revoke = useApiMutation({
    ...appsDeveloperKeysDestroyMutation(),
    invalidateKeys: [appsDeveloperKeysListQueryKey()],
  })
  return { keys, revoke }
}
