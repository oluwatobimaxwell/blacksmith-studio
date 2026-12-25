import { useEffect, useMemo } from 'react'
import { flowChatMovesOptions, flowTicketMovesOptions, useApiQuery } from '@blacksmith/api'
import { isFlowLifecycleOfAny, liveMoves, useSprintChannel } from '@blacksmith/common/live'
import type { ChatTarget } from '@/api/hooks/chat'

/** The moves of the Flow tickets a chat works, oldest first, each with the stage actions it set off as they stand
 *  now: a ticket's own chat its ticket's, a person's chat the tickets on it. Fetched again when a ticket moves. */
export function useFlowChatMoves(projectId: string, target: ChatTarget, enabled: boolean) {
  const taskId = target.kind === 'task' ? target.taskId : ''
  const sessionId = target.kind === 'session' ? target.sessionId : ''
  const ofTicket = useApiQuery({
    ...flowTicketMovesOptions({ path: { task_id: taskId } }),
    enabled: enabled && !!taskId,
  })
  const ofChat = useApiQuery({
    ...flowChatMovesOptions({ path: { session_id: sessionId } }),
    enabled: enabled && !!sessionId,
  })
  const { refetch, data } = taskId ? ofTicket : ofChat
  const messages = useSprintChannel(enabled ? projectId : '')

  const taskIds = useMemo(
    () => new Set([...(data ?? []).map((move) => move.task_id), ...(taskId ? [taskId] : [])]),
    [data, taskId],
  )
  const events = useMemo(() => {
    const matches = isFlowLifecycleOfAny(taskIds)
    return messages.flatMap((message) => (message.data && matches(message.data) ? [message.data] : []))
  }, [messages, taskIds])
  const moved = events.filter((event) => event.action === 'flow_step').length

  useEffect(() => {
    if (moved > 0) void refetch()
  }, [moved, refetch])

  return useMemo(() => liveMoves(data ?? [], events), [data, events])
}
