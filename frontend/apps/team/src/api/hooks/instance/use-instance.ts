import { instanceRetrieveOptions, shouldRetryUntilReached, untilReachedDelay, useApiQuery } from '@blacksmith/api'

/** What the app reads before anything else: whether setup is needed and the Firebase project to sign in with. Sign-in
 *  waits for it, so while Studio can't be reached (it is restarting, say) this keeps trying rather than starting
 *  sign-in without it. */
export function useInstance() {
  return useApiQuery({
    ...instanceRetrieveOptions(),
    staleTime: Infinity,
    retry: shouldRetryUntilReached,
    retryDelay: untilReachedDelay,
  })
}
