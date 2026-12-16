import {
  authMeRetrieveQueryKey,
  organizationsCreateMutation,
  organizationsListQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/**
 * Create a new workspace (organization). The caller becomes its founding
 * owner. Invalidates the org list **and** `useMe()` — the workspace rail
 * reads `useMe().workspaces`, so refreshing it is what makes the new
 * workspace appear immediately.
 */
export function useCreateWorkspace() {
  return useApiMutation({
    ...organizationsCreateMutation(),
    invalidateKeys: [organizationsListQueryKey(), authMeRetrieveQueryKey()],
  })
}
