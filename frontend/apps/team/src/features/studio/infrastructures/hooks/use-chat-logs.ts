import { useMemo } from 'react'
import { useChatMessages, type ChatTarget } from '@/api/hooks/chat'
import { chatLogs } from '../utils/chat-logs'

/** The log lines handed to the chat in its messages, the latest first. */
export function useChatLogs(target: ChatTarget) {
  const { messages } = useChatMessages(target)
  return useMemo(() => chatLogs(messages), [messages])
}
