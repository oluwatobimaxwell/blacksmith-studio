import { useApiMutation } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatEndpoints } from './chat-endpoints'
import { chatWorkEndpoints } from './chat-work-endpoints'

/** What can be done to the pull request: read it from GitHub now, merge it (in a chat, by asking the teammate to),
 *  or send its conflicts to the teammate to fix, in the chat. */
export function useChatPrActions(target: ChatTarget) {
  const api = chatWorkEndpoints(target)
  const asked = chatEndpoints(target).invalidates
  return {
    // Asked for by the reader, so the page's copy is read again as well as the socket's.
    refresh: useApiMutation({ mutationFn: () => api.refreshPrStatus(), invalidateKeys: [[...api.prStatusKey]] }),
    merge: useApiMutation({ mutationFn: (ticket?: string) => api.mergePr(ticket), invalidateKeys: asked }),
    fixConflicts: useApiMutation({ mutationFn: () => api.fixPrConflicts(), invalidateKeys: asked }),
  }
}
