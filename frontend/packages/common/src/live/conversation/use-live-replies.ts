import { useMemo } from 'react'
import { ChannelKind, EventType, useWebsocket } from '../../realtime'
import type { ConversationTypingEvent, LiveReply } from './types'
import { liveReplies } from './utils/live-replies'

/** Only the latest text per run matters; a short history is plenty. */
const HISTORY = 20

/** What the conversation's agents are writing right now, before it is a message. */
export function useLiveReplies(conversationId: string): LiveReply[] {
  const { messages } = useWebsocket<ConversationTypingEvent, never>(
    ChannelKind.Conversation,
    conversationId,
    EventType.ConversationTyping,
    { limit: HISTORY },
  )
  return useMemo(() => liveReplies(messages), [messages])
}
