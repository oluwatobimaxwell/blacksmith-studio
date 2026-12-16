import { useApiMutation } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatEndpoints } from './chat-endpoints'

/** Throw the chat's sandbox away, so the next message starts on a fresh one. Ending a session under way pushes what
 *  it changed first. */
export function useRebuildChatSandbox(target: ChatTarget) {
  const api = chatEndpoints(target)
  return useApiMutation({ mutationFn: () => api.rebuildSandbox(), invalidateKeys: api.invalidates })
}
