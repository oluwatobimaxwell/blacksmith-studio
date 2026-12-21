import { useReadAgainOn } from '@blacksmith/common/queries'
import { ChannelKind, EventType } from '@blacksmith/common/realtime'
import { chatScope, type ChatTarget } from './chat-target'
import { chatEndpoints } from './chat-endpoints'
import { useChatQuery } from './use-chat-query'

/** What the chat's work has used in tokens and credits, run by run; read again each time one of its model calls is
 *  counted. */
export function useChatUsage(projectId: string, target: ChatTarget) {
  const api = chatEndpoints(target)
  useReadAgainOn(ChannelKind.Project, projectId, EventType.RunUsage, api.usageKey, chatScope(target))
  return useChatQuery(target, { queryKey: api.usageKey, queryFn: ({ signal }) => api.usage(signal) })
}
