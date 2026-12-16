import { useMemo } from 'react'
import { useLiveSessionTickets } from '@/api/ws-v2'

const NONE: never[] = []

/** The tickets this chat works, in the order they were handed to it, and their task ids, to mark them by in a list. */
export function useChatTickets(projectId: string, sessionId: string) {
  const { data } = useLiveSessionTickets(projectId, sessionId)
  const tickets = data ?? NONE
  return {
    tickets,
    ids: useMemo(() => new Set(tickets.map((ticket) => ticket.task_id)), [tickets]) as ReadonlySet<string>,
  }
}
