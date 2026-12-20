import { useEffect, useMemo } from 'react'
import { useQueryClient, type QueryKey } from '@tanstack/react-query'
import { chatOwnerId, chatScope, type ChatTarget } from '@/api/hooks/chat'
import { lastTaskEvent, useTaskLiveMessages, type ChatEvent, type TaskLiveEvent } from '@/api/ws-v2'

/** The queries `keysOf` names read again each time the chat's channel sends `action`. */
export function useReadAgainOnChatEvent<A extends TaskLiveEvent['action']>(
  projectId: string,
  target: ChatTarget,
  action: A,
  keysOf: (event: ChatEvent<A>) => readonly QueryKey[],
) {
  const queryClient = useQueryClient()
  const ownerId = chatOwnerId(target)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const scope = useMemo(() => chatScope(target), [ownerId])
  const messages = useTaskLiveMessages(projectId, scope)
  const event = lastTaskEvent(messages, action, scope)

  useEffect(() => {
    if (!event) return
    for (const queryKey of keysOf(event)) void queryClient.invalidateQueries({ queryKey })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event, ownerId, queryClient])
}
