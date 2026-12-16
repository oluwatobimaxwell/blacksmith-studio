import { useState } from 'react'
import { type GithubRepo, useGithubRepos } from './use-github-repos'
import { useGithubScopes, type ScopeOption } from './use-github-scopes'
import { useDebounce } from '../../hooks/use-debounce'

export type { GithubRepo }
export type { ScopeKind, ScopeOption } from './use-github-scopes'

export interface UseRepoPickerResult {
  // Search
  query: string
  setQuery: (q: string) => void
  clearQuery: () => void
  // Scope (personal vs org)
  scope: ScopeOption | null
  scopes: ScopeOption[]
  setScope: (scope: ScopeOption) => void
  isScopesLoading: boolean
  // Repos
  repos: GithubRepo[]
  isLoading: boolean
  isError: boolean
  // Connection state — callers can branch when no GitHub account is
  // connected (e.g. show a "Connect GitHub" CTA instead of the picker).
  isConnected: boolean
  isConnectionLoading: boolean
}

export function useRepoPicker({ workspaceId }: { workspaceId?: string } = {}): UseRepoPickerResult {
  const { scope, scopes, setScope, isLoading: isScopesLoading, connection, isConnected } = useGithubScopes()

  const [query, setQuery] = useState('')
  const debounced = useDebounce(query, 250)

  const repos = useGithubRepos(
    {
      query: debounced.trim() || undefined,
      org: scope?.kind === 'org' ? scope.login : undefined,
      organization: workspaceId,
    },
    isConnected,
  )

  return {
    query,
    setQuery,
    clearQuery: () => setQuery(''),
    scope,
    scopes,
    setScope,
    isScopesLoading,
    repos: repos.data ?? [],
    isLoading: repos.isLoading,
    isError: repos.isError,
    isConnected,
    isConnectionLoading: connection.isLoading,
  }
}
