import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { commentsListQueryKey } from '@blacksmith/api'
import { ChannelKind, EventType, useWebsocket, type ChannelMessage } from '@blacksmith/common/realtime'
import type { CommentEvent } from './types'

/** Comment events on a project. Only the server sends them; a new comment refreshes its thread. */
export function useCommentEvents(projectId: string) {
  const queryClient = useQueryClient()

  const onMessage = useCallback(
    ({ data }: ChannelMessage<CommentEvent>) => {
      if (data.action !== 'created' || !data.subject_type) return
      queryClient.invalidateQueries({
        queryKey: commentsListQueryKey({
          path: {
            subject_type: data.subject_type,
            subject_id: data.subject_id,
          },
        }),
      })
    },
    [queryClient],
  )

  return useWebsocket<CommentEvent, never>(ChannelKind.Project, projectId, EventType.Comment, {
    onMessage,
  })
}
