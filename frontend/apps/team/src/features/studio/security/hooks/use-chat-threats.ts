import { useMemo } from 'react'
import { useChatMessages, type ChatTarget } from '@/api/hooks/chat'
import { chatThreats } from '../utils/chat-threats'

/** The threats handed to the chat in its messages, the latest first. */
export function useChatThreats(target: ChatTarget | null) {
  const { messages } = useChatMessages(target)
  return useMemo(() => chatThreats(messages), [messages])
}
