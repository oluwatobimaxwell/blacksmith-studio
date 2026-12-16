import { useApiMutation } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatEndpoints } from './chat-endpoints'
import { chatWorkEndpoints } from './chat-work-endpoints'

/** Ask the teammate, in the chat, to revert what one reply pushed. */
export function useUndoChatPush(target: ChatTarget) {
  const api = chatWorkEndpoints(target)
  return useApiMutation({
    mutationFn: (pushId: string) => api.undoPush(pushId),
    invalidateKeys: chatEndpoints(target).invalidates,
  })
}
