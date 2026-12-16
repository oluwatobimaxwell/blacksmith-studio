import {
  authMeRetrieveQueryKey,
  organizationsListQueryKey,
  organizationsManagersAcceptCreateMutation,
  useApiMutation,
} from '@blacksmith/api'

/**
 * Claims a manager invite by token. On success the caller becomes an
 * active manager of the org — a new workspace in their switcher.
 *
 * `/me` is invalidated (and awaited) so the managed org is on the client
 * before the `WorkspaceRootRedirect` fires after navigate; otherwise the
 * redirect races the refetch and can't resolve the new workspace. The
 * orgs list is refreshed too so any picker picks it up.
 */
export function useAcceptManagerInvite() {
  return useApiMutation({
    ...organizationsManagersAcceptCreateMutation(),
    invalidateKeys: [authMeRetrieveQueryKey(), organizationsListQueryKey()],
  })
}
