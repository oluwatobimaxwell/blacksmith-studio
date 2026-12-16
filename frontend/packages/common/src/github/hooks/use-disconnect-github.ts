import { githubConnectionDestroyMutation, githubConnectionRetrieveQueryKey, useApiMutation } from '@blacksmith/api'

/** Drops the user's stored GitHub credentials. */
export function useDisconnectGithub() {
  return useApiMutation({
    ...githubConnectionDestroyMutation(),
    invalidateKeys: [githubConnectionRetrieveQueryKey()],
  })
}
