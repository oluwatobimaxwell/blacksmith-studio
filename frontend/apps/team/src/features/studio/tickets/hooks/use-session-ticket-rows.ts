import { useLiveSessionTickets } from '@/api/ws-v2'
import { useCurrentProject } from '@/shared/hooks'
import { useTicketDrawer } from '@/shared/ticket-link'

/** The tickets this chat has worked, kept current as they change, each opening in its drawer. */
export function useSessionTicketRows(sessionId: string) {
  const { projectId = '' } = useCurrentProject()
  const drawer = useTicketDrawer()
  const { data } = useLiveSessionTickets(projectId, sessionId)
  return (data ?? []).map((ticket) => ({ ...ticket, onOpen: () => drawer.open(ticket.task_id) }))
}
