import { useMemo } from 'react'
import { flowTicketLifecycleOptions, useApiQuery } from '@blacksmith/api'
import { isFlowLifecycleOf, liveLifecycle, useSprintChannel } from '@blacksmith/common/live'

/** What each Flow stage did for the ticket, oldest first: the runs fetched, moved on by the project's channel as each
 *  is queued, starts and finishes. */
export function useFlowLifecycle(projectId: string | undefined, taskId: string, enabled: boolean) {
  const query = useApiQuery({
    ...flowTicketLifecycleOptions({ path: { task_id: taskId } }),
    enabled: enabled && !!taskId,
  })
  const messages = useSprintChannel(enabled ? (projectId ?? '') : '')
  const runs = useMemo(() => {
    const matches = isFlowLifecycleOf(taskId)
    const events = messages.flatMap((message) => (message.data && matches(message.data) ? [message.data] : []))
    return liveLifecycle(query.data ?? [], events)
  }, [messages, query.data, taskId])
  return { ...query, runs }
}
