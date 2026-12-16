import { useEffect } from 'react'
import { useLocalStorage } from '@blacksmith/ui-kit'
import { useMe } from '../queries/auth'
import { useAppWorkspaces } from './use-current-workspace'

/** The workspace this account was last in, on this browser. Keyed by
 *  account, so two people sharing a browser each come back to their
 *  own. Empty until something has been remembered. */
function useLastWorkspace(): [string, (workspaceId: string) => void] {
  const me = useMe()
  return useLocalStorage<string>(me.data?.id ? `last-workspace:${me.data.id}` : null, '')
}

/** Remembers the workspace being looked at, so the next visit resumes
 *  there. Pass it only once the workspace is known to be reachable. */
export function useRememberWorkspace(workspaceId: string | undefined) {
  const [last, remember] = useLastWorkspace()
  useEffect(() => {
    if (workspaceId && workspaceId !== last) remember(workspaceId)
  }, [workspaceId, last, remember])
}

/** Where to resume: the workspace they were last in, while they can
 *  still reach it in this app, else their default one. Empty until the account is
 *  loaded. */
export function useResumeWorkspaceId(): string {
  const [last] = useLastWorkspace()
  const { workspaces } = useAppWorkspaces()
  return last && workspaces.some((w) => w.id === last) ? last : (workspaces[0]?.id ?? '')
}
