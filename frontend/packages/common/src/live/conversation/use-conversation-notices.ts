import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { aiAgentsListQueryKey, aiConversationsListQueryKey, aiTeammatesListQueryKey } from '@blacksmith/api'
import { ChannelKind, EventType, useWebsocket, type ChannelMessage } from '../../realtime'
import type { ConversationNotice } from './types'

/** Moves unread badges and previews when a conversation you are in changes, open or not. */
export function useConversationNotices(userId: number) {
  const queryClient = useQueryClient()

  const onMessage = useCallback(
    ({ data }: ChannelMessage<ConversationNotice>) => {
      queryClient.invalidateQueries({ queryKey: aiConversationsListQueryKey() })
      if (data.project_id) {
        queryClient.invalidateQueries({
          queryKey: aiTeammatesListQueryKey({ query: { project_id: data.project_id } }),
        })
      }
      // An edit changes a preview but never adds an unread.
      if (data.action === 'created') queryClient.invalidateQueries({ queryKey: aiAgentsListQueryKey() })
    },
    [queryClient],
  )

  return useWebsocket<ConversationNotice, never>(ChannelKind.User, userId, EventType.Conversation, { onMessage })
}
