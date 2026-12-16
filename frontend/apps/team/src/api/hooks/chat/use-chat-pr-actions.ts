import { useApiMutation } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatEndpoints } from './chat-endpoints'
import { chatWorkEndpoints } from './chat-work-endpoints'

/** What can be done to the pull request: read it from GitHub now, merge it, or send its failed checks or its
 *  conflicts to the teammate to fix, in the chat. */
export function useChatPrActions(target: ChatTarget) {
  const api = chatWorkEndpoints(target)
  const asked = chatEndpoints(target).invalidates
  return {
    // Asked for by the reader, so the page's copy is read again as well as the socket's.
    refresh: useApiMutation({ mutationFn: () => api.refreshPrStatus(), invalidateKeys: [[...api.prStatusKey]] }),
    merge: useApiMutation({ mutationFn: () => api.mergePr() }),
    fixConflicts: useApiMutation({ mutationFn: () => api.fixPrConflicts(), invalidateKeys: asked }),
  }
}
