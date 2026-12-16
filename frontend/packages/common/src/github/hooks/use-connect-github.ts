import { githubConnectCreateMutation, githubConnectionRetrieveQueryKey, useApiMutation } from '@blacksmith/api'

/**
 * Finishes the OAuth handshake — invoked from the popup callback
 * page with `{ code, state, redirect_uri? }` from GitHub. The
 * `redirect_uri` must match the one used to mint the authorize URL;
 * GitHub validates strictly.
 */
export function useConnectGithub() {
  return useApiMutation({
    ...githubConnectCreateMutation(),
    invalidateKeys: [githubConnectionRetrieveQueryKey()],
  })
}
