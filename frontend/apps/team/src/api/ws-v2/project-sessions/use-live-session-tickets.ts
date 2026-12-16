import { useEffect, useMemo, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { projectSessionsTicketsListQueryKey } from '@blacksmith/api'
import { useReadAgainOn, useReadAgainOnMine } from '@blacksmith/common/queries'
import { ChannelKind, EventType } from '@blacksmith/common/realtime'
import { useSessionTickets } from '@/api/hooks/project-sessions'
import { useLiveTicketPulls } from './use-live-ticket-pulls'

interface SprintActivity {
  task_id?: string | null
}

/** The tickets a chat works, read again as they change: when one is added to the chat, as the person's own channel
 *  says; when one of them moves on the board, as the project's says; and when one is given a pull request of its own. */
export function useLiveSessionTickets(projectId: string, sessionId: string) {
  const queryClient = useQueryClient()
  const query = useSessionTickets(sessionId)
  const key = projectSessionsTicketsListQueryKey({ path: { id: sessionId } })
  const taskIds = useMemo(() => (query.data ?? []).map((ticket) => ticket.task_id), [query.data])
  useReadAgainOnMine(EventType.ProjectSession, key, { action: 'tickets_changed', session_id: sessionId })
  useReadAgainOn<SprintActivity>(
    ChannelKind.Project,
    taskIds.length ? projectId : '',
    EventType.Sprint,
    key,
    { action: 'activity' },
    (activity) => !!activity.task_id && taskIds.includes(activity.task_id),
  )
  const pulls = useLiveTicketPulls(projectId, taskIds)
  const seen = useRef(pulls)
  useEffect(() => {
    if (seen.current === pulls) return
    const hadTickets = seen.current !== ''
    seen.current = pulls
    // Every reader of the list sees the same change: invalidating, unlike refetching, asks the server once.
    if (hadTickets) void queryClient.invalidateQueries({ queryKey: key }, { cancelRefetch: false })
  }, [pulls, queryClient, key])
  return query
}
