import { useMemo } from 'react'
import { useChatMessages, type ChatTarget } from '@/api/hooks/chat'
import { chatArtifacts } from '../utils/chat-artifacts'

/** The artifacts handed to the chat in its messages, the latest first; none without a code chat to read. */
export function useChatArtifacts(target: ChatTarget | null) {
  const { messages } = useChatMessages(target)
  return useMemo(() => chatArtifacts(messages), [messages])
}
