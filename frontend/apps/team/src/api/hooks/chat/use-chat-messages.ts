import { sessionTarget, type ChatTarget } from './chat-target'
import { chatEndpoints } from './chat-endpoints'
import { useChatQuery } from './use-chat-query'

/** Stands in for a chat that is not there, never asked. */
const NO_CHAT = sessionTarget('', '')

/** What has been said to the chat's teammate, oldest first, as the database has it; none without a chat, such as a
 *  plain chat's studio. Asked only when `enabled`: the chat is its owner's alone, and the server refuses it to anyone
 *  else. */
export function useChatMessages(target: ChatTarget | null, { enabled = true }: { enabled?: boolean } = {}) {
  const api = chatEndpoints(target ?? NO_CHAT)
  const query = useChatQuery(target ?? NO_CHAT, {
    queryKey: api.messagesKey,
    queryFn: ({ signal }) => api.messages(signal),
    enabled: enabled && target !== null,
  })
  return { messages: query.data ?? [], isLoading: query.isLoading }
}
