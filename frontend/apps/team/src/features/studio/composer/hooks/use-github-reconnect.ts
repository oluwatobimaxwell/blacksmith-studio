import { useGithubStatus } from '@/api/hooks/github'

/** Whether the developer's own GitHub connection is gone, so the teammate cannot act on GitHub as them until they
 *  reconnect. Read from what is stored, never from GitHub, so a brief outage does not flash it. */
export function useGithubReconnect() {
  const { reason, isLoading, isError } = useGithubStatus()
  return { needsReconnect: !isLoading && !isError && reason === 'oauth_missing' }
}
