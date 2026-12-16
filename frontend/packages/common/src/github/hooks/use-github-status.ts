import type { Project, ProjectGithubStatus } from '@blacksmith/api'
import { useGithubConnectionStatus } from './use-github-connection-status'

export type GithubReason = 'ok' | 'oauth_missing' | 'repo_missing' | 'app_missing'

export interface OAuthLayer {
  connected: boolean
  username: string
  avatarUrl: string
}

export interface AppLayer {
  installed: boolean
  installationId: number | null
}

export interface RepoLayer {
  linked: boolean
  accessible: boolean
  fullName: string
}

export interface UseGithubStatusResult {
  isLoading: boolean
  isFetching: boolean
  isError: boolean
  errorMessage: string | null

  isConnected: boolean
  reason: GithubReason

  hasOAuth: boolean
  hasRepo: boolean
  hasApp: boolean
  isRepoAccessible: boolean

  oauth: OAuthLayer
  app: AppLayer
  repo: RepoLayer

  raw: ProjectGithubStatus | undefined
}

interface UseGithubStatusArgs {
  /** Used to backfill `hasRepo` while the live status is in flight,
   *  so callers don't briefly render a "no repo linked" state on a
   *  project that does have one persisted. */
  project?: Project
}

const EMPTY_OAUTH: OAuthLayer = {
  connected: false,
  username: '',
  avatarUrl: '',
}
const EMPTY_APP: AppLayer = { installed: false, installationId: null }
const EMPTY_REPO: RepoLayer = { linked: false, accessible: false, fullName: '' }

export function useGithubStatus(projectId?: string, { project }: UseGithubStatusArgs = {}): UseGithubStatusResult {
  const query = useGithubConnectionStatus(projectId)
  const raw = query.data

  const oauth: OAuthLayer = raw?.oauth
    ? {
        connected: raw.oauth.connected,
        username: raw.oauth.username,
        avatarUrl: raw.oauth.avatar_url,
      }
    : EMPTY_OAUTH

  const app: AppLayer = raw?.app
    ? {
        installed: raw.app.installed,
        installationId: raw.app.installation_id,
      }
    : EMPTY_APP

  const repo: RepoLayer = raw?.repo
    ? {
        linked: raw.repo.linked,
        accessible: raw.repo.accessible,
        fullName: raw.repo.full_name,
      }
    : EMPTY_REPO

  const hasOAuth = oauth.connected
  const hasRepo = raw?.repo ? raw.repo.linked : Boolean(project?.repo_full_name)
  const hasApp = app.installed
  const isRepoAccessible = repo.accessible

  const reason: GithubReason = computeReason({
    raw: raw?.reason as GithubReason | undefined,
    hasOAuth,
    hasRepo,
  })

  const isConnected = raw?.is_connected ?? false

  return {
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.errorMessage,

    isConnected,
    reason,

    hasOAuth,
    hasRepo,
    hasApp,
    isRepoAccessible,

    oauth,
    app,
    repo,

    raw,
  }
}

function computeReason({
  raw,
  hasOAuth,
  hasRepo,
}: {
  raw: GithubReason | undefined
  hasOAuth: boolean
  hasRepo: boolean
}): GithubReason {
  if (!raw) return 'oauth_missing'
  if (!hasOAuth) return raw
  if (!hasRepo) return 'repo_missing'
  return raw
}
