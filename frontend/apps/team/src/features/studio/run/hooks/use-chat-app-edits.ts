import { useFailureToast } from '@blacksmith/common/hooks'
import { useChatAppsChange } from '@/api/hooks/project-sessions'

/** Adding an app to a chat, or taking one off, saying so when the server refuses. */
export function useChatAppEdits(sessionId: string) {
  const change = useChatAppsChange(sessionId)
  const refused = useFailureToast()
  return {
    isPending: change.isPending,
    /** Adds it, then does `then`, if given. */
    add: (appId: string, then?: () => void) =>
      change.add(appId, { onSuccess: () => then?.(), onError: refused('App not added') }),
    remove: (appId: string) => change.remove(appId, { onError: refused('App not removed') }),
  }
}
