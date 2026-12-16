import { githubReposAvailabilityRetrieveOptions, useApiQuery } from '@blacksmith/api'
import { useDebounce } from '../../hooks/use-debounce'

export type RepoNameStatus = 'idle' | 'checking' | 'free' | 'taken' | 'unknown'

/** What GitHub accepts in a repository it is being asked to create.
 *  Mirrors `RepoName.NEW_SEGMENT` on the server. */
export const VALID_REPO_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/

/**
 * Whether a new repository name is free on `owner` (their own account
 * when blank),
 * asked once typing has paused for 300ms. `unknown` is a check that
 * failed; the create call still has the last word, so it does not
 * block them.
 */
export function useRepoNameAvailability(name: string, isEnabled = true, owner = '') {
  const trimmed = name.trim()
  const debounced = useDebounce(trimmed, 300)
  const isValid = VALID_REPO_NAME.test(debounced)
  const query = useApiQuery({
    ...githubReposAvailabilityRetrieveOptions({ query: { name: debounced, ...(owner && { owner }) } }),
    enabled: isEnabled && isValid,
    staleTime: 30_000,
    retry: false,
  })

  const status = ((): RepoNameStatus => {
    if (!isEnabled || !VALID_REPO_NAME.test(trimmed)) return 'idle'
    if (debounced !== trimmed || query.isLoading) return 'checking'
    if (query.isError || !query.data) return 'unknown'
    return query.data.is_available ? 'free' : 'taken'
  })()

  return {
    status,
    suggestion: status === 'taken' ? (query.data?.suggestion ?? '') : '',
  }
}
