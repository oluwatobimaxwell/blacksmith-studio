/**
 * GitHub feature — repo picker UI + the OAuth handshake hooks +
 * the popup callback page. Used by apps that need to let a user
 * connect their GitHub account and pick a repo (apps/user setup).
 */

export { RepoPicker } from './components/repo-picker'
export { RepoRow } from './components/repo-row'
export { ScopeSelector } from './components/scope-selector'
export { GithubCallbackPage } from './components/github-callback-page'
export { GithubMark } from './components/github-mark'
export { GITHUB_SIGNUP_URL } from './utils/github-signup-url'

export { useRepoPicker, type ScopeKind, type ScopeOption, type UseRepoPickerResult } from './hooks/use-repo-picker'
export { useGithubConnection } from './hooks/use-github-connection'
export { useGithubInstallation } from './hooks/use-github-installation'
export { useGithubOrgs, type GithubOrg } from './hooks/use-github-orgs'
export { useGithubRepos, type GithubRepo } from './hooks/use-github-repos'
export { useRepoNameAvailability, VALID_REPO_NAME, type RepoNameStatus } from './hooks/use-repo-name-availability'
export { useCreateGithubRepo, GITHUB_PERMISSION_REQUIRED, REPO_NAME_TAKEN } from './hooks/use-create-github-repo'
export { useConnectGithub } from './hooks/use-connect-github'
export { useGithubOauthUrl } from './hooks/use-github-oauth-url'
export {
  useGithubOAuthPopup,
  GITHUB_OAUTH_MESSAGE,
  GITHUB_CALLBACK_PATH,
  type GithubOauthMessage,
} from './hooks/use-github-oauth-popup'
export { useGithubCallback } from './hooks/use-github-callback'
export { useActiveReviews } from './hooks/use-active-reviews'
export type {
  ActiveReview,
  ActiveReviewsSnapshot,
  RawReviewsSnapshot,
  ReviewState,
} from './utils/active-reviews-snapshot'
export { reviewLabel } from './utils/active-reviews-snapshot'
export { useCancelReview } from './hooks/use-cancel-review'
export { useGithubConnectionStatus } from './hooks/use-github-connection-status'
export {
  useGithubStatus,
  type AppLayer,
  type GithubReason,
  type OAuthLayer,
  type RepoLayer,
  type UseGithubStatusResult,
} from './hooks/use-github-status'
export { useDisconnectGithub } from './hooks/use-disconnect-github'
export { useIsUnderReview } from './hooks/use-is-under-review'
export { useProjectInstallUrl } from './hooks/use-project-install-url'
export { useGithubScopes } from './hooks/use-github-scopes'
