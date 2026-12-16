import { useConversationEvents } from '../../live'

/** Keeps the open thread live. Renders nothing. */
export function LiveConversation({ conversationId }: { conversationId: string }) {
  useConversationEvents(conversationId)
  return null
}
