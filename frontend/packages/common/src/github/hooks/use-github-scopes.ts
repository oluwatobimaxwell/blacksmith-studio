import { useCallback, useMemo, useState } from 'react'
import { readStoredScopeLogin, writeStoredScopeLogin } from '../utils/scope-storage'
import { useGithubConnection } from './use-github-connection'
import { useGithubOrgs } from './use-github-orgs'

export type ScopeKind = 'personal' | 'org'

export interface ScopeOption {
  kind: ScopeKind
  login: string
  avatarUrl: string
}

/**
 * The GitHub accounts Blacksmith can act on for them: their own, then
 * each organisation it is installed on. The last one picked is
 * remembered. With `startsPersonal`, their own account every time,
 * until they pick another.
 */
export function useGithubScopes({ startsPersonal = false }: { startsPersonal?: boolean } = {}) {
  const connection = useGithubConnection()
  const isConnected = !!connection.data
  const orgs = useGithubOrgs(isConnected)

  const personal = useMemo<ScopeOption | null>(() => {
    if (!connection.data) return null
    return {
      kind: 'personal',
      login: connection.data.github_username,
      avatarUrl: connection.data.github_avatar_url ?? '',
    }
  }, [connection.data])

  const scopes = useMemo<ScopeOption[]>(() => {
    const orgOptions: ScopeOption[] = (orgs.data ?? []).map((o) => ({
      kind: 'org',
      login: o.login,
      avatarUrl: o.avatar_url,
    }))
    return personal ? [personal, ...orgOptions] : orgOptions
  }, [personal, orgs.data])

  const [scopeLogin, setScopeLogin] = useState<string | null>(() => (startsPersonal ? null : readStoredScopeLogin()))

  // Their own account when the remembered one is no longer offered, so
  // `scope` is never null once they are connected.
  const scope = useMemo<ScopeOption | null>(
    () => scopes.find((s) => s.login === scopeLogin) ?? personal,
    [scopes, scopeLogin, personal],
  )

  const setScope = useCallback((s: ScopeOption) => {
    setScopeLogin(s.login)
    writeStoredScopeLogin(s.login)
  }, [])

  return {
    scope,
    scopes,
    setScope,
    isLoading: connection.isLoading || orgs.isLoading,
    connection,
    isConnected,
  }
}
