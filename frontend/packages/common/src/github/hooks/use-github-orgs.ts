import { githubOrgsListOptions, useApiQuery } from '@blacksmith/api'

export type { GithubOrg } from '@blacksmith/api'

/**
 * Organizations the connected GitHub account belongs to — powers
 * the scope dropdown in the repo picker. Gated on `isConnected`
 * so callers don't have to check before mounting.
 */
export function useGithubOrgs(isConnected: boolean) {
  return useApiQuery({
    ...githubOrgsListOptions(),
    enabled: isConnected,
  })
}
