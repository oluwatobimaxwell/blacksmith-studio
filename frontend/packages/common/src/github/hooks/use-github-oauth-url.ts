import { githubOauthUrlRetrieve, type GithubOauthUrlRetrieveResponse, useApiMutation } from '@blacksmith/api'

/**
 * Mints a fresh signed `authorize_url`. Exposed as a mutation (not a
 * query) because the URL is single-use — the embedded `state` is
 * short-lived and shouldn't be cached across mounts.
 *
 * `redirect_uri` is optional; pass it when the calling app owns its
 * own OAuth callback (the org-admin app does this so the popup
 * round-trips entirely within its origin, keeping JWT lookup happy).
 */
export function useGithubOauthUrl() {
  return useApiMutation<GithubOauthUrlRetrieveResponse, { redirect_uri?: string } | void>({
    mutationFn: async (input) => {
      const query = input?.redirect_uri ? { redirect_uri: input.redirect_uri } : undefined
      const { data } = await githubOauthUrlRetrieve({
        ...(query ? { query } : {}),
        throwOnError: true,
      })
      if (!data) throw new Error('Empty response from /api/github/oauth-url/.')
      return data
    },
  })
}
