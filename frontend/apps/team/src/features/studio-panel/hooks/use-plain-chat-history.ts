import { useMemo } from 'react'
import type { Conversation } from '@blacksmith/api'
import { groupByDay } from '@blacksmith/common/utils'

/** The plain chats grouped by the day each was last active, the latest first. */
export function usePlainChatHistory(chats: readonly Conversation[]) {
  return useMemo(() => groupByDay([...chats], (chat) => chat.last_message_at ?? chat.created_at), [chats])
}
