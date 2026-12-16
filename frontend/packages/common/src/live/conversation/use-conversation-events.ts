import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ChannelKind, EventType, useWebsocket, type ChannelMessage } from '../../realtime'
import { conversationThreadQueryKey } from '../../queries/ai'
import type { ConversationEvent } from './types'
import { upsertMessage } from './utils/upsert-message'

/** A conversation's messages as they are written, put straight into its open thread. Only the server sends them. */
export function useConversationEvents(conversationId: string) {
  const queryClient = useQueryClient()

  const onMessage = useCallback(
    ({ data }: ChannelMessage<ConversationEvent>) => {
      queryClient.setQueryData(
        conversationThreadQueryKey(conversationId),
        (thread: Parameters<typeof upsertMessage>[0]) => upsertMessage(thread, data.message),
      )
    },
    [queryClient, conversationId],
  )

  return useWebsocket<ConversationEvent, never>(ChannelKind.Conversation, conversationId, EventType.Conversation, {
    onMessage,
  })
}
