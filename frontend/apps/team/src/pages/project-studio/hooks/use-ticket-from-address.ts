import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTaskDetail } from '@/api/hooks/tasks'
import { START_TICKET_PARAM } from '@/features/studio-panel'
import { ticketRefOf, type TicketRef } from '@/features/studio/composer/utils/ticket-ref'
import { useStableCallback } from '@/shared/hooks'
import { useDropParam } from './use-drop-param'

/** A ticket opened from its page that no chat has worked yet: put in the composer to be started and opened whole in the
 *  Tickets tab, the full width with the chat folded away, to be read first, once it has loaded; then taken off the
 *  address so a reload does not put it back. */
export function useTicketFromAddress(
  pick: (ticket: TicketRef) => void,
  openTab: ((taskId?: string, isChatFolded?: boolean) => void) | null,
) {
  const [params] = useSearchParams()
  const taskId = params.get(START_TICKET_PARAM) ?? ''
  const { data: task } = useTaskDetail({ taskId })
  const place = useStableCallback((ticket: TicketRef) => {
    pick(ticket)
    openTab?.(ticket.id, true)
  })
  const drop = useDropParam(START_TICKET_PARAM)

  useEffect(() => {
    if (!task || task.id !== taskId) return
    place(ticketRefOf(task))
    drop()
  }, [task, taskId, place, drop])
}
