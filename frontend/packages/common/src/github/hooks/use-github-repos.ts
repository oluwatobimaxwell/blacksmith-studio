import { githubReposListOptions, useApiQuery } from '@blacksmith/api'

export type { GithubRepo } from '@blacksmith/api'

interface UseGithubReposOptions {
  /** Substring filter on full_name (server-side). */
  query?: string
  /** Scope: omit / undefined for the user's personal repos; pass an
   *  org login to list that org's repos via `/orgs/{org}/repos`. */
  org?: string
  /** Workspace id. Each repo already linked to a project there comes
   *  back with `linked_project_name`. */
  organization?: string
}

/**
 * Lists repos for the picker. Stays disabled until a GitHub
 * connection exists so callers don't have to gate themselves.
 */
export function useGithubRepos({ query, org, organization }: UseGithubReposOptions, isConnected: boolean) {
  const params: { q?: string; org?: string; organization?: string } = {}
  if (query) params.q = query
  if (org) params.org = org
  if (organization) params.organization = organization
  return useApiQuery({
    ...githubReposListOptions(Object.keys(params).length > 0 ? { query: params } : undefined),
    enabled: isConnected,
  })
}
