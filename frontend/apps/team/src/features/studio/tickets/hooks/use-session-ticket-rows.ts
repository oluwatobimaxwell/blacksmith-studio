import { sessionTarget } from '@/api/hooks/chat'
import { useLiveSessionTickets } from '@/api/ws-v2'
import { useCurrentProject } from '@/shared/hooks'
import { useOpenTicketsTab } from './use-open-tickets-tab'

/** The tickets this chat has worked, kept current as they change, each opening whole in the chat's Tickets tab. */
export function useSessionTicketRows(sessionId: string) {
  const { projectId = '' } = useCurrentProject()
  const openTab = useOpenTicketsTab(sessionTarget(projectId, sessionId))
  const { data } = useLiveSessionTickets(projectId, sessionId)
  return (data ?? []).map((ticket) => ({ ...ticket, onOpen: openTab ? () => openTab(ticket.task_id) : undefined }))
}
