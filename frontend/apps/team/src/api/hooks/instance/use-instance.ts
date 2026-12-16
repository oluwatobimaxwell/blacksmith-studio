import { instanceRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** What the app reads before anything else: whether setup is needed and the Firebase project to sign in with. */
export function useInstance() {
  return useApiQuery({ ...instanceRetrieveOptions(), staleTime: Infinity, retry: 1 })
}
