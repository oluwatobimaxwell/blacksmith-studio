import { appsDeveloperSignInsRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** The apps CLI's sign-in waiting for this code, with the workspaces it may be approved for. */
export function useDeveloperSignIn(code: string) {
  return useApiQuery({
    ...appsDeveloperSignInsRetrieveOptions({ path: { code } }),
    enabled: Boolean(code),
    retry: false,
  })
}
